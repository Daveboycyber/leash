/** Policy: budget + kill switch. Blocked agents must not call tools or the model. */

export function defaultPolicy() {
  return {
    maxSingle: Number(process.env.LEASH_MAX_SINGLE ?? 10),
    maxDaily: Number(process.env.LEASH_MAX_DAILY ?? 40),
    frozen: false,
  };
}

export function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

export function normalizeUsage(usage) {
  const day = todayKey();
  if (!usage || usage.day !== day) return { day, spent: 0 };
  return usage;
}

/** @returns {{ allowed: boolean, reason?: string }} */
export function checkAction(policy, usage, cost) {
  if (policy.frozen) return { allowed: false, reason: "kill switch: agent is frozen" };
  if (cost > policy.maxSingle) return { allowed: false, reason: `exceeds single-action limit (${cost} > ${policy.maxSingle})` };
  const u = normalizeUsage(usage);
  if (u.spent + cost > policy.maxDaily) {
    return { allowed: false, reason: `exceeds daily budget (${u.spent + cost} > ${policy.maxDaily})` };
  }
  return { allowed: true };
}

export function commitAction(usage, cost) {
  const u = normalizeUsage(usage);
  return { day: u.day, spent: u.spent + cost };
}
