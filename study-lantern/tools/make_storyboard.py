"""Build annotated 4x2 Paper-cut Lightbox storyboard contact sheets from rendered stills."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


def load_font(size: int):
    for cand in [
        r"C:\Windows\Fonts\georgia.ttf",
        r"C:\Windows\Fonts\times.ttf",
        r"C:\Windows\Fonts\segoeui.ttf",
    ]:
        if Path(cand).exists():
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()


def build_sheet(spec_path: Path, stills_dir: Path, times: list[str], out_path: Path):
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    cols, rows = 4, 2
    tile_w, tile_h = 460, 259
    pad_x, pad_y = 24, 18
    cap_h = 62
    header_h = 84
    W = pad_x + cols * (tile_w + pad_x)
    H = header_h + rows * (tile_h + cap_h + pad_y) + pad_y

    canvas = Image.new("RGB", (W, H), (11, 14, 22))
    draw = ImageDraw.Draw(canvas)

    f_title = load_font(26)
    f_sub = load_font(16)
    f_meta = load_font(15)
    f_cap = load_font(14)

    # Header bar
    title = f"StudyHub Paper-cut Lightbox · {spec['subject'].title()} — {spec['title']} ({spec['dur']:.0f}s @ {spec['fps']}fps)"
    draw.text((pad_x, 18), title, fill=(244, 236, 220), font=f_title)
    draw.text((pad_x, 52), f"{spec['subtitle']} · Source: {spec['sourcePdf']}", fill=(156, 168, 190), font=f_sub)

    # Color ladder swatches top right
    sw_x = W - pad_x - 28 * 6
    for k in ["sky", "far", "midFar", "mid", "near", "accent"]:
        col = spec["ladder"].get(k, "#888888")
        draw.rectangle([sw_x, 26, sw_x + 22, 48], fill=col, outline=(255, 255, 255))
        sw_x += 28

    shots = spec["shots"]
    narration = spec.get("narration", [])

    for idx, ts in enumerate(times[:8]):
        r, c = divmod(idx, cols)
        x = pad_x + c * (tile_w + pad_x)
        y = header_h + r * (tile_h + cap_h + pad_y)
        img_path = stills_dir / f"s_{ts}.jpg"
        im = Image.open(img_path).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        canvas.paste(im, (x, y))
        draw.rectangle([x, y, x + tile_w, y + tile_h], outline=(48, 56, 74), width=1)

        t_val = float(ts)
        sh = next((s for s in shots if s["t0"] <= t_val < s["t1"]), shots[-1])
        cue = next((n["sub"] for n in narration if n["t0"] <= t_val <= n["t1"]), "")
        meta = f"{sh['id']} [{sh['framing']}] · t={ts}s · {sh['t0']:.1f}–{sh['t1']:.1f}s"
        draw.text((x + 2, y + tile_h + 8), meta, fill=(255, 200, 118), font=f_meta)
        line = (cue[:56] + "…") if len(cue) > 57 else (cue or sh["description"][:56])
        draw.text((x + 2, y + tile_h + 30), line, fill=(224, 222, 214), font=f_cap)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, quality=92)
    print(f"Wrote {out_path} ({W}x{H})")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec", required=True, type=Path)
    ap.add_argument("--stills", required=True, type=Path)
    ap.add_argument("--out", required=True, type=Path)
    ap.add_argument("--times", required=True, help="Comma-separated timestamps matching s_<t>.jpg")
    args = ap.parse_args()
    build_sheet(args.spec, args.stills, args.times.split(","), args.out)
