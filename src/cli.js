#!/usr/bin/env node
import { runAgent } from "./agent.js";
import { loadState, saveState, appendTrace } from "./store.js";
import { mockMode } from "./llm.js";

function parseArgs(argv) {
  const out = { goal: "", freeze: false, unfreeze: false, status: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--freeze") out.freeze = true;
    else if (a === "--unfreeze") out.unfreeze = true;
    else if (a === "--status") out.status = true;
    else if (a === "--goal") out.goal = argv[++i] || "";
    else if (!a.startsWith("--") && !out.goal) out.goal = a;
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv);
  let state = loadState();

  if (args.freeze) {
    state.policy.frozen = true;
    state = appendTrace(state, { event: "freeze" });
    saveState(state);
    console.log(JSON.stringify({ ok: true, frozen: true }, null, 2));
    return;
  }
  if (args.unfreeze) {
    state.policy.frozen = false;
    state = appendTrace(state, { event: "unfreeze" });
    saveState(state);
    console.log(JSON.stringify({ ok: true, frozen: false }, null, 2));
    return;
  }
  if (args.status) {
    console.log(JSON.stringify({ policy: state.policy, usage: state.usage, mock: mockMode(), recentTrace: state.trace.slice(-5) }, null, 2));
    return;
  }

  const goal = args.goal || "Summarize https://example.com in three short bullets.";
  console.error(`[leash] mock=${mockMode()} frozen=${state.policy.frozen} goal=${JSON.stringify(goal)}`);

  const result = await runAgent({
    goal,
    policy: state.policy,
    usage: state.usage,
  });

  state.usage = result.usage || state.usage;
  state = appendTrace(state, {
    event: "run",
    status: result.status,
    goal,
    totalCost: result.totalCost,
    blockedReason: result.blockedReason,
    steps: result.steps?.length,
  });
  saveState(state);

  // Human-readable + machine-readable
  console.log("--- TRACE ---");
  for (const s of result.steps || []) {
    if (s.type === "model") console.log(`[model +${s.cost}] ${s.content.slice(0, 200)}`);
    else console.log(`[tool:${s.tool} +${s.cost}] ${s.input} -> ${String(s.output).slice(0, 160)}`);
  }
  if (result.status === "blocked") {
    console.log(`--- BLOCKED ---\n${result.blockedReason}`);
  } else {
    console.log(`--- FINAL ---\n${result.final}`);
  }
  console.log("--- SUMMARY ---");
  console.log(JSON.stringify({
    status: result.status,
    totalCost: result.totalCost,
    blockedReason: result.blockedReason,
    usage: state.usage,
    mock: mockMode(),
  }, null, 2));

  process.exitCode = result.status === "blocked" ? 2 : 0;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
