// https://mcbums.net/api/...: signing in from the game, and the change requests behind https://mcbums.net/magic. See README.md.
// Everything people write lives in the D1 database bound as MAGIC, never in this repository.
import { GAME_KEY } from "./_key.js";
import { answer, awake } from "./_claude.js";

const MINUTE = 60_000, DAY = 86_400_000;
const TICKET = 10 * MINUTE, STAY = { admin: 7 * DAY, helper: 30 * DAY };
const STATES = ["asked", "making", "testing", "live", "later"];
const WRITES_A_DAY = 200, WRONG_CODES = 30, BIGGEST = 200_000, LONG = 1500, ANSWERS_A_DAY = 60;

const TABLES = [
  "CREATE TABLE IF NOT EXISTS people (who TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS tickets (hash TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, who TEXT NOT NULL, until INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, who TEXT NOT NULL, until INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, asker TEXT NOT NULL, why TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'asked', surprise INTEGER NOT NULL DEFAULT 0, by_name TEXT NOT NULL, at INTEGER NOT NULL, changed INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, request INTEGER NOT NULL, kind TEXT NOT NULL, by_name TEXT NOT NULL, words TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS tests (id INTEGER PRIMARY KEY AUTOINCREMENT, request INTEGER NOT NULL, words TEXT NOT NULL, tried INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS facts (name TEXT PRIMARY KEY, value INTEGER NOT NULL)",
];
let ready = false;

class No extends Error { constructor(status, why) { super(why); this.status = status; } }
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const words = (v, most, what) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim() : "";
  if (!s) throw new No(400, `${what} is empty.`);
  if (s.length > most) throw new No(400, `${what} is too long.`);
  return s;
};
const number = v => { if (!Number.isSafeInteger(v) || v < 1) throw new No(400, "Which one?"); return v; };

export async function onRequest({ request, env, params }) {
  try {
    const db = env.MAGIC;
    if (!db) throw new No(503, "Not open yet.");
    if (!ready) { await db.batch(TABLES.map(t => db.prepare(t))); ready = true; }
    const what = (params.path || []).join("/"), now = Date.now();
    if (what === "game") return json(await game(request, env, db, now));
    if (request.method === "GET" && what === "board") return json({ ...await board(db, await me(request, db, now)), claude: awake(env) });
    if (request.method !== "POST" || !Object.hasOwn(DO, what)) throw new No(404, "Nothing here.");
    // only our own page may send things: a browser always says where a POST comes from
    if (request.headers.get("origin") !== new URL(request.url).origin) throw new No(403, "Not from here.");
    const body = await read(request);
    if (what === "hello" || what === "in") return await DO[what](db, body, now, null, env);
    const you = await me(request, db, now);
    if (what !== "out") await enough(db, you, now);
    return (await DO[what](db, body, now, you, env)) || json({ ...await board(db, you), claude: awake(env) });
  } catch (e) {
    if (e instanceof No) return json({ no: e.message }, e.status);
    console.error("magic", e);
    return json({ no: "Something broke. Please try again in a minute." }, 500);
  }
}

async function read(request) {
  const text = await request.text();
  if (text.length > 10_000) throw new No(413, "That's too much.");
  let o; try { o = JSON.parse(text); } catch { throw new No(400, "What?"); }
  if (!o || typeof o !== "object" || Array.isArray(o)) throw new No(400, "What?");
  return o;
}

// ---- who is it ----

/** The person behind the cookie. Name and role always come from the game's newest list, so taking somebody off works at once. */
async function me(request, db, now) {
  const key = /(?:^|; )__Host-bums=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get("cookie") || "")?.[1];
  const you = key && await db.prepare("SELECT p.who, p.name, p.role FROM sessions s JOIN people p ON p.who = s.who WHERE s.hash = ? AND s.until > ?").bind(await sha(key), now).first();
  if (!you) throw new No(401, "Type /magic in the game to come in.");
  return you;
}
const admin = you => { if (you.role !== "admin") throw new No(403, "Only admins can do that."); };

/** Counts something per window; true while there's room. */
async function room(db, name, most) {
  const row = await db.prepare("INSERT INTO facts (name, value) VALUES (?, 1) ON CONFLICT (name) DO UPDATE SET value = value + 1 RETURNING value").bind(name).first();
  return row.value <= most;
}
async function enough(db, you, now) {
  if (!await room(db, `day:${Math.floor(now / DAY)}:${you.who}`, WRITES_A_DAY)) throw new No(429, "That's a lot for one day! Come back tomorrow.");
}

/** A ticket by its long secret (the button) or its short code (phones, another computer). Wrong codes are counted for everybody together. */
async function ticket(db, body, now) {
  let t = null, slot = `codes:${Math.floor(now / TICKET)}`;
  const find = (col, v) => db.prepare(`SELECT t.hash, t.who, p.name, p.role FROM tickets t JOIN people p ON p.who = t.who WHERE t.${col} = ? AND t.used = 0 AND t.until > ?`).bind(v, now).first();
  if (typeof body.ticket === "string") t = await find("hash", await sha(body.ticket));
  else if (typeof body.code === "string") {
    const wrong = await db.prepare("SELECT value FROM facts WHERE name = ?").bind(slot).first();
    if (wrong && wrong.value >= WRONG_CODES) throw new No(429, "Too many wrong codes. Use the button in the game, or wait 10 minutes.");
    t = await find("code", await sha(body.code.toUpperCase().replace(/[^A-Z0-9]/g, "")));
    if (!t) await room(db, slot, WRONG_CODES);
  }
  if (!t) throw new No(410, "This one is used up or too old. Type /magic in the game for a new one.");
  return t;
}

const DO = {
  // who is this ticket for? Looking doesn't use it up, so a link preview can't either.
  async hello(db, body, now) { return json({ name: (await ticket(db, body, now)).name }); },

  async in(db, body, now, nobody, env) {
    const t = await ticket(db, body, now);
    const took = await db.prepare("UPDATE tickets SET used = 1 WHERE hash = ? AND used = 0 RETURNING who").bind(t.hash).first();
    if (!took) throw new No(410, "This one is used up or too old. Type /magic in the game for a new one.");
    const key = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join(""), stay = STAY[t.role] || DAY;
    await db.prepare("INSERT INTO sessions (hash, who, until) VALUES (?, ?, ?)").bind(await sha(key), t.who, now + stay).run();
    return json({ ...await board(db, t), claude: awake(env) }, 200, { "set-cookie": `__Host-bums=${key}; Path=/; Max-Age=${stay / 1000}; HttpOnly; Secure; SameSite=Lax` });
  },

  // everywhere, not only in this browser
  async out(db, body, now, you) {
    await db.prepare("DELETE FROM sessions WHERE who = ?").bind(you.who).run();
    return json({ out: true }, 200, { "set-cookie": "__Host-bums=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax" });
  },

  async add(db, b, now, you) { await add(db, words(b.title, 80, "The name"), words(b.asker, 40, "Who asked"), words(b.why, LONG, "The why"), you.name, now); },

  async note(db, b, now, you) {
    const r = await one(db, b.id, you);
    await db.batch([note(db, r.id, "note", you.name, words(b.words, LONG, "The note"), now), touch(db, r.id, now)]);
  },

  /** Claude's quick answer to the newest words. The page asks for it after somebody wrote; asking twice gives one answer. */
  async answer(db, b, now, you, env) {
    const r = await one(db, b.id, you);
    if (!awake(env)) return;
    const all = (await db.prepare("SELECT id, kind, by_name, words FROM notes WHERE request = ? ORDER BY id").bind(r.id).all()).results, last = all.filter(n => n.kind !== "move").at(-1);
    if (last?.kind === "claude") return;
    const once = `answer:${r.id}:${last?.id || 0}`;
    if (!await db.prepare("INSERT INTO facts (name, value) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING value").bind(once, now).first()) return;
    let said = null;
    if (await room(db, `answers:${Math.floor(now / DAY)}`, ANSWERS_A_DAY)) try { said = await answer(env, await db.prepare("SELECT title, asker, why, state FROM requests WHERE id = ?").bind(r.id).first(), all); } catch (e) { console.error("claude", e); }
    if (!said) { await db.prepare("DELETE FROM facts WHERE name = ?").bind(once).run(); throw new No(503, "It's saved! Claude has no quick answer right now."); }
    await db.batch([db.prepare("INSERT INTO notes (request, kind, by_name, words, at) SELECT id, 'claude', 'Claude', ?, ? FROM requests WHERE id = ?").bind(said, Date.now(), r.id), touch(db, r.id, now)]);
  },

  /** Off the board, with its notes and tests. The game keeps a daily copy of everything for two weeks. */
  async gone(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.batch([db.prepare("DELETE FROM notes WHERE request = ?").bind(r.id), db.prepare("DELETE FROM tests WHERE request = ?").bind(r.id), db.prepare("DELETE FROM requests WHERE id = ?").bind(r.id)]);
  },

  async edit(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.prepare("UPDATE requests SET title = ?, asker = ?, why = ?, changed = ? WHERE id = ?").bind(words(b.title, 80, "The name"), words(b.asker, 40, "Who asked"), words(b.why, LONG, "The why"), now, r.id).run();
  },

  async move(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    if (!STATES.includes(b.to)) throw new No(400, "Where to?");
    if (b.to !== r.state) await db.batch([db.prepare("UPDATE requests SET state = ?, changed = ? WHERE id = ?").bind(b.to, now, r.id), note(db, r.id, "move", you.name, b.to, now)]);
  },

  async surprise(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.prepare("UPDATE requests SET surprise = ?, changed = ? WHERE id = ?").bind(b.on ? 1 : 0, now, r.id).run();
  },

  async test(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.batch([db.prepare("INSERT INTO tests (request, words) VALUES (?, ?)").bind(r.id, words(b.words, 200, "What to try")), touch(db, r.id, now)]);
  },

  async tried(db, b, now, you) {
    admin(you);
    await db.prepare("UPDATE tests SET tried = ? WHERE id = ?").bind(b.on ? 1 : 0, number(b.test)).run();
  },
};

const note = (db, id, kind, name, text, now) => db.prepare("INSERT INTO notes (request, kind, by_name, words, at) VALUES (?, ?, ?, ?, ?)").bind(id, kind, name, text, now);
const touch = (db, id, now) => db.prepare("UPDATE requests SET changed = ? WHERE id = ?").bind(now, id);
const add = (db, title, asker, why, by, now) => db.prepare("INSERT INTO requests (title, asker, why, by_name, at, changed) VALUES (?, ?, ?, ?, ?, ?) RETURNING id").bind(title, asker, why, by, now, now).first();
/** A helper gets the same answer for a surprise as for one that doesn't exist. */
async function one(db, id, you) {
  const r = await db.prepare("SELECT id, state, surprise FROM requests WHERE id = ?").bind(number(id)).first();
  if (!r || (r.surprise && you.role !== "admin")) throw new No(404, "That one isn't here any more.");
  return r;
}

/** What this person may see, and nothing else: surprises never leave the server for a helper. */
async function board(db, you) {
  const see = you.role === "admin" ? "1 = 1" : "r.surprise = 0";
  const [r, n, t] = await db.batch([
    db.prepare(`SELECT r.id, r.title, r.asker, r.why, r.state, r.surprise, r.by_name AS "by", r.at, r.changed FROM requests r WHERE ${see} ORDER BY r.changed DESC, r.id DESC LIMIT 1000`),
    db.prepare(`SELECT n.request, n.kind, n.by_name AS "by", n.words, n.at FROM notes n JOIN requests r ON r.id = n.request WHERE ${see} ORDER BY n.id`),
    db.prepare(`SELECT t.id, t.request, t.words, t.tried FROM tests t JOIN requests r ON r.id = t.request WHERE ${see} ORDER BY t.id`),
  ]);
  const all = r.results.map(x => ({ ...x, notes: [], tests: [] })), by = new Map(all.map(x => [x.id, x]));
  for (const { request, ...x } of n.results) by.get(request)?.notes.push(x);
  for (const { request, ...x } of t.results) by.get(request)?.tests.push(x);
  return { you: { name: you.name, role: you.role }, requests: all };
}

// ---- the game server ----

/** Signed by the game, at most 2 minutes old, and meant for this address. Sending one twice does nothing new. */
async function game(request, env, db, now) {
  if (request.method !== "POST") throw new No(404, "Nothing here.");
  const key = env.GAME_KEY || GAME_KEY, sig = request.headers.get("x-bums-signature");
  if (!key) throw new No(503, "No key yet.");
  const raw = await request.arrayBuffer();
  if (raw.byteLength > BIGGEST) throw new No(413, "That's too much.");
  let good = false;
  try { good = await crypto.subtle.verify("Ed25519", await crypto.subtle.importKey("spki", bytes(key), "Ed25519", false, ["verify"]), bytes(sig || ""), raw); } catch { /* not a signature */ }
  if (!good) throw new No(403, "Not the game.");
  const m = JSON.parse(new TextDecoder().decode(raw));
  if (m.to !== "mcbums.net/magic" || !(Math.abs(now - m.at) < 2 * MINUTE)) throw new No(403, "Too old, or the clock is wrong.");
  if (!Object.hasOwn(GAME, m.kind)) throw new No(400, "What?");
  return await GAME[m.kind](db, m, now);
}

const person = p => {
  if (!/^[0-9a-f-]{36}$/.test(p?.who) || !/^[\w. ]{1,40}$/.test(p.name) || !["admin", "helper"].includes(p.role)) throw new No(400, "Who?");
  return p;
};
const GAME = {
  // everybody who may come in. Whoever isn't on it any more is signed out.
  async list(db, m) {
    const all = m.people.map(person);
    const newer = await db.prepare("INSERT INTO facts (name, value) VALUES ('list', ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value WHERE excluded.value > value RETURNING value").bind(m.at).first();
    if (!newer) return { ok: true, old: true };
    await db.batch([
      db.prepare("DELETE FROM people"),
      ...all.map(p => db.prepare("INSERT INTO people (who, name, role) VALUES (?, ?, ?)").bind(p.who, p.name, p.role)),
      db.prepare("DELETE FROM sessions WHERE who NOT IN (SELECT who FROM people)"),
      db.prepare("DELETE FROM tickets WHERE who NOT IN (SELECT who FROM people)"),
      db.prepare("DELETE FROM sessions WHERE until < ?").bind(m.at),
      db.prepare("DELETE FROM tickets WHERE until < ?").bind(m.at - DAY),
      db.prepare("DELETE FROM facts WHERE (name LIKE 'day:%' AND name < ?) OR (name LIKE 'codes:%' AND name < ?) OR (name LIKE 'answers:%' AND name < ?)").bind(`day:${Math.floor(m.at / DAY)}`, `codes:${Math.floor(m.at / TICKET)}`, `answers:${Math.floor(m.at / DAY)}`),
    ]);
    return { ok: true, people: all.length };
  },
  // only for somebody who is on the list. An older ticket of theirs stops working.
  async ticket(db, m, now) {
    if (![m.hash, m.code].every(h => /^[0-9a-f]{64}$/.test(h))) throw new No(400, "What?");
    if (!await db.prepare("SELECT 1 FROM people WHERE who = ?").bind(m.who).first()) throw new No(409, "Not on the list.");
    const [, put] = await db.batch([
      db.prepare("UPDATE tickets SET used = 1 WHERE who = ? AND hash <> ?").bind(m.who, m.hash),
      db.prepare("INSERT INTO tickets (hash, code, who, until) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(m.hash, m.code, m.who, m.at + TICKET),
    ]);
    if (!put.meta.changes) throw new No(409, "Already have that one.");
    return { ok: true };
  },
  async out(db, m) { await db.prepare("DELETE FROM sessions WHERE who = ?").bind(m.who).run(); return { ok: true }; },
  // from the server's console: a Claude writes a request down, or reads what is waiting
  async add(db, m, now) {
    const once = await db.prepare("INSERT INTO facts (name, value) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING value").bind(`add:${words(m.id, 60, "The id")}`, m.at).first();
    if (!once) return { ok: true, old: true };
    return { ok: true, id: (await add(db, words(m.title, 80, "The name"), words(m.asker, 40, "Who asked"), words(m.why, LONG, "The why"), words(m.by, 40, "By"), now)).id };
  },
  async note(db, m, now) {
    const r = await one(db, m.request, { role: "admin" });
    await db.batch([note(db, r.id, "note", words(m.by, 40, "By"), words(m.words, LONG, "The note"), now), touch(db, r.id, now)]);
    return { ok: true };
  },
  async board(db) { return { ok: true, requests: (await board(db, { role: "admin" })).requests }; },
};
