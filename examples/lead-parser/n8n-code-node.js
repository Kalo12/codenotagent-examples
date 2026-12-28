// Sales Lead Email Parser: n8n Code node (JavaScript, Run Once for All Items)
// Happy path uses zero tokens. Wire an IF node right after this node:
//   needs_fallback === true  -> route to small fallback branch (Name, company, email, or intent did not match a deterministic pattern.)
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

  const match0 = new RegExp("^name:\\s*(.+)$", "im").exec(text);
  let extracted0 = match0?.[1]?.trim() ?? "";
  
  if (extracted0) {
    state["name"] = extracted0;
  } else {
    state["name"] = "";
    fallbackReasons.push("Could not extract name.");
  }

  const match1 = new RegExp("^company:\\s*(.+)$", "im").exec(text);
  let extracted1 = match1?.[1]?.trim() ?? "";
  
  if (extracted1) {
    state["company"] = extracted1;
  } else {
    state["company"] = "";
    fallbackReasons.push("Could not extract company.");
  }

  const match2 = new RegExp("([A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,})", "i").exec(text);
  let extracted2 = match2?.[1]?.trim() ?? "";
  
  if (extracted2) {
    state["email"] = extracted2;
  } else {
    state["email"] = "";
    fallbackReasons.push("Could not extract email.");
  }

  const labels3 = {
    "demo": [
      "demo",
      "walkthrough",
      "live demo"
    ],
    "pricing": [
      "pricing",
      "price",
      "seats",
      "enterprise plan"
    ],
    "support": [
      "support",
      "locked out",
      "ticket",
      "resetting"
    ],
    "partnership": [
      "partnership",
      "reseller",
      "partner"
    ]
  };
  const ranked3 = Object.entries(labels3)
    .map(([label, keywords]) => ({
      label,
      score: keywords.reduce((sum, keyword) => sum + (matchesTerm(tokenSet, joined, keyword) ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score);
  const best3 = ranked3[0];
  const second3 = ranked3[1]?.score ?? 0;
  if (!best3 || best3.score < 1) {
    state["intent"] = "needs_review";
    fallbackReasons.push("no_keyword_match");
  } else if (best3.score > 0 && best3.score === second3) {
    state["intent"] = best3.label;
    fallbackReasons.push("ambiguous_tie");
  } else {
    state["intent"] = best3.label;
  }

  const result = {
    ["name"]: Object.prototype.hasOwnProperty.call(state, "name") ? state["name"] : "",
    ["company"]: Object.prototype.hasOwnProperty.call(state, "company") ? state["company"] : "",
    ["email"]: Object.prototype.hasOwnProperty.call(state, "email") ? state["email"] : "",
    ["intent"]: Object.prototype.hasOwnProperty.call(state, "intent") ? state["intent"] : ""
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
