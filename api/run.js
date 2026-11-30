import { runAgent } from "../src/agent.js";
import { loadState, saveState, appendTrace } from "../src/store.js";
import { cookieFrozen } from "./session.js";

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  let goal = "Summarize https://example.com in three bullets.";
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (body.goal) goal = String(body.goal).slice(0, 2000);
  } catch { /* default */ }

  let state = loadState();
  if (cookieFrozen(req)) state.policy.frozen = true;

  const result = await runAgent({ goal, policy: state.policy, usage: state.usage });
  if (!cookieFrozen(req)) {
    state.usage = result.usage || state.usage;
    state = appendTrace(state, {
      event: "run",
      status: result.status,
      goal,
      totalCost: result.totalCost,
      blockedReason: result.blockedReason,
    });
    saveState(state);
  }
  res.status(200).json(result);
}
