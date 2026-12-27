import json
from support_ticket_tagger import tag_ticket

SAMPLES = [
    {"input": "Urgent: I was charged twice on my subscription invoice this month.", "expected": {"category":"billing","priority":"high","queue":"billing"}},
    {"input": "Please refund the duplicate payment listed on invoice 4412.", "expected": {"category":"billing","priority":"normal","queue":"billing"}},
    {"input": "The export button crashes with a 500 error on Safari. Urgent.", "expected": {"category":"bug","priority":"high","queue":"engineering"}},
    {"input": "Please add a dark mode theme toggle to settings.", "expected": {"category":"feature","priority":"normal","queue":"product"}},
    {"input": "I am locked out after too many password attempts. Urgent, I need access today.", "expected": {"category":"account","priority":"high","queue":"success"}},
    {"input": "Can you change the email on my account profile?", "expected": {"category":"account","priority":"normal","queue":"success"}},
    {"input": "The dashboard is broken and shows a blank screen. Urgent.", "expected": {"category":"bug","priority":"high","queue":"engineering"}},
    {"input": "I would like a CSV export feature for weekly reports.", "expected": {"category":"feature","priority":"normal","queue":"product"}},
    {"input": "My payment failed and the receipt never arrived.", "expected": {"category":"billing","priority":"normal","queue":"billing"}},
    {"input": "The login form rejects my 2fa code every morning.", "expected": {"category":"account","priority":"normal","queue":"success"}},
    {"input": "The app throws an exception when I save a draft. Urgent.", "expected": {"category":"bug","priority":"high","queue":"engineering"}},
    {"input": "Please add SSO support as a new feature this quarter.", "expected": {"category":"feature","priority":"normal","queue":"product"}},
]


CASE_SENSITIVE_FIELDS = set([])


def _normalize(value: str, case_sensitive: bool = False) -> str:
    trimmed = str(value).strip()
    if trimmed.startswith("[") and trimmed.endswith("]"):
        try:
            parsed = json.loads(trimmed)
            if isinstance(parsed, list):
                return json.dumps(sorted(str(item).strip() if case_sensitive else str(item).strip().lower() for item in parsed))
        except Exception:
            pass
    return trimmed if case_sensitive else trimmed.lower()


def test_samples_match_expected_outputs():
    failures = []
    for index, sample in enumerate(SAMPLES, start=1):
        got = tag_ticket(sample["input"])
        for key, value in sample["expected"].items():
            cs = key in CASE_SENSITIVE_FIELDS
            actual = _normalize(got.get(key, ""), cs)
            wanted = _normalize(value, cs)
            if actual != wanted:
                failures.append(f"sample {index} field {key}: expected {wanted!r}, got {actual!r}")
    assert not failures, "\n".join(failures)


if __name__ == "__main__":
    test_samples_match_expected_outputs()
    print(f"{len(SAMPLES)}/{len(SAMPLES)} samples matched")
