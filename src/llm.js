/** OpenAI-compatible chat. If LEASH_API_KEY is missing, mock mode is used (no model network). */

export function mockMode() {
  return !process.env.LEASH_API_KEY;
}

export async function chat(messages) {
  if (mockMode()) {
    const last = messages[messages.length - 1]?.content || "";
    const joined = messages.map((m) => m.content || "").join("\n");
    const hadToolResult = /Tool result \(/i.test(joined);

    // After a tool returns, finish.
    if (hadToolResult) {
      return "FINAL: (mock) Done. Used tool output under policy; key points noted.";
    }

    // Prefer fetch when a URL is present in the conversation.
    const urlMatch = joined.match(/https?:\/\/[^\s)\]"']+/i);
    if (urlMatch) {
      return `TOOL: fetch ${urlMatch[0]}`;
    }

    if (/\d+\s*[+\-*/]/.test(last)) {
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
