#!/usr/bin/env node
/** Minimal HTTP UI for Leash — same policy path as the CLI. */
import http from "node:http";
import { runAgent } from "./agent.js";
import { loadState, saveState, appendTrace } from "./store.js";
import { mockMode } from "./llm.js";

const PORT = Number(process.env.PORT || 8080);

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Leash — AgentWare</title>
<style>
:root { --bg:#0c0f0d; --card:#141a16; --ink:#e8e4d4; --muted:#8a9488; --accent:#a3b56a; --danger:#c4785a; --line:#2a332c; }
*{box-sizing:border-box} body{margin:0;font:15px/1.45 system-ui,sans-serif;background:var(--bg);color:var(--ink);}
main{max-width:720px;margin:0 auto;padding:2rem 1.25rem;}
h1{font-size:1.4rem;margin:0 0 .25rem} .sub{color:var(--muted);margin-bottom:1.5rem}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:1rem 1.1rem;margin-bottom:1rem}
label{display:block;font-size:.8rem;color:var(--muted);margin-bottom:.35rem}
textarea,input{width:100%;background:#0a0d0b;border:1px solid var(--line);color:var(--ink);border-radius:8px;padding:.65rem .75rem;font:inherit}
textarea{min-height:88px;resize:vertical}
.row{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.75rem}
button{border:0;border-radius:8px;padding:.55rem 1rem;font-weight:600;cursor:pointer}
.primary{background:var(--accent);color:#111} .ghost{background:transparent;color:var(--ink);border:1px solid var(--line)}
.danger{background:var(--danger);color:#111}
pre{white-space:pre-wrap;word-break:break-word;font:12px/1.4 ui-monospace,monospace;margin:0}
.ok{color:var(--accent)} .bad{color:var(--danger)}
.meter{height:6px;background:var(--line);border-radius:99px;overflow:hidden;margin-top:.5rem}
.meter>i{display:block;height:100%;background:var(--accent)}
</style>
</head>
<body>
<main>
  <h1>Leash</h1>
  <p class="sub">Research agent under a hard policy leash · AgentWare Open Track</p>
  <div class="card" id="statusCard">Loading status…</div>
  <div class="card">
    <label for="goal">Goal</label>
    <textarea id="goal">Summarize https://example.com in three short bullets.</textarea>
    <div class="row">
      <button class="primary" type="button" id="runBtn">Run unattended</button>
      <button class="danger" type="button" id="freezeBtn">Freeze (kill switch)</button>
      <button class="ghost" type="button" id="unfreezeBtn">Unfreeze</button>
    </div>
  </div>
  <div class="card"><pre id="out">Ready.</pre></div>
</main>
<script>
const out = document.getElementById('out');
const statusCard = document.getElementById('statusCard');
async function refreshStatus(){
  const s = await fetch('/api/status').then(r=>r.json());
  const pct = Math.min(100, Math.round(100*(s.usage?.spent||0)/(s.policy?.maxDaily||1)));
  statusCard.innerHTML = '<div><b>Policy</b> · frozen: <span class="'+(s.policy.frozen?'bad':'ok')+'">'+
    s.policy.frozen+'</span> · spent '+(s.usage?.spent||0)+' / '+s.policy.maxDaily+
    ' · mock: '+s.mock+'</div><div class="meter"><i style="width:'+pct+'%"></i></div>';
}
async function post(path, body){
  const r = await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):'{}'});
  return r.json();
}
document.getElementById('runBtn').onclick = async () => {
  out.textContent = 'Running…';
  const data = await post('/api/run',{goal: document.getElementById('goal').value});
  out.textContent = JSON.stringify(data,null,2);
  refreshStatus();
};
document.getElementById('freezeBtn').onclick = async () => { await post('/api/freeze'); refreshStatus(); out.textContent='Frozen.'; };
document.getElementById('unfreezeBtn').onclick = async () => { await post('/api/unfreeze'); refreshStatus(); out.textContent='Unfrozen.'; };
refreshStatus();
</script>
</body>
</html>`;

function json(res, code, obj) {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(obj));
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/" || req.url?.startsWith("/?"))) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(HTML);
      return;
    }
    if (req.method === "GET" && req.url === "/healthz") {
      json(res, 200, { ok: true });
      return;
    }
    if (req.method === "GET" && req.url === "/api/status") {
      const state = loadState();
      json(res, 200, { policy: state.policy, usage: state.usage, mock: mockMode(), recent: state.trace.slice(-5) });
      return;
    }
    if (req.method === "POST" && req.url === "/api/freeze") {
      let state = loadState();
      state.policy.frozen = true;
      state = appendTrace(state, { event: "freeze" });
      saveState(state);
      json(res, 200, { ok: true, frozen: true });
      return;
    }
    if (req.method === "POST" && req.url === "/api/unfreeze") {
      let state = loadState();
      state.policy.frozen = false;
      state = appendTrace(state, { event: "unfreeze" });
      saveState(state);
      json(res, 200, { ok: true, frozen: false });
      return;
    }
    if (req.method === "POST" && req.url === "/api/run") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let goal = "Summarize https://example.com in three bullets.";
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        if (body.goal) goal = String(body.goal).slice(0, 2000);
      } catch { /* default goal */ }
      let state = loadState();
      const result = await runAgent({ goal, policy: state.policy, usage: state.usage });
      state.usage = result.usage || state.usage;
      state = appendTrace(state, {
        event: "run",
        status: result.status,
        goal,
        totalCost: result.totalCost,
        blockedReason: result.blockedReason,
      });
      saveState(state);
      json(res, 200, result);
      return;
    }
    json(res, 404, { error: "not found" });
  } catch (err) {
    json(res, 500, { error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.error(`[leash] http://0.0.0.0:${PORT} mock=${mockMode()}`);
});
