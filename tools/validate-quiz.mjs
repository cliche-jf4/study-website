// Validates every quiz-src/*.json, runs the mark-scheme round-trip test, and builds js/quiz-data.js.
//   node tools/validate-quiz.mjs            (all files)
//   node tools/validate-quiz.mjs bio-ch5    (one id, no build)
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const M = require(path.join(root, "js", "marker.js"));
const only = process.argv[2];

const files = fs.readdirSync(path.join(root, "quiz-src")).filter((f) => f.endsWith(".json")).filter((f) => !only || f === only + ".json");
const TYPES = new Set(["mcq", "multi", "short", "numeric", "table", "graph", "draw", "selfmark"]);
const quizzes = {};
let errors = 0, warnings = 0, totalParts = 0, totalMarks = 0;

for (const f of files) {
  const errs = [], warns = [];
  const E = (m) => errs.push(m), W = (m) => warns.push(m);
  let q;
  try { q = JSON.parse(fs.readFileSync(path.join(root, "quiz-src", f), "utf8")); } catch (e) { console.log(`✖ ${f}: invalid JSON (${e.message})`); errors++; continue; }
  const tag = q.id || f;
  if (!q.id || f !== q.id + ".json") E(`id "${q.id}" must match file name`);
  for (const k of ["subject", "title", "source"]) if (!q[k]) E(`missing ${k}`);
  if (!Array.isArray(q.files) || !q.files.length) E("files[] required");
  for (const h of [...(q.files || []), q.source].filter(Boolean)) if (!fs.existsSync(path.join(root, h))) E(`file not found: ${h}`);
  if (!Array.isArray(q.groups) || !q.groups.length) E("groups[] required");
  const ids = new Set();
  let sum = 0;
  for (const g of q.groups || []) {
    if (!g.id || !g.title) E(`group missing id/title`);
    for (const fig of g.figures || []) if (!fs.existsSync(path.join(root, fig))) E(`group ${g.id}: missing figure ${fig}`);
    let gsum = 0;
    if (!Array.isArray(g.parts) || !g.parts.length) E(`group ${g.id}: parts[] required`);
    for (const p of g.parts || []) {
      const where = `${g.id}/${p.id}`;
      if (!p.id || ids.has(p.id)) E(`${where}: duplicate or missing part id`);
      ids.add(p.id);
      if (!TYPES.has(p.type)) { E(`${where}: bad type ${p.type}`); continue; }
      if (!Number.isInteger(p.marks) || p.marks < 1) E(`${where}: marks must be a positive integer`);
      if (!p.ref) E(`${where}: ref missing`);
      if (!p.prompt || !p.prompt.trim()) E(`${where}: prompt missing`);
      if (!p.scheme || !String(p.scheme).trim()) W(`${where}: no scheme text`);
      for (const fig of p.figures || []) if (!fs.existsSync(path.join(root, fig))) E(`${where}: missing figure ${fig}`);
      gsum += p.marks || 0;
      const a = p.answer || {};
      const ptsMarks = (arr) => (arr || []).reduce((n, x) => n + (x.marks == null ? 1 : x.marks), 0);
      switch (p.type) {
        case "mcq": {
          const keys = (p.options || []).map((o) => o.key);
          if (keys.length < 2) E(`${where}: mcq needs options`);
          if (!keys.includes(a.key)) E(`${where}: answer.key not in options`);
          break;
        }
        case "multi": {
          const keys = (p.options || []).map((o) => o.key);
          if (!a.keys || !a.keys.length || a.keys.some((k) => !keys.includes(k))) E(`${where}: answer.keys invalid`);
          break;
        }
        case "short": {
          if (!a.points || !a.points.length) { E(`${where}: answer.points required`); break; }
          a.points.forEach((pt, i) => { if (!pt.alts || !pt.alts.length || pt.alts.some((s) => !String(s).trim())) E(`${where}: point ${i} has no alts`); });
          if (a.mode === "anyN") { if (!a.n || a.n > a.points.length) E(`${where}: anyN needs n <= points`); if (a.n !== p.marks) W(`${where}: anyN n (${a.n}) != marks (${p.marks})`); }
          else if (ptsMarks(a.points) !== p.marks) E(`${where}: mode all but point marks (${ptsMarks(a.points)}) != part marks (${p.marks})`);
          break;
        }
        case "numeric":
          if (typeof a.value !== "number") E(`${where}: answer.value must be a number`);
          break;
        case "table": {
          const inputs = p.table ? M.tableInputs(p) : [];
          if (!inputs.length) E(`${where}: table needs input cells`);
          inputs.forEach(({ cell }) => { if (!cell.answer || !cell.answer.length) E(`${where}: input cell without answer`); });
          break;
        }
        case "graph": {
          const gr = p.graph;
          if (!gr || !gr.expected || gr.expected.length < 2) { E(`${where}: graph.expected needs >= 2 points`); break; }
          const cm = (gr.checks || []).reduce((n, c) => n + (c.marks == null ? 1 : c.marks), 0);
          if (cm !== p.marks) E(`${where}: graph check marks (${cm}) != part marks (${p.marks})`);
          break;
        }
        case "draw": case "selfmark":
          if (!a.points || !a.points.length) E(`${where}: answer.points required`);
          else if (ptsMarks(a.points) !== p.marks) E(`${where}: self-mark point marks (${ptsMarks(a.points)}) != part marks (${p.marks})`);
          break;
      }
      // round trip: the mark scheme's own answer must score full marks; blank must score 0
      try {
        const full = M.markPart(p, M.perfectResponse(p));
        if (full.awarded !== p.marks) E(`${where}: round-trip scored ${full.awarded}/${p.marks} on its own mark scheme`);
        const blank = M.markPart(p, p.type === "multi" ? [] : p.type === "table" || p.type === "graph" ? {} : p.type === "numeric" ? { answer: "" } : "");
        if (blank.awarded !== 0) E(`${where}: blank answer scored ${blank.awarded}`);
      } catch (e) { E(`${where}: marker threw ${e.message}`); }
    }
    if (g.declaredMarks != null && g.declaredMarks !== gsum) E(`group ${g.id}: parts sum ${gsum} != declaredMarks ${g.declaredMarks}`);
    if (g.declaredMarks == null) W(`group ${g.id}: no declaredMarks`);
    sum += gsum;
  }
  totalParts += ids.size; totalMarks += sum;
  console.log(`${errs.length ? "✖" : "✔"} ${tag}: ${ids.size} parts, ${sum} marks${errs.length ? "" : ""}`);
  errs.forEach((m) => console.log("    ERROR  " + m));
  warns.slice(0, 8).forEach((m) => console.log("    warn   " + m));
  if (warns.length > 8) console.log(`    warn   (+${warns.length - 8} more)`);
  errors += errs.length; warnings += warns.length;
  if (!errs.length) quizzes[q.id] = q;
}

console.log(`\n${files.length} files · ${totalParts} parts · ${totalMarks} marks · ${errors} errors · ${warnings} warnings`);
if (!only) {
  if (errors) { console.log("Not building js/quiz-data.js (fix errors first)."); process.exit(1); }
  const js = "// GENERATED by tools/validate-quiz.mjs from quiz-src/*.json (do not hand-edit)\n" +
    "window.QUIZ_DATA = " + JSON.stringify(quizzes) + ";\n";
  fs.writeFileSync(path.join(root, "js", "quiz-data.js"), js);
  console.log(`js/quiz-data.js written (${Object.keys(quizzes).length} quizzes, ${(js.length / 1024).toFixed(0)} KB)`);
} else if (errors) process.exit(1);
