// Runs every examples/*/n8n-code-node.js against its samples.json in a mock n8n $input.all() sandbox.
import { readFileSync, readdirSync } from "node:fs";

const keys = ["input", "text", "body", "message"];
let failed = 0;
for (const dir of readdirSync("examples").sort()) {
  const code = readFileSync(`examples/${dir}/n8n-code-node.js`, "utf8");
  const samples = JSON.parse(readFileSync(`examples/${dir}/samples.json`, "utf8"));
  const items = samples.map((s, i) => ({ json: { id: s.id, [keys[i % 4]]: s.input } }));
  const run = new Function("$input", code);
  const out = run({ all: () => items });
  let matched = 0;
  samples.forEach((s, i) => {
    const o = out[i]?.json;
    if (!o || o.id !== s.id) return;
    const fields = Object.keys(s.expected);
    if (fields.every((f) => String(o.result?.[f] ?? "") === String(s.expected[f]))) matched += 1;
    if (typeof o.needs_fallback !== "boolean" || typeof o.confidence !== "number" || typeof o.matched_rule !== "string") {
      throw new Error(`${dir}: ${s.id} is missing needs_fallback, confidence, or matched_rule`);
    }
  });
  const ambiguous = run({ all: () => [{ json: { text: "zzzzz qwerty totally unrelated xylophone" } }] })[0].json;
  const ok = out.length === samples.length && matched === samples.length && ambiguous.needs_fallback === true;
  if (!ok) failed += 1;
  console.log(`${dir}: ${matched}/${samples.length} samples matched${ok ? "" : " (FAILED)"}`);
}
if (failed > 0) process.exit(1);
