// Validates js/pastpaper-data.js against js/data.js and js/marker.js.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const M = require(path.join(root, "js", "marker.js"));

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "js", "data.js"), "utf8") + "\nwindow.SUBJECTS = SUBJECTS;", ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js", "pastpaper-data.js"), "utf8"), ctx);

const pp = ctx.window.PASTPAPER_QUIZ || {};
const expected = ctx.window.SUBJECTS.flatMap((s) => (s.yearwisePapers || []).map((p) => p.qp));

let errors = 0;
let totalParts = 0;
let totalMarks = 0;
const typeCounts = {};

for (const qp of expected) {
  const q = pp[qp];
  if (!q) {
    console.log(`✖ Missing paper in PASTPAPER_QUIZ: ${qp}`);
    errors++;
    continue;
  }
  if (!q.groups || !q.groups.length) {
    console.log(`✖ Empty groups: ${qp}`);
    errors++;
    continue;
  }
  for (const g of q.groups) {
    for (const part of g.parts || []) {
      totalParts++;
      totalMarks += part.marks;
      typeCounts[part.type] = (typeCounts[part.type] || 0) + 1;
      try {
        const full = M.markPart(part, M.perfectResponse(part));
        if (full.awarded !== part.marks) {
          console.log(`✖ Round-trip failed (${full.awarded}/${part.marks}): ${q.id} ${part.id}`);
          errors++;
        }
        const blankResp = part.type === "multi" ? [] : part.type === "table" || part.type === "graph" ? {} : part.type === "numeric" ? { answer: "" } : "";
        const blank = M.markPart(part, blankResp);
        if (blank.awarded !== 0) {
          console.log(`✖ Blank scored ${blank.awarded}: ${q.id} ${part.id}`);
          errors++;
        }
      } catch (e) {
        console.log(`✖ Marker threw on ${q.id} ${part.id}: ${e.message}`);
        errors++;
      }
    }
  }
}

console.log(`${Object.keys(pp).length}/${expected.length} papers · ${totalParts} parts · ${totalMarks} marks · ${errors} errors`);
console.log("Types:", typeCounts);
if (errors) process.exit(1);
