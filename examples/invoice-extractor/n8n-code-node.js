// Invoice Field Extractor: n8n Code node (JavaScript, Run Once for All Items)
// Happy path uses zero tokens. Wire an IF node right after this node:
//   needs_fallback === true  -> route to small fallback branch (A required invoice field did not match the deterministic pattern.)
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

  const match0 = new RegExp("^vendor:\\s*(.+)$", "im").exec(text);
  let extracted0 = match0?.[1]?.trim() ?? "";
  
  if (extracted0) {
    state["vendor"] = extracted0;
  } else {
    state["vendor"] = "";
    fallbackReasons.push("Could not extract vendor.");
  }

  const match1 = new RegExp("invoice:\\s*(\\S+)", "i").exec(text);
  let extracted1 = match1?.[1]?.trim() ?? "";
  
  if (extracted1) {
    state["invoice_number"] = extracted1;
  } else {
    state["invoice_number"] = "";
    fallbackReasons.push("Could not extract invoice_number.");
  }

  const match2 = new RegExp("(\\d{4}-\\d{2}-\\d{2})", "i").exec(text);
  let extracted2 = match2?.[1]?.trim() ?? "";
  
  if (extracted2) {
    state["date"] = extracted2;
  } else {
    state["date"] = "";
    fallbackReasons.push("Could not extract date.");
  }

  const match3 = new RegExp("tax:\\s*\\$?([0-9,]+\\.\\d{2})", "i").exec(text);
  let extracted3 = match3?.[1]?.trim() ?? "";
  
  if (extracted3) {
    state["tax"] = extracted3;
  } else {
    state["tax"] = "";
    fallbackReasons.push("Could not extract tax.");
  }

  const match4 = new RegExp("total:\\s*\\$?([0-9,]+\\.\\d{2})", "i").exec(text);
  let extracted4 = match4?.[1]?.trim() ?? "";
  
  if (extracted4) {
    state["total"] = extracted4;
  } else {
    state["total"] = "";
    fallbackReasons.push("Could not extract total.");
  }

  const result = {
    ["vendor"]: Object.prototype.hasOwnProperty.call(state, "vendor") ? state["vendor"] : "",
    ["invoice_number"]: Object.prototype.hasOwnProperty.call(state, "invoice_number") ? state["invoice_number"] : "",
    ["date"]: Object.prototype.hasOwnProperty.call(state, "date") ? state["date"] : "",
    ["tax"]: Object.prototype.hasOwnProperty.call(state, "tax") ? state["tax"] : "",
    ["total"]: Object.prototype.hasOwnProperty.call(state, "total") ? state["total"] : ""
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
