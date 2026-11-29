// Run with: node --test smuggler/test
import test from "node:test";
import assert from "node:assert/strict";
import { E, DICT, IDX } from "../tools/engine.mjs";

const cases = [
  ["hot terrace", "otter", "ok", 25],
  ["magic attic", "cat", "ok", 23],
  ["Magic-attic!", "cat", "ok", 23],
  ["span the rest", "panther", "ok", 36],
  ["opera venue", "raven", "ok", 25],
  ["lottery win", "otter", "inside"],
  ["cat nap", "catnap", "unburied"],
  ["hello", "cat", "short"],
  ["a b c d e f", "cat", "long"],
  ["the sea lingered", "seal", "ok", 15],
];
for (const [phrase, target, want, st] of cases) {
  test(`${phrase} / ${target}`, () => {
    const a = E.analyse(phrase, target, DICT);
    assert.equal(a.ok ? "ok" : a.reason, want);
    if (st !== undefined) { assert.equal(E.stealth(a), st); assert.deepEqual(a.unknown, []); }
  });
}

test("dictionary has everyday words and contractions, not junk", () => {
  for (const w of ["lingered", "cafe", "dont", "youre", "lorry", "colour", "color", "a", "i"]) assert.ok(DICT.has(w), w);
  for (const w of ["cs", "ho", "chaparral", "ken", "thy"]) assert.ok(!DICT.has(w), w);
  for (const w of DICT) assert.match(w, /^[a-z]+$/);
});

test("every pool word is solvable at its level", () => {
  for (const lvl of ["easy", "medium", "hard"])
    for (const t of E.POOL[lvl]) assert.ok(E.solve(t, IDX).twoCount >= E.MIN_HIDINGS[lvl], t);
});

test("a day picks three words, the same every time", () => {
  const a = E.pickDay("2026-11-29", IDX, {}), b = E.pickDay("2026-11-29", IDX, {});
  assert.equal(a.length, 3); assert.deepEqual(a, b);
});
