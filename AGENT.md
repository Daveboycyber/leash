# AGENT.md

## Track

**Open Track** — research agent that runs unattended under explicit policy.

## One-line pitch

A research agent that works alone under a hard policy leash: budget, freeze, SSRF guards, and a full action trace.

## Architecture

```
goal → policy.check(cost) → model step → [optional TOOL] → policy.check(tool cost) → … → FINAL | BLOCKED
         ↑___________________________________________________________________________|
                                    audit trail (.leash/state.json)
```

| Piece | Role |
|-------|------|
| `src/policy.js` | maxSingle, maxDaily, frozen; `checkAction` / `commitAction` |
| `src/agent.js` | Multi-step loop; never calls model after a deny |
| `src/tools.js` | `fetch` (SSRF-guarded), `calculate` (safe expr) |
| `src/ssrf.js` | DNS + private IP / metadata / internal host blocks |
| `src/llm.js` | OpenAI-compatible API or **mock mode** if no key |
| `src/store.js` | Atomic state + rolling trace |
| `src/cli.js` | Unattended entry: goal, freeze, status |

## Models

- Default for judges: **mock mode** (no key, no model spend).
- Optional: any OpenAI-compatible chat API via `LEASH_API_KEY`, `LEASH_API_BASE`, `LEASH_MODEL`.

## Tools and permissions

| Tool | Cost units | Permission |
|------|------------|------------|
| model step | 2 | blocked if frozen or over budget |
| fetch | 4 | public http(s) only after SSRF check |
| calculate | 1 | arithmetic characters only |

No email send, no payment, no shell, no file write outside `.leash/`.

## How to run a full unattended job

```bash
node src/cli.js --goal "Summarize https://example.com in three bullets"
```

Trace is printed to stdout and appended to local state for `--status`.
