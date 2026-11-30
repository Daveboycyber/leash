import { loadState } from "../src/store.js";
import { mockMode } from "../src/llm.js";
import { cookieFrozen } from "./session.js";

export default function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  const state = loadState();
  const frozen = cookieFrozen(req) || state.policy.frozen;
  res.status(200).json({
    policy: { ...state.policy, frozen },
    usage: state.usage,
    mock: mockMode(),
    recent: state.trace.slice(-5),
  });
}
