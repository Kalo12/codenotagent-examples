import json
from customer_feedback_router import route_feedback

SAMPLES = [
    {"input": "The checkout page crashes and I am angry about this bug.", "expected": {"topic":"bug","sentiment":"negative","route":"engineering","escalate":"yes"}},
    {"input": "I was charged twice and I am frustrated with billing.", "expected": {"topic":"billing","sentiment":"negative","route":"finance","escalate":"yes"}},
    {"input": "The package arrived late and shipping was terrible.", "expected": {"topic":"shipping","sentiment":"negative","route":"logistics","escalate":"yes"}},
    {"input": "Love the new dashboard, great work and thanks.", "expected": {"topic":"praise","sentiment":"positive","route":"success","escalate":"no"}},
    {"input": "There is a bug in search, results are broken.", "expected": {"topic":"bug","sentiment":"neutral","route":"engineering","escalate":"no"}},
    {"input": "Please refund the extra invoice charge.", "expected": {"topic":"billing","sentiment":"neutral","route":"finance","escalate":"no"}},
    {"input": "Shipping was fast and the box arrived in good shape. Thanks.", "expected": {"topic":"shipping","sentiment":"positive","route":"logistics","escalate":"no"}},
    {"input": "Great support team, I am happy with the help.", "expected": {"topic":"praise","sentiment":"positive","route":"success","escalate":"no"}},
    {"input": "The mobile app has a crash on launch. Urgent.", "expected": {"topic":"bug","sentiment":"neutral","route":"engineering","escalate":"no"}},
    {"input": "Billing portal is fine, just confirming my receipt.", "expected": {"topic":"billing","sentiment":"neutral","route":"finance","escalate":"no"}},
    {"input": "Where is my shipment? Delivery is delayed and I am angry.", "expected": {"topic":"shipping","sentiment":"negative","route":"logistics","escalate":"yes"}},
    {"input": "Wonderful onboarding, excellent product, thank you.", "expected": {"topic":"praise","sentiment":"positive","route":"success","escalate":"no"}},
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
        got = route_feedback(sample["input"])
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
