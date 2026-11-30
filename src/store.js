import fs from "node:fs";
import path from "node:path";
import { defaultPolicy } from "./policy.js";

function statePath() {
  if (process.env.LEASH_STATE_PATH) return process.env.LEASH_STATE_PATH;
  // Vercel / serverless: only /tmp is writable
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join("/tmp", "leash-state.json");
  }
  return path.join(process.cwd(), ".leash", "state.json");
}

export function loadState() {
  const p = statePath();
  try {
    const raw = fs.readFileSync(p, "utf8");
    const data = JSON.parse(raw);
    return {
      policy: { ...defaultPolicy(), ...data.policy },
      usage: data.usage || { day: "", spent: 0 },
      trace: Array.isArray(data.trace) ? data.trace : [],
    };
  } catch {
    return { policy: defaultPolicy(), usage: { day: "", spent: 0 }, trace: [] };
  }
}

export function saveState(state) {
  const p = statePath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = p + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, p);
}

export function appendTrace(state, entry) {
  const row = { at: new Date().toISOString(), ...entry };
  const trace = [...(state.trace || []), row].slice(-200);
  return { ...state, trace };
}
