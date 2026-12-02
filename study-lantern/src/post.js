// Three.js post-processing pipeline: MSAA + depth -> DoF gather -> UnrealBloom -> per-frame reset color grade + dissolve/iris transitions
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const cocShader = {
  uniforms: {
    tColor: { value: null },
    tDepth: { value: null },
    focus: { value: 0.5 },
    aper: { value: 4 },
    maxCoc: { value: 16 },
    near: { value: 0.01 },
    far: { value: 20 },
  },
  vertexShader: VS,
  fragmentShader: `
    #include <packing>
    varying vec2 vUv;
    uniform sampler2D tColor, tDepth;
    uniform float focus, aper, maxCoc, near, far;
    void main() {
      float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, near, far);
      float c = clamp(aper * (1.0 / focus - 1.0 / z), -maxCoc, maxCoc);
      gl_FragColor = vec4(texture2D(tColor, vUv).rgb, c);
    }`,
};

const gatherShader = {
  uniforms: {
    tIn: { value: null },
    res: { value: new THREE.Vector2(1920, 1080) },
    maxCoc: { value: 16 },
  },
  vertexShader: VS,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tIn;
    uniform vec2 res;
    uniform float maxCoc;
    void main() {
      vec4 c0 = texture2D(tIn, vUv);
      float a0 = abs(c0.a);
      if (maxCoc < 0.5) { gl_FragColor = vec4(c0.rgb, 1.); return; }
      vec3 acc = c0.rgb / (a0 * a0 + 1.);
      float wsum = 1. / (a0 * a0 + 1.);
      const int N = 72;
      for (int i = 0; i < N; i++) {
        float r = maxCoc * sqrt((float(i) + 0.5) / float(N));
        float th = float(i) * 2.39996;
        vec4 s = texture2D(tIn, vUv + vec2(cos(th), sin(th)) * r / res);
        float sa = abs(s.a);
        if (s.a > c0.a) sa = min(sa, max(a0, 0.));
        float w = smoothstep(r - 1.5, r + 0.5, sa) / (sa * sa + 1.);
        acc += s.rgb * w;
        wsum += w;
      }
      gl_FragColor = vec4(acc / wsum, 1.);
    }`,
};

const finalShader = {
  uniforms: {
    tA: { value: null },
    tB: { value: null },
    mixB: { value: 0 },
    mode: { value: 0 },
    center: { value: new THREE.Vector2(0.5, 0.5) },
    aspect: { value: 16 / 9 },
    expo: { value: 1 },
    fade: { value: 1 },
    vig: { value: 0.36 },
    sat: { value: 1.02 },
    contrast: { value: 0.1 },
    lift: { value: new THREE.Vector3(0.0, 0.004, 0.014) },
    gain: { value: new THREE.Vector3(1.03, 1.0, 0.96) },
  },
  vertexShader: VS,
  fragmentShader: `
    varying vec2 vUv;
    uniform sampler2D tA, tB;
    uniform float mixB, mode, aspect, expo, fade, vig, sat, contrast;
    uniform vec2 center;
    uniform vec3 lift, gain;
    vec3 neutral(vec3 color) {
      const float S = 0.76;
      const float D = 0.15;
      float x = min(color.r, min(color.g, color.b));
      float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
      color -= off;
      float peak = max(color.r, max(color.g, color.b));
      if (peak < S) return color;
      float d = 1. - S;
      float np = 1. - d * d / (peak + d - S);
      color *= np / peak;
      float g = 1. - 1. / (D * (peak - np) + 1.);
      return mix(color, vec3(np), g);
    }
    vec3 toSRGB(vec3 c) {
      return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - 0.055, step(0.0031308, c));
    }
    void main() {
      vec3 a = texture2D(tA, vUv).rgb;
      if (mixB > 0.) {
        vec3 b = texture2D(tB, vUv).rgb;
        float m = mixB;
        if (mode > 0.5) {
          vec2 d = vUv - center;
          d.x *= aspect;
          float r = length(d);
          m = 1. - smoothstep(mixB * 1.3 - 0.08, mixB * 1.3, r);
        }
        a = mix(a, b, m);
      }
      a *= expo;
      float l = dot(a, vec3(0.2126, 0.7152, 0.0722));
      a = mix(vec3(l), a, sat);
      a = a * (1. + contrast) / (1. + contrast * a / (a + 0.6));
      vec2 d = vUv - 0.5;
      d.x *= 1.25;
      a *= 1. - vig * smoothstep(0.26, 0.88, length(d));
      a = neutral(a);
      a = a * gain + lift * (1. - a);
      a *= fade;
      gl_FragColor = vec4(toSRGB(clamp(a, 0., 1.)), 1.);
    }`,
};

export const GRADE0 = {
  expo: 1,
  fade: 1,
  vig: 0.36,
  sat: 1.02,
  contrast: 0.1,
  lift: [0, 0.004, 0.014],
  gain: [1.03, 1.0, 0.96],
};

export class Pipe {
  constructor(renderer, w, h, s = 2) {
    this.r = renderer;
    this.W = w * s;
    this.H = h * s;
    this.s = s;
    const hf = { type: THREE.HalfFloatType };
    this.rtS = new THREE.WebGLRenderTarget(this.W, this.H, {
      samples: 4,
      type: THREE.HalfFloatType,
      depthTexture: new THREE.DepthTexture(this.W, this.H, THREE.FloatType),
    });
    this.rtC = new THREE.WebGLRenderTarget(this.W, this.H, hf);
    this.rtA = new THREE.WebGLRenderTarget(this.W, this.H, hf);
    this.rtB = new THREE.WebGLRenderTarget(this.W, this.H, hf);
    this.coc = new FullScreenQuad(new THREE.ShaderMaterial(cocShader));
    this.gat = new FullScreenQuad(new THREE.ShaderMaterial(gatherShader));
    this.gat.material.uniforms.res.value.set(this.W, this.H);
    this.fin = new FullScreenQuad(new THREE.ShaderMaterial(finalShader));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(this.W, this.H), 0.32, 0.55, 1.12);
  }

  shot(scene, cam, p, target) {
    const r = this.r;
    const s = this.s;
    r.setRenderTarget(this.rtS);
    r.clear();
    r.render(scene, cam);

    const u = this.coc.material.uniforms;
    u.tColor.value = this.rtS.texture;
    u.tDepth.value = this.rtS.depthTexture;
    u.focus.value = p.focus ?? 0.5;
    u.aper.value = (p.aper ?? 4) * s;
    u.maxCoc.value = (p.maxCoc ?? 10) * s;
    u.near.value = cam.near;
    u.far.value = cam.far;
    r.setRenderTarget(this.rtC);
    this.coc.render(r);

    const g = this.gat.material.uniforms;
    g.tIn.value = this.rtC.texture;
    g.maxCoc.value = (p.maxCoc ?? 10) * s;
    r.setRenderTarget(target);
    this.gat.render(r);

    const b = p.bloom || {};
    this.bloom.strength = b.strength ?? 0.32;
    this.bloom.radius = b.radius ?? 0.55;
    this.bloom.threshold = b.threshold ?? 1.12;
    if (this.bloom.strength > 0) this.bloom.render(r, null, target, 0, false);
  }

  final(o = {}) {
    const u = this.fin.material.uniforms;
    u.tA.value = this.rtA.texture;
    u.tB.value = this.rtB.texture;
    u.mixB.value = o.mixB || 0;
    u.mode.value = o.mode || 0;
    if (o.center) u.center.value.set(o.center[0], o.center[1]);
    // Reset every grade key each frame so distributed workers never drift or inherit state
    for (const k of ['expo', 'fade', 'vig', 'sat', 'contrast']) {
      u[k].value = o[k] !== undefined ? o[k] : GRADE0[k];
    }
    u.lift.value.set(...(o.lift || GRADE0.lift));
    u.gain.value.set(...(o.gain || GRADE0.gain));
    this.r.setRenderTarget(null);
    this.fin.render(this.r);
  }
}
