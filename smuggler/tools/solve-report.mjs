// Prints how solvable each target is. Run after changing the word list:
//   node smuggler/tools/solve-report.mjs [extra words to try...]
import { E, IDX } from "./engine.mjs";
const t0 = Date.now();
const extra = process.argv.slice(2);
const groups = { ...E.POOL, ...(extra.length ? { candidates: extra } : {}) };
for (const [lvl, list] of Object.entries(groups)) {
  console.log(`\n== ${lvl} (needs ${E.MIN_HIDINGS[lvl] ?? "-"} two-word hidings)`);
  for (const t of list) {
    const s = E.solve(t, IDX), two = s.filter(x => x.n === 2);
    console.log(t.padEnd(9), String(s.twoCount).padStart(5), "record", String(two[0]?.score ?? "-").padStart(3), " ", two.slice(0, 3).map(x => x.phrase).join(" | "));
  }
}
console.log(`\n${Date.now() - t0} ms`);
