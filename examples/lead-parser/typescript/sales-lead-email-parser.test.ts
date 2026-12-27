import { parseLead } from "./sales-lead-email-parser.ts";

const samples = [
  {
    "input": "Name: Maya Chen\nCompany: Northwind\nEmail: maya@northwind.example\nWe would like a product demo next week.",
    "expected": {
      "name": "Maya Chen",
      "company": "Northwind",
      "email": "maya@northwind.example",
      "intent": "demo"
    }
  },
  {
    "input": "Name: Luis Ortega\nCompany: Contoso\nEmail: luis@contoso.example\nPlease send pricing for 40 seats.",
    "expected": {
      "name": "Luis Ortega",
      "company": "Contoso",
      "email": "luis@contoso.example",
      "intent": "pricing"
    }
  },
  {
    "input": "Name: Priya Shah\nCompany: Helios\nEmail: priya@helios.example\nOur admin is locked out and needs support.",
    "expected": {
      "name": "Priya Shah",
      "company": "Helios",
      "email": "priya@helios.example",
      "intent": "support"
    }
  },
  {
    "input": "Name: Owen Blake\nCompany: Bluebird\nEmail: owen@bluebird.example\nWe want to discuss a partnership.",
    "expected": {
      "name": "Owen Blake",
      "company": "Bluebird",
      "email": "owen@bluebird.example",
      "intent": "partnership"
    }
  },
  {
    "input": "Name: Nina Kovacs\nCompany: Oak Iron\nEmail: nina@oakiron.example\nCan we book a demo for Friday?",
    "expected": {
      "name": "Nina Kovacs",
      "company": "Oak Iron",
      "email": "nina@oakiron.example",
      "intent": "demo"
    }
  },
  {
    "input": "Name: Hiro Tanaka\nCompany: Pioneer\nEmail: hiro@pioneer.example\nWhat is the annual pricing?",
    "expected": {
      "name": "Hiro Tanaka",
      "company": "Pioneer",
      "email": "hiro@pioneer.example",
      "intent": "pricing"
    }
  },
  {
    "input": "Name: Amira Sol\nCompany: Lumen\nEmail: amira@lumen.example\nPlease open a support ticket for billing access.",
    "expected": {
      "name": "Amira Sol",
      "company": "Lumen",
      "email": "amira@lumen.example",
      "intent": "support"
    }
  },
  {
    "input": "Name: Chris Adeyemi\nCompany: Cedar\nEmail: chris@cedar.example\nInterested in a reseller partnership.",
    "expected": {
      "name": "Chris Adeyemi",
      "company": "Cedar",
      "email": "chris@cedar.example",
      "intent": "partnership"
    }
  },
  {
    "input": "Name: Elena Rossi\nCompany: Atlas\nEmail: elena@atlas.example\nWe want a live demo with our ops team.",
    "expected": {
      "name": "Elena Rossi",
      "company": "Atlas",
      "email": "elena@atlas.example",
      "intent": "demo"
    }
  },
  {
    "input": "Name: Samir Patel\nCompany: Redwood\nEmail: samir@redwood.example\nSend pricing for the enterprise plan.",
    "expected": {
      "name": "Samir Patel",
      "company": "Redwood",
      "email": "samir@redwood.example",
      "intent": "pricing"
    }
  },
  {
    "input": "Name: Jonah Berg\nCompany: Sable\nEmail: jonah@sable.example\nNeed support resetting SSO.",
    "expected": {
      "name": "Jonah Berg",
      "company": "Sable",
      "email": "jonah@sable.example",
      "intent": "support"
    }
  },
  {
    "input": "Name: Leah Kim\nCompany: Kite\nEmail: leah@kite.example\nExploring a technology partnership this quarter.",
    "expected": {
      "name": "Leah Kim",
      "company": "Kite",
      "email": "leah@kite.example",
      "intent": "partnership"
    }
  }
];

const CASE_SENSITIVE_FIELDS = new Set<string>(["name","company","email"]);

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
  const got = parseLead(sample.input);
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
