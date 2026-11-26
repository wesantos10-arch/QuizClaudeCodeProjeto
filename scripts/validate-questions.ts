import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateBank } from "../src/lib/validate-bank";

const file = fileURLToPath(new URL("../content/questions.json", import.meta.url));
const { errors, stats } = validateBank(JSON.parse(readFileSync(file, "utf8")));

for (const [level, s] of Object.entries(stats)) {
  console.log(
    `${level.padEnd(12)} ${s.total} questions · ${s.trueCount} true · ${s.reviewed} reviewed`,
  );
}

if (errors.length) {
  console.error(`\n✗ ${errors.length} problem(s) in content/questions.json:`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("\n✓ content/questions.json is valid");
