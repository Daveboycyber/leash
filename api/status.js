import { loadState } from "../src/store.js";
import { mockMode } from "../src/llm.js";

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  const state = loadState();
  res.status(200).json({
    policy: state.policy,
    usage: state.usage,
    mock: mockMode(),
    recent: state.trace.slice(-5),
    note: "On Vercel, state is per-instance (/tmp) and may reset between invocations.",
  });
}
