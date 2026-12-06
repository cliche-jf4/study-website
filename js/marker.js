/* ============================================================
   StudyHub marker — deterministic marking against mark-scheme data.
   Works in the browser (window.Marker) and Node (module.exports).
   No network, no AI: keyword/term-coverage matching.
   ============================================================ */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Marker = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STOP = new Set(("a an the of to in on at by for and or but is are was were be been being it its this that these those " +
    "as with from into than then so such not no can could may might will would should has have had do does did there their they them " +
    "which who whom whose when where while also very more most some any each both either neither eq").split(" "));

  const UK = { haemoglobin: "hemoglobin", oesophagus: "esophagus", anaemia: "anemia", oestrogen: "estrogen", faeces: "feces",
    colour: "color", fibre: "fiber", litre: "liter", metre: "meter", centre: "center", sulphur: "sulfur", aluminium: "aluminum",
    grey: "gray", behaviour: "behavior", haemophilia: "hemophilia", leukaemia: "leukemia", foetus: "fetus", programme: "program" };

  function stem(w) {
    if (w.length <= 3 || /^\d/.test(w)) return w;
    if (UK[w]) w = UK[w];
    if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
    if (w.endsWith("sses")) return w.slice(0, -2);
    if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3).replace(/(.)\1$/, "$1");
    if (w.endsWith("ed") && w.length > 4) return w.slice(0, -2).replace(/(.)\1$/, "$1");
    if (w.endsWith("es") && w.length > 4 && /(s|x|z|ch|sh|o)es$/.test(w)) return w.slice(0, -2);
    if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us") && !w.endsWith("is") && w.length > 3) return w.slice(0, -1);
    if (w.endsWith("e") && w.length > 4) return w.slice(0, -1);
    return w;
  }

  function normalise(s) {
    return String(s == null ? "" : s)
      .toLowerCase()
      .replace(/[\u2010-\u2015\u2212]/g, "-")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/co\u2082|co2/g, "carbon dioxide")
      .replace(/\bo\u2082\b|\bo2\b/g, "oxygen")
      .replace(/\bh\u2082o\b|\bh2o\b/g, "water")
      .replace(/\batp\b/g, "atp")
      .replace(/\+/g, " plus ")
      .replace(/[^a-z0-9.%\-\s/]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokens(s, keepStop) {
    return normalise(s)
      .replace(/[/\-]/g, " ")
      .split(" ")
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w && (keepStop || !STOP.has(w)))
      .map(stem);
  }

  /* Does the answer cover this alternative phrase? */
  function coversAlt(answerTokenSet, answerNorm, alt) {
    const a = normalise(alt);
    if (!a) return false;
    if (answerNorm.includes(a)) return true;
    const t = tokens(alt);
    if (!t.length) return false;
    let hit = 0;
    for (const w of t) if (answerTokenSet.has(w)) hit++;
    if (t.length === 1) return hit === 1;
    if (t.length === 2) return hit === 2;
    return hit / t.length >= 0.8;
  }

  function matchPoint(answerText, point) {
    const norm = normalise(answerText);
    const set = new Set(tokens(answerText));
    for (const rej of point.reject || []) if (norm.includes(normalise(rej))) return false;
    return (point.alts || []).some((alt) => coversAlt(set, norm, alt));
  }

  /* ---------- numbers ---------- */
  function parseNumber(raw) {
    if (raw == null) return NaN;
    let s = String(raw).toLowerCase().replace(/,/g, "").replace(/\u2212/g, "-").replace(/\u00d7|\bx\b|\*/g, "x");
    s = s.replace(/\s+/g, " ");
    let m = s.match(/(-?\d+(?:\.\d+)?)\s*(?:x\s*10\s*(?:\^|\*\*)?\s*([+\-]?\d+))/);
    if (m) return parseFloat(m[1] + "e" + m[2]);
    m = s.match(/(-?\d+(?:\.\d+)?)\s*e\s*([+\-]?\d+)/);
    if (m) return parseFloat(m[1] + "e" + m[2]);
    m = s.match(/(-?\d+)\s*\/\s*(\d+)/);
    if (m && parseInt(m[2], 10) !== 0) return parseInt(m[1], 10) / parseInt(m[2], 10);
    m = s.match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }

  function numClose(v, target, tol, rtol) {
    if (!isFinite(v)) return false;
    const abs = tol != null ? tol : 0;
    const rel = rtol != null ? rtol : (tol == null ? 0.01 : 0);
    return Math.abs(v - target) <= Math.max(abs, Math.abs(target) * rel) + 1e-12;
  }

  /* ---------- result helpers ---------- */
  const res = (awarded, max, matched, missed, extra) =>
    Object.assign({ awarded: Math.max(0, Math.min(max, awarded)), max, status: "marked", matched: matched || [], missed: missed || [] }, extra || {});

  function markShort(part, response) {
    const text = typeof response === "string" ? response : (response && response.text) || "";
    const a = part.answer || {};
    const pts = a.points || [];
    const max = part.marks;
    if (!text.trim()) return res(0, max, [], pts.map((p) => p.label || p.alts[0]));
    const matched = [], missed = [];
    let got = 0;
    for (const p of pts) {
      if (matchPoint(text, p)) { matched.push(p.label || p.alts[0]); got += p.marks == null ? 1 : p.marks; }
      else missed.push(p.label || p.alts[0]);
    }
    const cap = a.mode === "anyN" && a.n ? Math.min(a.n, max) : max;
    return res(Math.min(got, cap), max, matched, missed);
  }

  function markMcq(part, response) {
    const ans = (part.answer && part.answer.key) || "";
    const ok = String(response || "").toUpperCase() === String(ans).toUpperCase();
    return res(ok ? part.marks : 0, part.marks, ok ? [ans] : [], ok ? [] : [ans]);
  }

  function markMulti(part, response) {
    const keys = (part.answer.keys || []).map((k) => k.toUpperCase());
    const given = new Set((Array.isArray(response) ? response : []).map((k) => String(k).toUpperCase()));
    let got = 0; const matched = [], missed = [];
    for (const k of keys) { if (given.has(k)) { got++; matched.push(k); } else missed.push(k); }
    const wrong = [...given].filter((k) => !keys.includes(k)).length;
    return res(Math.max(0, got - wrong) * (part.marks / keys.length), part.marks, matched, missed);
  }

  function markNumeric(part, response) {
    const a = part.answer;
    const resp = typeof response === "object" && response ? response : { answer: response };
    const v = parseNumber(resp.answer);
    const targets = [a.value].concat(a.alts || []);
    const ok = targets.some((t) => numClose(v, t, a.tol, a.rtol));
    const label = String(a.value) + (a.units && a.units[0] ? " " + a.units[0] : "");
    if (ok) return res(part.marks, part.marks, [label], [], {
      note: a.units && a.units.length && !a.units.some((u) => normalise(resp.answer).includes(normalise(u)))
        ? "Correct value — remember the unit (" + a.units[0] + ")." : "" });
    let got = 0; const matched = [], missed = [label];
    if (resp.working && a.working) {
      for (const p of a.working) {
        if (matchPoint(resp.working, p)) { got += p.marks == null ? 1 : p.marks; matched.push(p.label || p.alts[0]); }
      }
      got = Math.min(got, Math.max(0, part.marks - 1));
    }
    return res(got, part.marks, matched, missed);
  }

  function cellKey(r, c) { return r + "," + c; }

  function tableInputs(part) {
    const out = [];
    (part.table.rows || []).forEach((row, r) => row.forEach((cell, c) => {
      if (cell && typeof cell === "object" && cell.input) out.push({ r, c, cell });
    }));
    return out;
  }

  function markTable(part, response) {
    const inputs = tableInputs(part);
    const resp = response || {};
    const per = part.marks / (inputs.length || 1);
    let got = 0; const matched = [], missed = [];
    for (const { r, c, cell } of inputs) {
      const val = resp[cellKey(r, c)] || "";
      const ok = val.trim() && matchPoint(val, { alts: cell.answer, reject: cell.reject });
      const label = (cell.label || cell.answer[0]);
      if (ok) { got += cell.marks == null ? per : cell.marks; matched.push(label); } else missed.push(label);
    }
    return res(Math.round(got * 100) / 100, part.marks, matched, missed);
  }

  /* ---------- graph ---------- */
  function markGraph(part, response) {
    const g = part.graph;
    const r = response || {};
    const pts = r.points || [];
    const axis = r.axis || { xmin: 0, xmax: 1, ymin: 0, ymax: 1 };
    const matched = [], missed = [];
    let got = 0;
    for (const chk of g.checks) {
      const m = chk.marks == null ? 1 : chk.marks;
      let earned = 0;
      if (chk.type === "scale") {
        const xs = g.expected.map((p) => p[0]), ys = g.expected.map((p) => p[1]);
        const sx = (Math.max(...xs) - Math.min(...xs)) / ((axis.xmax - axis.xmin) || 1);
        const sy = (Math.max(...ys) - Math.min(...ys)) / ((axis.ymax - axis.ymin) || 1);
        const frac = chk.fraction || 0.5;
        const uniform = axis.xmax > axis.xmin && axis.ymax > axis.ymin;
        earned = pts.length > 0 && uniform && sx > frac && sy > frac ? m : 0;
      } else if (chk.type === "axes") {
        const okX = (chk.xAny || []).some((w) => normalise(r.xLabel || "").includes(normalise(w)));
        const okY = (chk.yAny || []).some((w) => normalise(r.yLabel || "").includes(normalise(w)));
        earned = (okX && okY) ? m : 0;
        if (chk.splitMarks && m >= 2) earned = (okX ? 1 : 0) + (okY ? 1 : 0);
      } else if (chk.type === "points") {
        const tx = (g.tol && g.tol.x != null ? g.tol.x : (axis.xmax - axis.xmin) * 0.03);
        const ty = (g.tol && g.tol.y != null ? g.tol.y : (axis.ymax - axis.ymin) * 0.03);
        const used = new Set(); let hit = 0;
        for (const [ex, ey] of g.expected) {
          const k = pts.findIndex((p, i) => !used.has(i) && Math.abs(p.x - ex) <= tx && Math.abs(p.y - ey) <= ty);
          if (k >= 0) { used.add(k); hit++; }
        }
        const need = chk.minPoints != null ? chk.minPoints : g.expected.length;
        earned = hit >= need ? m : Math.floor((m * hit) / g.expected.length);
        if (hit < g.expected.length - 1 && chk.allOrNothing) earned = 0;
      } else if (chk.type === "line") {
        const segs = r.segments || [];
        if (chk.mode === "best") {
          const L = g.expectedLine;
          if (L) {
            const tolY = L.tol != null ? L.tol : (axis.ymax - axis.ymin) * 0.05;
            earned = segs.some((s) => {
              const p = pts[s[0]], q = pts[s[1]];
              if (!p || !q || p.x === q.x) return false;
              const slope = (q.y - p.y) / (q.x - p.x);
              const icpt = p.y - slope * p.x;
              return Math.abs(slope - L.m) <= (L.mTol != null ? L.mTol : Math.abs(L.m) * 0.15 + 1e-9) &&
                     Math.abs(icpt - L.c) <= tolY;
            }) ? m : 0;
          }
        } else {
          const tx = (g.tol && g.tol.x != null ? g.tol.x : (axis.xmax - axis.xmin) * 0.03);
          const ty = (g.tol && g.tol.y != null ? g.tol.y : (axis.ymax - axis.ymin) * 0.03);
          const idxOf = (ex, ey) => pts.findIndex((p) => Math.abs(p.x - ex) <= tx && Math.abs(p.y - ey) <= ty);
          let ok = g.expected.length > 1;
          for (let i = 0; i + 1 < g.expected.length && ok; i++) {
            const a = idxOf(...g.expected[i]), b = idxOf(...g.expected[i + 1]);
            if (a < 0 || b < 0 || !segs.some((s) => (s[0] === a && s[1] === b) || (s[0] === b && s[1] === a))) ok = false;
          }
          earned = ok ? m : 0;
        }
      }
      if (earned >= m) matched.push(chk.label || chk.id); else missed.push(chk.label || chk.id);
      got += earned;
    }
    return res(got, part.marks, matched, missed);
  }

  /* ---------- self-mark (draw / label) ---------- */
  function markSelf(part, response) {
    const pts = (part.answer && part.answer.points) || [];
    const checked = (response && response.checked) || [];
    let got = 0; const matched = [], missed = [];
    pts.forEach((p, i) => {
      if (checked[i]) { got += p.marks == null ? 1 : p.marks; matched.push(p.label || p.alts[0]); }
      else missed.push(p.label || p.alts[0]);
    });
    return res(got, part.marks, matched, missed, { status: (response && response.confirmed) ? "marked" : "self" });
  }

  function markPart(part, response) {
    switch (part.type) {
      case "mcq": return markMcq(part, response);
      case "multi": return markMulti(part, response);
      case "numeric": return markNumeric(part, response);
      case "table": return markTable(part, response);
      case "graph": return markGraph(part, response);
      case "draw": case "selfmark": return markSelf(part, response);
      case "short": default: return markShort(part, response);
    }
  }

  /* A perfect response built from the mark scheme itself — used by round-trip tests. */
  function perfectResponse(part) {
    const a = part.answer || {};
    switch (part.type) {
      case "mcq": return a.key;
      case "multi": return a.keys.slice();
      case "numeric": return { answer: String(a.value) + (a.units && a.units[0] ? " " + a.units[0] : "") };
      case "table": { const o = {}; tableInputs(part).forEach(({ r, c, cell }) => { o[cellKey(r, c)] = cell.answer[0]; }); return o; }
      case "graph": {
        const g = part.graph;
        const xs = g.expected.map((p) => p[0]), ys = g.expected.map((p) => p[1]);
        const pad = (n, lo) => lo;
        const axis = { xmin: Math.min(...xs) - 0.1 * (Math.max(...xs) - Math.min(...xs) || 1), xmax: Math.max(...xs) + 0.1 * (Math.max(...xs) - Math.min(...xs) || 1),
                       ymin: Math.min(...ys) - 0.1 * (Math.max(...ys) - Math.min(...ys) || 1), ymax: Math.max(...ys) + 0.1 * (Math.max(...ys) - Math.min(...ys) || 1) };
        const points = g.expected.map((p) => ({ x: p[0], y: p[1] }));
        const segments = []; for (let i = 0; i + 1 < points.length; i++) segments.push([i, i + 1]);
        const ax = g.checks.find((c) => c.type === "axes") || {};
        return { points, segments, axis, xLabel: (ax.xAny || [""])[0], yLabel: (ax.yAny || [""])[0] };
      }
      case "draw": case "selfmark": return { checked: (a.points || []).map(() => true), confirmed: true };
      default: {
        const mode = a.mode === "anyN" && a.n ? a.n : (a.points || []).length;
        return (a.points || []).slice(0, mode).map((p) => p.alts[0]).join(". ");
      }
    }
  }

  function flattenParts(quiz) {
    const out = [];
    for (const g of quiz.groups || []) for (const p of g.parts) out.push({ group: g, part: p });
    return out;
  }

  /* Mark a whole attempt. overrides: { partId: marks } (self-awarded, tracked separately) */
  function markQuiz(quiz, responses, overrides) {
    const rows = []; let awarded = 0, max = 0, selfAwarded = 0;
    for (const { group, part } of flattenParts(quiz)) {
      const r = markPart(part, responses[part.id]);
      let final = r.awarded, overridden = false;
      if (overrides && overrides[part.id] != null && overrides[part.id] > r.awarded) {
        selfAwarded += Math.min(overrides[part.id], part.marks) - r.awarded;
        final = Math.min(overrides[part.id], part.marks); overridden = true;
      }
      awarded += r.awarded; max += part.marks;
      rows.push({ groupId: group.id, partId: part.id, ref: part.ref, marks: part.marks, auto: r.awarded, final, overridden, result: r });
    }
    return { rows, awarded, selfAwarded, total: awarded + selfAwarded, max };
  }

  return { normalise, tokens, matchPoint, parseNumber, markPart, markQuiz, perfectResponse, flattenParts, tableInputs };
});
