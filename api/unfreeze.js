import { loadState, saveState, appendTrace } from "../src/store.js";

export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  let state = loadState();
  state.policy.frozen = false;
  state = appendTrace(state, { event: "unfreeze" });
  saveState(state);
  res.status(200).json({ ok: true, frozen: false });
}
