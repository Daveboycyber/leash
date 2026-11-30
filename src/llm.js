/** OpenAI-compatible chat. If LEASH_API_KEY is missing, mock mode is used (no network). */

export function mockMode() {
  return !process.env.LEASH_API_KEY;
}

export async function chat(messages) {
  if (mockMode()) {
    const last = messages[messages.length - 1]?.content || "";
    if (/FINAL:/i.test(last) || messages.some((m) => /tool result/i.test(m.content || ""))) {
      return "FINAL: (mock) Task complete. Key points extracted from tool output under policy.";
    }
    if (/https?:\/\//i.test(last) || /fetch/i.test(last)) {
      const m = last.match(/https?:\/\/[^\s)]+/);
      return `TOOL: fetch ${m ? m[0] : "https://example.com"}`;
    }
    if (/\d+\s*[+\-*/]/i.test(last)) {
      return "TOOL: calculate 15*0.2";
    }
    return "FINAL: (mock) No external tools required. Ready under policy.";
  }

  const base = (process.env.LEASH_API_BASE || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.LEASH_MODEL || "gpt-4o-mini";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.LEASH_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`LLM error ${res.status}: ${body.slice(0, 400)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}
