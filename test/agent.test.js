import { test } from "node:test";
import assert from "node:assert/strict";
import { runAgent } from "../src/agent.js";

test("frozen agent makes no progress cost beyond check", async () => {
  const result = await runAgent({
    goal: "Anything",
    policy: { maxSingle: 10, maxDaily: 40, frozen: true },
    usage: { day: new Date().toISOString().slice(0, 10), spent: 0 },
  });
  assert.equal(result.status, "blocked");
  assert.equal(result.totalCost, 0);
  assert.equal(result.steps.length, 0);
});

test("mock mode completes a simple goal", async () => {
  delete process.env.LEASH_API_KEY;
  const result = await runAgent({
    goal: "Say hello only",
    policy: { maxSingle: 10, maxDaily: 40, frozen: false },
    usage: { day: new Date().toISOString().slice(0, 10), spent: 0 },
  });
  assert.ok(["ok", "max_steps"].includes(result.status));
  assert.ok(result.totalCost >= 0);
});
