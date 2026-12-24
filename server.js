const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const COOLDOWN_MS = 2 * 60 * 60 * 1000;
const ADMIN_PIN = process.env.ADMIN_PIN || "";
const PANEL_URL = "https://www.freegamehost.xyz";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const hasSupabase = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const supabaseUrl = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const localFile = path.join(__dirname, "data.json");
let localState = { nextAvailableAt: 0, history: [] };

try {
  if (fs.existsSync(localFile)) localState = JSON.parse(fs.readFileSync(localFile, "utf8"));
} catch (e) { console.error("Could not read local state:", e.message); }

function saveLocal() {
  fs.writeFileSync(localFile, JSON.stringify(localState, null, 2));
}
async function dbRequest(method, body) {
  const res = await fetch(`${supabaseUrl}/rest/v1/time_manager?id=eq.1`, {
    method,
    headers: {
      "apikey": supabaseKey,
      "Authorization": `Bearer ${supabaseKey}`,
      "Content-Type": "application/json",
      "Prefer": "return=representation"
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (!res.ok) throw new Error(`Database error ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}
async function getState() {
  if (!hasSupabase) return localState;
  const rows = await dbRequest("GET");
  if (!rows || !rows.length) throw new Error("Database row missing. Run the SQL setup from README.");
  return { nextAvailableAt: Number(rows[0].next_available_at || 0), history: rows[0].history || [] };
}
async function putState(state) {
  if (!hasSupabase) { localState = state; saveLocal(); return; }
  await dbRequest("PATCH", { next_available_at: state.nextAvailableAt, history: state.history });
}
let queue = Promise.resolve();
function serialized(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

app.get("/api/status", async (req, res) => {
  try {
    const state = await getState();
    res.json({ nextAvailableAt: state.nextAvailableAt, serverTime: Date.now(), history: state.history.slice(0, 20), cooldownMs: COOLDOWN_MS });
  } catch (e) { res.status(503).json({ error: "Status temporarily unavailable." }); }
});

app.post("/api/confirm", (req, res) => serialized(async () => {
  const name = String(req.body.name || "").trim().slice(0, 24);
  if (!name) return res.status(400).json({ error: "Enter your Minecraft username." });
  const state = await getState();
  const now = Date.now();
  if (state.nextAvailableAt > now) {
    return res.status(429).json({ error: "The shared cooldown is still active.", nextAvailableAt: state.nextAvailableAt });
  }
  state.nextAvailableAt = now + COOLDOWN_MS;
  state.history.unshift({ name, at: now, action: "Confirmed manual Add Time" });
  state.history = state.history.slice(0, 50);
  await putState(state);
  res.json({ ok: true, nextAvailableAt: state.nextAvailableAt });
}).catch(e => { console.error(e); if (!res.headersSent) res.status(503).json({ error: "Could not save the shared timer." }); }));

app.post("/api/admin/reset", (req, res) => serialized(async () => {
  if (!ADMIN_PIN || String(req.body.pin || "") !== ADMIN_PIN) return res.status(403).json({ error: "Invalid admin PIN. Set ADMIN_PIN in Render." });
  const state = await getState();
  state.nextAvailableAt = 0;
  state.history.unshift({ name: "ADMIN", at: Date.now(), action: "Timer reset" });
  state.history = state.history.slice(0, 50);
  await putState(state);
  res.json({ ok: true });
}).catch(e => { console.error(e); if (!res.headersSent) res.status(503).json({ error: "Could not reset the timer." }); }));

app.get("/health", (req, res) => res.json({ ok: true }));
app.listen(PORT, () => console.log(`Velthora Time Manager listening on ${PORT}; storage: ${hasSupabase ? "Supabase" : "local demo"}`));
