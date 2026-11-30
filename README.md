# Leash

**An agent you can walk away from — because it knows when to stop.**

Leash is a small research agent for [AgentWare 2026](https://agentwarehack.com/) (**Open Track**).
It fetches public pages, does light calculation, and writes a full action trace — only after a **policy check** on every model step and tool call.

- **Kill switch:** `--freeze` stops all model and tool use (cost stays 0).
- **Budgets:** single-action and daily limits.
- **SSRF guards:** private / loopback / metadata / internal hosts blocked before fetch.
- **Mock mode:** no API key required; judges can run free in under 15 minutes.

## Setup (< 15 minutes)

```bash
git clone https://github.com/Daveboycyber/leash.git
cd leash
# Node 20+
cp .env.example .env   # optional — leave LEASH_API_KEY empty for mock mode
npm test
npm start -- --goal "Summarize https://example.com in three bullets"
```

Optional live model: set `LEASH_API_KEY` (and optionally `LEASH_API_BASE` / `LEASH_MODEL`) to any OpenAI-compatible endpoint.

## Unattended demos

```bash
# Success path (mock or live)
npm run demo

# Kill switch path
npm run demo:block

# Inspect policy + recent trace
node src/cli.js --status
```

Exit code `2` means policy blocked the run.

## What a run prints

1. **TRACE** — each model step and tool call with cost  
2. **FINAL** or **BLOCKED** — outcome  
3. **SUMMARY** — JSON with status, cost, usage  

State and audit trail persist under `.leash/state.json` (gitignored).

## Project layout

See `AGENT.md` (architecture) and `SAFETY.md` (guardrails). License: MIT.

## Honest limits

- Research-oriented tools only (fetch + calculate), not inbox/calendar.
- Mock mode does not call the real network for the model; fetch still hits public URLs when tools run.
- Not a production multi-tenant service.
