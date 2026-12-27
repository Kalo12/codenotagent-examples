import { routeFeedback } from "./customer-feedback-router.ts";

const samples = [
  {
    "input": "The checkout page crashes and I am angry about this bug.",
    "expected": {
      "topic": "bug",
      "sentiment": "negative",
      "route": "engineering",
      "escalate": "yes"
    }
  },
  {
    "input": "I was charged twice and I am frustrated with billing.",
    "expected": {
      "topic": "billing",
      "sentiment": "negative",
      "route": "finance",
      "escalate": "yes"
    }
  },
  {
    "input": "The package arrived late and shipping was terrible.",
    "expected": {
      "topic": "shipping",
      "sentiment": "negative",
      "route": "logistics",
      "escalate": "yes"
    }
  },
  {
    "input": "Love the new dashboard, great work and thanks.",
    "expected": {
      "topic": "praise",
      "sentiment": "positive",
      "route": "success",
      "escalate": "no"
    }
  },
  {
    "input": "There is a bug in search, results are broken.",
    "expected": {
      "topic": "bug",
      "sentiment": "neutral",
      "route": "engineering",
      "escalate": "no"
    }
  },
  {
    "input": "Please refund the extra invoice charge.",
    "expected": {
      "topic": "billing",
      "sentiment": "neutral",
      "route": "finance",
      "escalate": "no"
    }
  },
  {
    "input": "Shipping was fast and the box arrived in good shape. Thanks.",
    "expected": {
      "topic": "shipping",
      "sentiment": "positive",
      "route": "logistics",
      "escalate": "no"
    }
  },
  {
    "input": "Great support team, I am happy with the help.",
    "expected": {
      "topic": "praise",
      "sentiment": "positive",
      "route": "success",
      "escalate": "no"
    }
  },
  {
    "input": "The mobile app has a crash on launch. Urgent.",
    "expected": {
      "topic": "bug",
      "sentiment": "neutral",
      "route": "engineering",
      "escalate": "no"
    }
  },
  {
    "input": "Billing portal is fine, just confirming my receipt.",
    "expected": {
      "topic": "billing",
      "sentiment": "neutral",
      "route": "finance",
      "escalate": "no"
    }
  },
  {
    "input": "Where is my shipment? Delivery is delayed and I am angry.",
    "expected": {
      "topic": "shipping",
      "sentiment": "negative",
      "route": "logistics",
      "escalate": "yes"
    }
  },
  {
    "input": "Wonderful onboarding, excellent product, thank you.",
    "expected": {
      "topic": "praise",
      "sentiment": "positive",
      "route": "success",
      "escalate": "no"
    }
  }
];

const CASE_SENSITIVE_FIELDS = new Set<string>([]);

function normalize(value: string, caseSensitive: boolean): string {
  const trimmed = String(value).trim();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return JSON.stringify(parsed.map((item) => {
          const s = String(item).trim();
          return caseSensitive ? s : s.toLowerCase();
        }).sort());
      }
    } catch {
      // Fall through to string comparison.
    }
  }
  return caseSensitive ? trimmed : trimmed.toLowerCase();
}

for (const [index, sample] of samples.entries()) {
  const got = routeFeedback(sample.input);
  for (const [key, value] of Object.entries(sample.expected)) {
    const cs = CASE_SENSITIVE_FIELDS.has(key);
    const actual = normalize(String(Object.prototype.hasOwnProperty.call(got, key) ? got[key] : ""), cs);
    const wanted = normalize(value, cs);
    if (actual !== wanted) {
      throw new Error(`sample ${index + 1} field ${key}: expected ${wanted}, got ${actual}`);
    }
  }
}

console.log(`${samples.length}/${samples.length} samples matched`);
