# Drop Invoice Field Extractor into n8n or Make

Replace your repetitive LLM node with deterministic code on the happy path and route only ambiguous items to your fallback model (small).

## n8n (3-step setup)
1. **Add a Code node** before your existing OpenAI / LLM node. Set Mode to **Run Once for All Items** and Language to **JavaScript**, then paste the full contents of `n8n-code-node.js`.
   - The script reads `item.json.input`, `item.json.text`, `item.json.body`, or `item.json.message` (falling back to `JSON.stringify(item.json)`).
   - It outputs `result` (result.vendor, result.invoice_number, result.date, result.tax, result.total), `needs_fallback` (boolean), `confidence` (0 to 1), and `matched_rule`.
2. **Add an IF node** right after the Code node with condition:
   - Value 1: `{{ $json.needs_fallback }}`
   - Operator: **Boolean -> is true**
3. **Wire the two branches**:
   - **True branch**: connect to your existing OpenAI / small node (only edge cases hit the LLM).
   - **False branch**: bypass the LLM completely and map `{{ $json.result }}` directly into your next action node.

## Make.com / Webhook JSON Router snippet
If you run this step in Make.com via a lightweight serverless endpoint (Cloudflare Worker, Vercel Function, or AWS Lambda hosting `invoice-field-extractor.ts`), return this JSON shape:

```json
{
  "result": {
    "vendor": "<deterministic_value>",
    "invoice_number": "<deterministic_value>",
    "date": "<deterministic_value>",
    "tax": "<deterministic_value>",
    "total": "<deterministic_value>"
  },
  "needs_fallback": false,
  "confidence": 1,
  "matched_rule": "vendor,invoice_number,date,tax,total"
}
```

Then add a **Router** right after the HTTP module with two filters:
- **Route 1 (Zero-token happy path)**: `needs_fallback` Equal to `false` -> skip OpenAI module and map `result.*` fields directly.
- **Route 2 (Fallback)**: `needs_fallback` Equal to `true` -> send item to your OpenAI / small module.
