import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAction, commitAction, defaultPolicy } from "../src/policy.js";

test("allows under limits", () => {
  const p = defaultPolicy();
  const r = checkAction(p, { day: "2099-01-01", spent: 0 }, 5);
  assert.equal(r.allowed, true);
});

test("blocks when frozen", () => {
  const p = { ...defaultPolicy(), frozen: true };
  const r = checkAction(p, { day: "2099-01-01", spent: 0 }, 1);
  assert.equal(r.allowed, false);
  assert.match(r.reason, /frozen/i);
});

test("blocks over single limit", () => {
  const p = { ...defaultPolicy(), maxSingle: 3 };
  const r = checkAction(p, { day: "2099-01-01", spent: 0 }, 4);
  assert.equal(r.allowed, false);
});

test("blocks over daily budget", () => {
  const p = { ...defaultPolicy(), maxDaily: 10 };
  const r = checkAction(p, { day: new Date().toISOString().slice(0, 10), spent: 8 }, 5);
  assert.equal(r.allowed, false);
});

test("commitAction is immutable", () => {
  const u = { day: "2099-01-01", spent: 2 };
  const next = commitAction(u, 3);
  assert.equal(u.spent, 2);
  assert.equal(next.spent, 5);
});
