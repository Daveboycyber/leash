# Leash

**An agent you can walk away from — because it knows when to stop.**

Leash is a small research agent for [AgentWare 2026](https://agentwarehack.com/) (**Open Track**).
It fetches public pages, does light calculation, and writes a full action trace — only after a **policy check** on every model step and tool call.

- **Kill switch:** `--freeze` / web **Freeze** stops all model and tool use (cost stays 0).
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

## Deploy on Vercel (live demo URL)

1. Open [vercel.com/new](https://vercel.com/new) and import **`Daveboycyber/leash`**.
2. Framework preset: **Other**. Root directory: `.`
3. Deploy (no env vars required for mock mode).
4. Optional: add `LEASH_API_KEY` in Vercel project settings for a live model.

CLI alternative:

```bash
npm i -g vercel
vercel --yes
```

**Note:** On Vercel, policy state lives in `/tmp` and can reset between serverless invocations. The kill switch still works for the duration of an instance; the CLI remains the source of truth for a durable local demo.

## Unattended demos (CLI)

```bash
npm run demo
npm run demo:block
node src/cli.js --status
```

Exit code `2` means policy blocked the run.

## Project layout

See `AGENT.md` and `SAFETY.md`. License: MIT.

## Honest limits

- Research-oriented tools only (fetch + calculate).
- Mock mode does not call a paid model; fetch still hits public URLs when tools run.
- Not a production multi-tenant service.
