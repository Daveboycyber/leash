import { setFrozenCookie } from "./session.js";

export default function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  setFrozenCookie(res, false);
  res.status(200).json({ ok: true, frozen: false });
}
