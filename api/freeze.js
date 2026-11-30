import { loadState, saveState, appendTrace } from "../src/store.js";

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  let state = loadState();
  state.policy.frozen = true;
  state = appendTrace(state, { event: "freeze" });
  saveState(state);
  res.status(200).json({ ok: true, frozen: true });
}
