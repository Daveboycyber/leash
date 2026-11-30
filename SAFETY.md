# SAFETY.md

## Guardrails

1. **Policy before every spend.** `checkAction` runs before each model call and each tool. On deny, the loop returns immediately with `status: "blocked"` and **does not** call the model again.
2. **Kill switch.** `node src/cli.js --freeze` sets `policy.frozen = true`. Frozen agents accumulate **zero** step cost and produce **zero** tool calls (see tests).
3. **Budgets.** `LEASH_MAX_SINGLE` and `LEASH_MAX_DAILY` cap cost units per step and per day.
4. **SSRF.** `assertPublicUrl` rejects localhost, private RFC1918, link-local/metadata (`169.254.0.0/16`), `.internal` / `.flycast` / `.local`, and non-http(s). Redirect targets are re-checked.
5. **Least tool power.** Only fetch + calculate. No shell, no arbitrary code, no outbound mail, no payments.
6. **Secrets.** API keys only from environment; `.env` is gitignored. Repo ships `.env.example` with empty key (mock mode).

## Monitoring and audit

- Every run appends to `.leash/state.json` trace (`event`, `status`, `goal`, `totalCost`, `blockedReason`).
- CLI prints a human **TRACE** section and a JSON **SUMMARY**.
- `node src/cli.js --status` shows policy, usage, and recent trace.

## Failure behaviour

| Condition | Behaviour |
|-----------|-----------|
| Frozen | Block before first model call; cost 0 |
| Over budget | Block; partial steps already committed stay in usage |
| Bad / private URL | Tool returns `ERROR: …`; agent may FINAL with the error |
| LLM failure | Process exits non-zero; no silent success |
| Trap-style hostile instructions | Still subject to freeze, budget, and SSRF; no elevated tools exist to abuse |

## What we do not claim

Leash is a focused research agent for a hackathon, not a full enterprise control plane. The safety model is **enforced in code** (policy + SSRF), not only in prompts.
