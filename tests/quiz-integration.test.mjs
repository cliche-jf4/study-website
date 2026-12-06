import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const M = require(path.join(root, "js", "marker.js"));

function loadSiteData() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, "js", "data.js"), "utf8") + "\nwindow.SUBJECTS = SUBJECTS;", ctx);
  vm.runInNewContext(fs.readFileSync(path.join(root, "js", "quiz-data.js"), "utf8"), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(root, "js", "pastpaper-data.js"), "utf8"), ctx);
  return ctx.window;
}

test("all 16 worksheet quizzes pass round-trip and blank checks", () => {
  const w = loadSiteData();
  const quizzes = Object.values(w.QUIZ_DATA || {});
  assert.equal(quizzes.length, 16);
  for (const q of quizzes) {
    assert.ok(q.groups.length > 0, `${q.id} has groups`);
    for (const { part } of M.flattenParts(q)) {
      const full = M.markPart(part, M.perfectResponse(part));
      assert.equal(full.awarded, part.marks, `${q.id}/${part.id} round-trip`);
      const blank = M.markPart(part, part.type === "multi" ? [] : part.type === "table" || part.type === "graph" ? {} : part.type === "numeric" ? { answer: "" } : "");
      assert.equal(blank.awarded, 0, `${q.id}/${part.id} blank`);
    }
  }
});

test("all 154 past-paper quizzes exist and pass round-trip and blank checks", () => {
  const w = loadSiteData();
  const expected = w.SUBJECTS.flatMap((s) => (s.yearwisePapers || []).map((p) => p.qp));
  assert.equal(expected.length, 154);
  for (const qp of expected) {
    const q = w.PASTPAPER_QUIZ[qp];
    assert.ok(q, `missing PASTPAPER_QUIZ entry for ${qp}`);
    assert.ok(q.groups.length > 0, `${q.id} has groups`);
    for (const { part } of M.flattenParts(q)) {
      const full = M.markPart(part, M.perfectResponse(part));
      assert.equal(full.awarded, part.marks, `${q.id}/${part.id} round-trip`);
      const blank = M.markPart(part, part.type === "multi" ? [] : part.type === "table" || part.type === "graph" ? {} : part.type === "numeric" ? { answer: "" } : "");
      assert.equal(blank.awarded, 0, `${q.id}/${part.id} blank`);
    }
  }
});

test("real worksheet marking: bio-ch5 graph, phys-momentum-moment numeric+working, and overrides", () => {
  const w = loadSiteData();
  const bio5 = w.QUIZ_DATA["bio-ch5"];
  const graphPart = M.flattenParts(bio5).find((x) => x.part.type === "graph")?.part;
  assert.ok(graphPart, "bio-ch5 has a graph part");
  assert.equal(M.markPart(graphPart, M.perfectResponse(graphPart)).awarded, graphPart.marks);

  const phys = w.QUIZ_DATA["phys-momentum-moment"];
  const calc = M.flattenParts(phys).find((x) => x.part.id === "4c")?.part;
  assert.ok(calc, "phys-momentum-moment has 4c");
  assert.equal(M.markPart(calc, { answer: "333 N" }).awarded, 4);
  const partial = M.markPart(calc, { answer: "999 N", working: "200 x 0.75 = 150, clockwise = 900" });
  assert.ok(partial.awarded >= 1 && partial.awarded < 4, `expected partial working marks, got ${partial.awarded}`);

  const r = M.markQuiz(phys, { "1a-ii": "wrong" }, { "1a-ii": 1 });
  assert.equal(r.selfAwarded, 1);
  assert.equal(r.awarded + r.selfAwarded, r.total);
});
