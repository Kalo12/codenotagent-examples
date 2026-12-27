import { tagTicket } from "./support-ticket-tagger.ts";

const samples = [
  {
    "input": "Urgent: I was charged twice on my subscription invoice this month.",
    "expected": {
      "category": "billing",
      "priority": "high",
      "queue": "billing"
    }
  },
  {
    "input": "Please refund the duplicate payment listed on invoice 4412.",
    "expected": {
      "category": "billing",
      "priority": "normal",
      "queue": "billing"
    }
  },
  {
    "input": "The export button crashes with a 500 error on Safari. Urgent.",
    "expected": {
      "category": "bug",
      "priority": "high",
      "queue": "engineering"
    }
  },
  {
    "input": "Please add a dark mode theme toggle to settings.",
    "expected": {
      "category": "feature",
      "priority": "normal",
      "queue": "product"
    }
  },
  {
    "input": "I am locked out after too many password attempts. Urgent, I need access today.",
    "expected": {
      "category": "account",
      "priority": "high",
      "queue": "success"
    }
  },
  {
    "input": "Can you change the email on my account profile?",
    "expected": {
      "category": "account",
      "priority": "normal",
      "queue": "success"
    }
  },
  {
    "input": "The dashboard is broken and shows a blank screen. Urgent.",
    "expected": {
      "category": "bug",
      "priority": "high",
      "queue": "engineering"
    }
  },
  {
    "input": "I would like a CSV export feature for weekly reports.",
    "expected": {
      "category": "feature",
      "priority": "normal",
      "queue": "product"
    }
  },
  {
    "input": "My payment failed and the receipt never arrived.",
    "expected": {
      "category": "billing",
      "priority": "normal",
      "queue": "billing"
    }
  },
  {
    "input": "The login form rejects my 2fa code every morning.",
    "expected": {
      "category": "account",
      "priority": "normal",
      "queue": "success"
    }
  },
  {
    "input": "The app throws an exception when I save a draft. Urgent.",
    "expected": {
      "category": "bug",
      "priority": "high",
      "queue": "engineering"
    }
  },
  {
    "input": "Please add SSO support as a new feature this quarter.",
    "expected": {
      "category": "feature",
      "priority": "normal",
      "queue": "product"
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
  const got = tagTicket(sample.input);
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
