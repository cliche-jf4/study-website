import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const M = require("../js/marker.js");

const short = (points, extra = {}) => ({ id: "t", ref: "1", type: "short", marks: points.length, answer: { points, ...extra } });

test("normalise: units, UK/US spelling", () => {
  assert.equal(M.normalise("CO₂"), "carbon dioxide");
  assert.ok(M.tokens("Haemoglobin").includes(M.tokens("hemoglobin")[0]));
});

test("short: paraphrase of mark scheme point is credited (goblet cells)", () => {
  const part = short([
    { alts: ["goblet cells produce mucus", "mucus traps bacteria"] },
    { alts: ["cilia sweep mucus upwards", "cilia move mucus away from lungs"] },
  ]);
  const r = M.markPart(part, "The goblet cells make mucus which traps bacteria and the cilia move the mucus up away from the lungs.");
  assert.equal(r.awarded, 2);
});

test("short: partial credit and zero for blank/wrong", () => {
  const part = short([{ alts: ["lack of iron"] }, { alts: ["iron needed to make haemoglobin"] }]);
  assert.equal(M.markPart(part, "").awarded, 0);
  assert.equal(M.markPart(part, "photosynthesis happens in leaves").awarded, 0);
  assert.equal(M.markPart(part, "there is a lack of iron").awarded, 1);
  assert.equal(M.markPart(part, "lack of iron, iron is needed to make haemoglobin").awarded, 2);
});

test("short: anyN caps marks and over-answering does not exceed max", () => {
  const part = { id: "t", ref: "1", type: "short", marks: 2, answer: { mode: "anyN", n: 2, points: [
    { alts: ["fewer calories"] }, { alts: ["less tooth decay"] }, { alts: ["prevent obesity"] } ] } };
  assert.equal(M.markPart(part, "fewer calories, less tooth decay and prevent obesity").awarded, 2);
});

test("short: reject phrase blocks a point", () => {
  const part = short([{ alts: ["produces energy"], reject: ["makes energy"] }]);
  assert.equal(M.markPart(part, "it makes energy").awarded, 0);
});

test("mcq and multi", () => {
  assert.equal(M.markPart({ id: "m", type: "mcq", marks: 1, answer: { key: "C" } }, "c").awarded, 1);
  assert.equal(M.markPart({ id: "m", type: "mcq", marks: 1, answer: { key: "C" } }, "B").awarded, 0);
  const multi = { id: "m", type: "multi", marks: 2, answer: { keys: ["A", "C"] } };
  assert.equal(M.markPart(multi, ["A", "C"]).awarded, 2);
  assert.equal(M.markPart(multi, ["A", "B"]).awarded, 0);
});

test("parseNumber handles standard form, commas, fractions", () => {
  assert.equal(M.parseNumber("3 x 10^8 m/s"), 3e8);
  assert.equal(M.parseNumber("3×10^8"), 3e8);
  assert.equal(M.parseNumber("2,500 J"), 2500);
  assert.equal(M.parseNumber("1/4"), 0.25);
  assert.equal(M.parseNumber("6.5e-3"), 0.0065);
  assert.ok(Number.isNaN(M.parseNumber("abc")));
});

test("numeric: tolerance, unit note, working marks", () => {
  const part = { id: "n", type: "numeric", marks: 3, answer: { value: 30, tol: 0.5, units: ["ohm"],
    working: [{ alts: ["r = v / i", "resistance equals voltage divided by current"] }] } };
  assert.equal(M.markPart(part, { answer: "30 ohm" }).awarded, 3);
  assert.equal(M.markPart(part, { answer: "30.4" }).awarded, 3);
  assert.equal(M.markPart(part, { answer: "40", working: "R = V / I" }).awarded, 1);
  assert.equal(M.markPart(part, { answer: "40" }).awarded, 0);
});

test("table: per-cell marks", () => {
  const part = { id: "t", type: "table", marks: 2, table: { headers: ["a", "b"], rows: [["x", { input: true, answer: ["phagocytosis", "engulf bacteria"] }], ["y", { input: true, answer: ["blood clotting"] }]] } };
  assert.equal(M.markPart(part, { "0,1": "they engulf bacteria", "1,1": "clotting of blood" }).awarded, 2);
  assert.equal(M.markPart(part, { "0,1": "they engulf bacteria" }).awarded, 1);
});

test("graph: scale, axes, points, line", () => {
  const g = { id: "g", type: "graph", marks: 4, graph: { expected: [[0, 5], [1, 7.6], [2, 8.2]], tol: { x: 0.2, y: 0.3 },
    checks: [{ id: "S", type: "scale" }, { id: "A", type: "axes", xAny: ["time"], yAny: ["haemoglobin", "hemoglobin"] }, { id: "P", type: "points" }, { id: "L", type: "line", mode: "join" }] } };
  const points = [{ x: 0, y: 5 }, { x: 1, y: 7.6 }, { x: 2, y: 8.2 }];
  const good = { points, segments: [[0, 1], [1, 2]], axis: { xmin: 0, xmax: 2.5, ymin: 4, ymax: 9 }, xLabel: "Time (months)", yLabel: "Haemoglobin" };
  assert.equal(M.markPart(g, good).awarded, 4);
  const tiny = { ...good, axis: { xmin: 0, xmax: 50, ymin: 0, ymax: 50 } };
  assert.equal(M.markPart(g, tiny).awarded, 3);
  assert.equal(M.markPart(g, { points: [], axis: good.axis }).awarded, 0);
});

test("self-mark parts follow the ticked points", () => {
  const part = { id: "d", type: "draw", marks: 2, answer: { points: [{ alts: ["label A"] }, { alts: ["label B"] }] } };
  assert.equal(M.markPart(part, { checked: [true, false] }).awarded, 1);
  assert.equal(M.markPart(part, undefined).awarded, 0);
});

test("perfectResponse round-trips for every type", () => {
  const parts = [
    short([{ alts: ["lack of iron"] }, { alts: ["makes haemoglobin"] }]),
    { id: "m", type: "mcq", marks: 1, answer: { key: "B" } },
    { id: "m2", type: "multi", marks: 2, answer: { keys: ["A", "D"] } },
    { id: "n", type: "numeric", marks: 2, answer: { value: 9.2, tol: 0.1, units: ["mA"] } },
    { id: "t", type: "table", marks: 1, table: { rows: [[{ input: true, answer: ["x y"] }]] } },
    { id: "d", type: "draw", marks: 2, answer: { points: [{ alts: ["a"] }, { alts: ["b"] }] } },
  ];
  for (const p of parts) assert.equal(M.markPart(p, M.perfectResponse(p)).awarded, p.marks, p.type);
});

test("markQuiz totals and overrides are tracked separately", () => {
  const quiz = { groups: [{ id: "1", parts: [
    { id: "a", ref: "(a)", type: "mcq", marks: 1, answer: { key: "A" } },
    { id: "b", ref: "(b)", type: "short", marks: 2, answer: { points: [{ alts: ["lack of iron"] }, { alts: ["makes haemoglobin"] }] } } ] }] };
  const r = M.markQuiz(quiz, { a: "A", b: "iron deficiency" }, { b: 2 });
  assert.equal(r.max, 3);
  assert.equal(r.awarded + r.selfAwarded, r.total);
  assert.ok(r.selfAwarded >= 1);
  assert.equal(r.total, 3);
});
