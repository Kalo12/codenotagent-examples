// Customer Feedback Router: n8n Code node (JavaScript, Run Once for All Items)
// Happy path uses zero tokens. Wire an IF node right after this node:
//   needs_fallback === true  -> route to small fallback branch (Topic keywords missed, or the sentiment lexicon found no signal.)
//   needs_fallback === false -> skip LLM and continue downstream

const CJK_ONLY_RE = /^[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+$/;
const CJK_CHAR_RE = /[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const TOKEN_RUN_RE =
  /[\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+|(?:(?![\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af])[\p{L}\p{N}])+|[\u20ac\u00a3$\u00a5\u20b9\u20bd\u20a9]|\p{Extended_Pictographic}/gu;

function tokenize(text) {
  const normalized = text.normalize("NFC").replace(/[︎️]/g, "").toLowerCase();
  const runs = normalized.match(TOKEN_RUN_RE) ?? [];
  const tokens = [];
  for (const run of runs) {
    if (CJK_CHAR_RE.test(run)) {
      if (run.length === 1) {
        tokens.push(run);
      } else {
        for (let i = 0; i <= run.length - 2; i += 1) {
          tokens.push(run.slice(i, i + 2));
        }
        for (let i = 0; i <= run.length - 3; i += 1) {
          tokens.push(run.slice(i, i + 3));
        }
      }
    } else {
      tokens.push(run);
    }
  }
  return tokens;
}

const STEM_SUFFIXES = ["ements", "mente", "ment", "ions", "ion", "ingly", "ing", "edly", "ed", "ies", "es", "ers", "er", "ung", "lich", "s"];
const MORPH_EXCLUDE = new Set(["please"]);

function lightStem(token) {
  let t = token.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (t.length < 5 || !/^[a-z]+$/.test(t)) return t;
  for (const suf of STEM_SUFFIXES) {
    if (t.endsWith(suf) && t.length - suf.length >= 4) {
      t = t.slice(0, -suf.length);
      break;
    }
  }
  if (t.length >= 5 && t[t.length - 1] === t[t.length - 2] && !"aeiou".includes(t[t.length - 1])) {
    t = t.slice(0, -1);
  }
  if (t.endsWith("e") && t.length - 1 >= 4) t = t.slice(0, -1);
  if (t.endsWith("y") && t.length - 1 >= 4) t = t.slice(0, -1);
  return t;
}

function morphMatch(tokenSet, term) {
  if (MORPH_EXCLUDE.has(term)) return false;
  const stem = lightStem(term);
  if (stem.length < 4) return false;
  for (const tok of tokenSet) {
    if (tok !== term && !MORPH_EXCLUDE.has(tok) && lightStem(tok) === stem) return true;
  }
  return false;
}

function matchesTerm(tokenSet, joined, term) {
  const norm = term.normalize("NFC").toLowerCase().trim();
  if (!norm) return false;
  if (tokenSet.has(norm)) return true;
  if (CJK_ONLY_RE.test(norm)) {
    if (norm.length <= 3) return false;
    const ngrams = tokenize(norm);
    return ngrams.length > 0 && ngrams.every((ng) => tokenSet.has(ng));
  }
  const parts = tokenize(norm);
  if (parts.length === 0) return false;
  if (parts.length === 1) return tokenSet.has(parts[0]) || morphMatch(tokenSet, parts[0]);
  return joined.includes(` ${parts.join(" ")} `);
}

function extractInputText(json) {
  if (typeof json === "string") return json;
  if (!json || typeof json !== "object") return "";
  const candidate = json.input ?? json.text ?? json.body ?? json.message;
  if (typeof candidate === "string") return candidate;
  if (candidate !== undefined && candidate !== null) return JSON.stringify(candidate);
  return JSON.stringify(json);
}

function runDeterministicRules(text) {
  const state = Object.create(null);
  const fallbackReasons = [];
  const tokens = tokenize(text);
  const tokenSet = new Set(tokens);
  const joined = ` ${tokens.join(" ")} `;

  const labels0 = {
    "bug": [
      "bug",
      "crash",
      "crashes",
      "broken",
      "search"
    ],
    "billing": [
      "billing",
      "charged",
      "invoice",
      "refund",
      "receipt"
    ],
    "shipping": [
      "shipping",
      "package",
      "shipment",
      "delivery",
      "arrived"
    ],
    "praise": [
      "love",
      "great",
      "thanks",
      "thank you",
      "wonderful",
      "excellent",
      "happy"
    ]
  };
  const ranked0 = Object.entries(labels0)
    .map(([label, keywords]) => ({
      label,
      score: keywords.reduce((sum, keyword) => sum + (matchesTerm(tokenSet, joined, keyword) ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score);
  const best0 = ranked0[0];
  const second0 = ranked0[1]?.score ?? 0;
  if (!best0 || best0.score < 1) {
    state["topic"] = "needs_review";
    fallbackReasons.push("no_keyword_match");
  } else if (best0.score > 0 && best0.score === second0) {
    state["topic"] = best0.label;
    fallbackReasons.push("ambiguous_tie");
  } else {
    state["topic"] = best0.label;
  }

  const positive1 = ["love","great","thanks","thank","happy","wonderful","excellent","fast","good"].reduce((sum, word) => sum + (matchesTerm(tokenSet, joined, word) ? 1 : 0), 0);
  const negative1 = ["angry","frustrated","terrible","late","delayed"].reduce((sum, word) => sum + (matchesTerm(tokenSet, joined, word) ? 1 : 0), 0);
  if (positive1 === 0 && negative1 === 0) {
    state["sentiment"] = "neutral";
    fallbackReasons.push("Sentiment lexicon found no signal.");
  } else if (negative1 > positive1) {
    state["sentiment"] = "negative";
  } else if (positive1 > negative1) {
    state["sentiment"] = "positive";
  } else {
    state["sentiment"] = "neutral";
  }

  const mapping2 = {
    "bug": "engineering",
    "billing": "finance",
    "shipping": "logistics",
    "praise": "success",
    "needs_review": "success"
  };
  const from2 = Object.prototype.hasOwnProperty.call(state, "topic") ? state["topic"] : "";
  state["route"] = Object.prototype.hasOwnProperty.call(mapping2, from2) ? mapping2[from2] : "success";

  const urgent3 = ["angry","frustrated","terrible","urgent","lawsuit"].some((token) => matchesTerm(tokenSet, joined, token));
  const sentimentOk3 = state.sentiment === "negative";
  state["escalate"] = urgent3 && sentimentOk3 ? "yes" : "no";

  const result = {
    ["topic"]: Object.prototype.hasOwnProperty.call(state, "topic") ? state["topic"] : "",
    ["sentiment"]: Object.prototype.hasOwnProperty.call(state, "sentiment") ? state["sentiment"] : "",
    ["route"]: Object.prototype.hasOwnProperty.call(state, "route") ? state["route"] : "",
    ["escalate"]: Object.prototype.hasOwnProperty.call(state, "escalate") ? state["escalate"] : ""
  };
  const outputKeys = Object.keys(result);
  const matchedFields = outputKeys.filter((key) => String(result[key] ?? "").trim() !== "");
  const needsFallback = fallbackReasons.length > 0;
  const totalFields = Math.max(1, outputKeys.length);
  const confidence = needsFallback
    ? Math.max(0, Number(((totalFields - Math.min(totalFields, fallbackReasons.length)) / totalFields).toFixed(2)))
    : 1;
  const matchedRule = needsFallback
    ? "fallback:" + (fallbackReasons[0] || "needs_review")
    : (matchedFields.join(",") || "deterministic_rules");

  return {
    result,
    needs_fallback: needsFallback,
    confidence,
    matched_rule: matchedRule,
  };
}

const items = $input.all();
return items.map((item) => {
  const json = item && typeof item === "object" && item.json !== undefined ? item.json : item;
  const text = extractInputText(json);
  const outcome = runDeterministicRules(text);
  return {
    json: {
      ...(json && typeof json === "object" && !Array.isArray(json) ? json : {}),
      result: outcome.result,
      needs_fallback: outcome.needs_fallback,
      confidence: outcome.confidence,
      matched_rule: outcome.matched_rule,
    },
  };
});
