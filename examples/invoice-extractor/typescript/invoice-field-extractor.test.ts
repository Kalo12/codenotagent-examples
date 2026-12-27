import { extractInvoice } from "./invoice-field-extractor.ts";

const samples = [
  {
    "input": "Vendor: Northwind Traders\nInvoice: INV-1042\nDate: 2026-03-12\nTax: $12.40\nTotal: $186.40",
    "expected": {
      "vendor": "Northwind Traders",
      "invoice_number": "INV-1042",
      "date": "2026-03-12",
      "tax": "12.40",
      "total": "186.40"
    }
  },
  {
    "input": "Vendor: Contoso Ltd\nInvoice: INV-2201\nDate: 2026-01-08\nTax: $4.00\nTotal: $54.00",
    "expected": {
      "vendor": "Contoso Ltd",
      "invoice_number": "INV-2201",
      "date": "2026-01-08",
      "tax": "4.00",
      "total": "54.00"
    }
  },
  {
    "input": "Vendor: Helios Paper\nInvoice: INV-3308\nDate: 2026-02-19\nTax: $9.15\nTotal: $109.15",
    "expected": {
      "vendor": "Helios Paper",
      "invoice_number": "INV-3308",
      "date": "2026-02-19",
      "tax": "9.15",
      "total": "109.15"
    }
  },
  {
    "input": "Vendor: Bluebird Labs\nInvoice: INV-4410\nDate: 2026-04-02\nTax: $21.00\nTotal: $321.00",
    "expected": {
      "vendor": "Bluebird Labs",
      "invoice_number": "INV-4410",
      "date": "2026-04-02",
      "tax": "21.00",
      "total": "321.00"
    }
  },
  {
    "input": "Vendor: Oak & Iron\nInvoice: INV-5522\nDate: 2026-04-18\nTax: $6.60\nTotal: $86.60",
    "expected": {
      "vendor": "Oak & Iron",
      "invoice_number": "INV-5522",
      "date": "2026-04-18",
      "tax": "6.60",
      "total": "86.60"
    }
  },
  {
    "input": "Vendor: Pioneer Freight\nInvoice: INV-6104\nDate: 2026-05-01\nTax: $18.75\nTotal: $268.75",
    "expected": {
      "vendor": "Pioneer Freight",
      "invoice_number": "INV-6104",
      "date": "2026-05-01",
      "tax": "18.75",
      "total": "268.75"
    }
  },
  {
    "input": "Vendor: Lumen Health\nInvoice: INV-7009\nDate: 2026-05-21\nTax: $3.25\nTotal: $43.25",
    "expected": {
      "vendor": "Lumen Health",
      "invoice_number": "INV-7009",
      "date": "2026-05-21",
      "tax": "3.25",
      "total": "43.25"
    }
  },
  {
    "input": "Vendor: Cedar Market\nInvoice: INV-8120\nDate: 2026-06-03\nTax: $11.10\nTotal: $151.10",
    "expected": {
      "vendor": "Cedar Market",
      "invoice_number": "INV-8120",
      "date": "2026-06-03",
      "tax": "11.10",
      "total": "151.10"
    }
  },
  {
    "input": "Vendor: Atlas Tools\nInvoice: INV-9001\nDate: 2026-06-14\nTax: $7.80\nTotal: $97.80",
    "expected": {
      "vendor": "Atlas Tools",
      "invoice_number": "INV-9001",
      "date": "2026-06-14",
      "tax": "7.80",
      "total": "97.80"
    }
  },
  {
    "input": "Vendor: Redwood Bank\nInvoice: INV-1018\nDate: 2026-07-07\nTax: $15.00\nTotal: $215.00",
    "expected": {
      "vendor": "Redwood Bank",
      "invoice_number": "INV-1018",
      "date": "2026-07-07",
      "tax": "15.00",
      "total": "215.00"
    }
  },
  {
    "input": "Vendor: Sable Studio\nInvoice: INV-1188\nDate: 2026-07-29\nTax: $2.50\nTotal: $32.50",
    "expected": {
      "vendor": "Sable Studio",
      "invoice_number": "INV-1188",
      "date": "2026-07-29",
      "tax": "2.50",
      "total": "32.50"
    }
  },
  {
    "input": "Vendor: Kite Analytics\nInvoice: INV-1302\nDate: 2026-08-11\nTax: $27.40\nTotal: $427.40",
    "expected": {
      "vendor": "Kite Analytics",
      "invoice_number": "INV-1302",
      "date": "2026-08-11",
      "tax": "27.40",
      "total": "427.40"
    }
  }
];

const CASE_SENSITIVE_FIELDS = new Set<string>(["vendor","invoice_number","date","tax","total"]);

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
  const got = extractInvoice(sample.input);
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
