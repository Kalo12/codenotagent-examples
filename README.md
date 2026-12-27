# CodeNotAgent examples

[![CodeNotAgent Score](https://codenotagent.com/api/badge?score=40)](https://codenotagent.com)

Before-and-after examples that turn repetitive LLM agent loops into tested, deterministic Python and TypeScript.

[CodeNotAgent](https://codenotagent.com) takes a workflow description plus labeled input/output samples and writes plain rule-based code for the steps that do not need a model. Each generated module replays your samples in unit tests, and inputs the rules cannot decide are flagged with `needs_fallback()` so you can send only those to a model.

## Before and after

| Workflow | Before: LLM agent loop | After: deterministic code | Replay | Holdout | Est. tokens per run, before | Est. tokens per run, after |
| --- | --- | --- | --- | --- | --- | --- |
| [Ticket Tagger](examples/ticket-tagger) | 5 model calls: category, priority, summary, queue, retry | `tag_ticket()` returns category, priority, queue | 12/12 | 12/12 | 2,480 | 11 |
| [Invoice Extractor](examples/invoice-extractor) | Model reads each invoice, extracts fields, validates totals | `extract_invoice()` returns vendor, invoice number, date, tax, total | 12/12 | 12/12 | 3,120 | 11 |
| [Lead Parser](examples/lead-parser) | Model extracts name, company, email and classifies intent | `parse_lead()` returns name, company, email, intent | 12/12 | 10/12 | 2,760 | 11 |
| [Feedback Router](examples/feedback-router) | Model classifies topic and scores sentiment | `route_feedback()` returns topic and sentiment | 12/12 | 12/12 | 2,210 | 73 |

Token counts are **estimates** from the CodeNotAgent cost model, not measured API bills. "After" includes an estimated share of inputs that fall back to a small model. Replay is the match rate on the 12 training samples. Holdout is stratified cross-validation on samples held out from rule fitting.

## Layout

Each folder under `examples/` contains:

- `original-workflow.txt`: the LLM agent loop being replaced
- `samples.json`: the 12 labeled samples used to fit and test the rules
- `python/`: the generated module and its sample tests
- `typescript/`: the generated module and its sample tests

## Run the tests

Python 3.10+ and Node.js 22.18+ (native TypeScript support) are enough. No packages are required.

```bash
# Python: all 4 workflows
for d in examples/*/python; do (cd "$d" && python3 *_test.py); done

# TypeScript: all 4 workflows
for f in examples/*/typescript/*.test.ts; do node "$f"; done
```

With pytest:

```bash
pip install pytest
pytest examples
```

Each test prints `12/12 samples matched` when it passes.

Try a module on your own input:

```bash
python3 examples/ticket-tagger/python/support_ticket_tagger.py "Urgent: I was charged twice"
```

## Convert your own workflow

Paste a workflow and a few labeled samples at [codenotagent.com/convert](https://codenotagent.com/convert) to get the Python or TypeScript code, the replay and holdout results, and a savings receipt.

## License

MIT
