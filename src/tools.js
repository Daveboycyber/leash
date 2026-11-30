import { assertPublicUrl } from "./ssrf.js";

const FETCH_COST = 4;
const CALC_COST = 1;

export const TOOL_COSTS = { fetch: FETCH_COST, calculate: CALC_COST };

export async function fetchPage(url) {
  const safe = await assertPublicUrl(url);
  const res = await fetch(safe, {
    redirect: "manual",
    signal: AbortSignal.timeout(12_000),
    headers: { "User-Agent": "leash-agent/0.1 (AgentWare; research)" },
  });
  // Re-check redirects
  if (res.status >= 300 && res.status < 400) {
    const loc = res.headers.get("location");
    if (!loc) throw new Error("redirect without location");
    const next = new URL(loc, safe).toString();
    return fetchPage(next);
  }
  if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
  let text = await res.text();
  text = text
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.slice(0, 12_000);
}

/** Safe arithmetic only: digits, operators, parentheses, decimals. */
export function calculate(expr) {
  const cleaned = String(expr).trim();
  if (cleaned.length > 120) throw new Error("expression too long");
  if (!/^[0-9+\-*/().\s]+$/.test(cleaned)) throw new Error("unsupported characters");
  // eslint-disable-next-line no-new-func
  const fn = new Function(`"use strict"; return (${cleaned});`);
  const value = fn();
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("non-finite result");
  return String(value);
}
