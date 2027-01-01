// https://mcbums.net/api/...: signing in from the game, and the planning board behind https://mcbums.net/magic. See README.md.
// Everything people write lives in the D1 database bound as MAGIC, never in this repository.
import { GAME_KEY } from "./_key.js";
import { SEEDS } from "./_seeds.js";

const MINUTE = 60_000, DAY = 86_400_000;
const TICKET = 10 * MINUTE, STAY = { admin: 7 * DAY, helper: 30 * DAY };
const STAGES = ["idea", "talk", "making", "testing", "live", "later"], VOTES = ["keep", "polish", "retire"];
/** How long an idea stays open for everybody's word before anybody starts on it, by its size: quick win, swarm, big. */
const TALK = { q: DAY, s: 3 * DAY, b: 3 * DAY };
const WRITES_A_DAY = 400, WRONG_CODES = 30, BIGGEST = 200_000, LONG = 1500;

const TABLES = [
  "CREATE TABLE IF NOT EXISTS people (who TEXT PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS tickets (hash TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, who TEXT NOT NULL, until INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, who TEXT NOT NULL, until INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS facts (name TEXT PRIMARY KEY, value INTEGER NOT NULL)",
  // kind: idea (for the whole server), wish (magic for one person: no waiting), game or done (finished long ago). until: when its time to talk is over. hold: who said "wait". bees: the small jobs of a swarm, as JSON
  "CREATE TABLE IF NOT EXISTS ideas (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL DEFAULT 'idea', title TEXT NOT NULL, words TEXT NOT NULL, size TEXT NOT NULL DEFAULT 'q', bees TEXT NOT NULL DEFAULT '[]', stage TEXT NOT NULL DEFAULT 'idea', until INTEGER NOT NULL DEFAULT 0, hold TEXT NOT NULL DEFAULT '', surprise INTEGER NOT NULL DEFAULT 0, by_name TEXT NOT NULL, at INTEGER NOT NULL, changed INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, idea INTEGER NOT NULL, kind TEXT NOT NULL, who TEXT NOT NULL, by_name TEXT NOT NULL, words TEXT NOT NULL, at INTEGER NOT NULL)",
  // what's finished (kind 'done'): which shelf it stands on, how to try it, and its numbers on GitHub
  "CREATE TABLE IF NOT EXISTS done (idea INTEGER PRIMARY KEY, area TEXT NOT NULL, how TEXT NOT NULL, refs TEXT NOT NULL)",
  // the days somebody opened the board, Mountain time. That's all we count of a visit
  "CREATE TABLE IF NOT EXISTS visits (who TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (who, day))",
  // what Claude would do next, shown first on the page, and why
  "CREATE TABLE IF NOT EXISTS picks (idea INTEGER PRIMARY KEY, why TEXT NOT NULL, at INTEGER NOT NULL)",
  // one per person and idea: a star, or for a game keep, polish or retire (the page calls it "Under review")
  "CREATE TABLE IF NOT EXISTS marks (idea INTEGER NOT NULL, who TEXT NOT NULL, mark TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (idea, who))",
];
let ready = false;

class No extends Error { constructor(status, why) { super(why); this.status = status; } }
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
// the shelves of the finished wall, as in SHELF in magic.js
const SHELVES = ["game", "toy", "pet", "kind", "town", "palace", "isle", "look", "coin", "gear", "train", "time", "guide", "smooth", "web", "r5"];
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
    if (what === "seed") return json(await seed(request, env, db, now));
    if (request.method === "GET" && what === "board") { const you = await me(request, db, now); await visit(db, you, now); return json(await board(db, you, now)); }
    if (request.method === "GET" && what === "done") return json(await done(db, await me(request, db, now)));
    if (request.method !== "POST" || !Object.hasOwn(DO, what)) throw new No(404, "Nothing here.");
    // only our own page may send things: a browser always says where a POST comes from
    if (request.headers.get("origin") !== new URL(request.url).origin) throw new No(403, "Not from here.");
    const body = await read(request);
    if (what === "hello" || what === "in") return await DO[what](db, body, now);
    const you = await me(request, db, now);
    if (what !== "out") await enough(db, you, now);
    return (await DO[what](db, body, now, you)) || json(await board(db, you, now));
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

const day = t => new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Denver" });
const visit = (db, you, now) => db.prepare("INSERT INTO visits (who, day) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(you.who, day(now)).run();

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

  async in(db, body, now) {
    const t = await ticket(db, body, now);
    const took = await db.prepare("UPDATE tickets SET used = 1 WHERE hash = ? AND used = 0 RETURNING who").bind(t.hash).first();
    if (!took) throw new No(410, "This one is used up or too old. Type /magic in the game for a new one.");
    const key = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join(""), stay = STAY[t.role] || DAY;
    await db.prepare("INSERT INTO sessions (hash, who, until) VALUES (?, ?, ?)").bind(await sha(key), t.who, now + stay).run();
    await db.prepare("INSERT INTO facts (name, value) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(`came:${t.who}`, now).run();
    await visit(db, t, now);
    return json(await board(db, t, now), 200, { "set-cookie": `__Host-bums=${key}; Path=/; Max-Age=${stay / 1000}; HttpOnly; Secure; SameSite=Lax` });
  },

  // everywhere, not only in this browser
  async out(db, body, now, you) {
    await db.prepare("DELETE FROM sessions WHERE who = ?").bind(you.who).run();
    return json({ out: true }, 200, { "set-cookie": "__Host-bums=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax" });
  },

  async add(db, b, now, you) {
    if (b.kind === "game") admin(you);
    await add(db, { kind: ["game", "wish"].includes(b.kind) ? b.kind : "idea", title: words(b.title, 80, "The name"), words: words(b.words, LONG, "The idea"), size: size(b.size), by: you.name }, now);
  },

  async edit(db, b, now, you) {
    const r = await one(db, b.id, you);
    if (you.role !== "admin" && r.by_name !== you.name) throw new No(403, "Only admins and whoever wrote it can do that.");
    await db.prepare("UPDATE ideas SET title = ?, words = ?, size = ?, changed = ? WHERE id = ?").bind(words(b.title, 80, "The name"), words(b.words, LONG, "The idea"), size(b.size), now, r.id).run();
  },

  /** Off the board, with its comments and stars. The game keeps a daily copy of everything for two weeks. */
  async gone(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.batch(["comments WHERE idea", "marks WHERE idea", "done WHERE idea", "picks WHERE idea", "ideas WHERE id"].map(t => db.prepare(`DELETE FROM ${t} = ?`).bind(r.id)));
  },

  async note(db, b, now, you) { const r = await one(db, b.id, you); await comment(db, r.id, "note", you, words(b.words, LONG, "The comment"), now).run(); },
  /** Taking back your own words. */
  async unsay(db, b, now, you) { await db.prepare("DELETE FROM comments WHERE id = ? AND who = ? AND kind = 'note'").bind(number(b.note), you.who).run(); },

  /** A star on an idea, or your word on a game. null takes it back. */
  async mark(db, b, now, you) {
    const r = await one(db, b.id, you);
    if (b.mark === null) { await db.prepare("DELETE FROM marks WHERE idea = ? AND who = ?").bind(r.id, you.who).run(); return; }
    if (!(r.kind === "game" ? VOTES : ["star"]).includes(b.mark)) throw new No(400, "What?");
    await db.prepare("INSERT INTO marks (idea, who, mark, at) VALUES (?, ?, ?, ?) ON CONFLICT (idea, who) DO UPDATE SET mark = excluded.mark, at = excluded.at").bind(r.id, you.who, b.mark, now).run();
  },

  /** "Yes, please" to one of Claude's picks, or to an idea in Bob's corner: a star, and its time to talk begins, so the others still get their word. */
  async yes(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    if (r.kind !== "idea" || !await db.prepare("SELECT 1 FROM ideas i WHERE id = ? AND (EXISTS (SELECT 1 FROM picks WHERE idea = i.id) OR words LIKE '%📍 bobs%' OR words LIKE '%📍 big%')").bind(r.id).first()) throw new No(400, "That's not one of the picks.");
    await DO.mark(db, { id: r.id, mark: "star" }, now, you);
    if (r.stage === "idea") await db.batch(move(db, r, "talk", you, now));
  },

  /** Along the roadmap. Starting before everybody had their time needs a second, clear yes (anyway), and the board says who gave it. */
  async move(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    if (["game", "done"].includes(r.kind) || !STAGES.includes(b.to) || r.kind === "wish" && b.to === "talk") throw new No(400, "Where to?");
    if (b.to === r.stage) return;
    // only the console knows what is really in the game
    if (["testing", "live"].includes(b.to)) throw new No(403, "Claude moves it there, once it's really in the game.");
    const early = r.kind === "idea" && b.to === "making" && ["idea", "talk"].includes(r.stage) && !free(r, await everybody(db), await starred(db, r.id), now);
    if (early && b.anyway !== true) throw new No(409, "The others still have time to talk about this one.");
    await db.batch(move(db, r, b.to, you, now, early));
  },

  /** "Wait, let's talk": it stays put until somebody says go on. */
  async hold(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    if (!["talk", "making"].includes(r.stage) || !!r.hold === !!b.on) return;
    await db.batch([db.prepare("UPDATE ideas SET hold = ?, changed = ? WHERE id = ?").bind(b.on ? you.name : "", now, r.id), comment(db, r.id, "move", you, b.on ? "wait" : "go on", now)]);
  },

  /** Magic for one that turns out to be good for everybody, or the other way round. It starts as an idea again, so everybody gets their time. */
  async kind(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    if (["game", "done"].includes(r.kind) || !["idea", "wish"].includes(b.to)) throw new No(400, "What?");
    if (b.to !== r.kind) await db.batch([db.prepare("UPDATE ideas SET kind = ?, stage = 'idea', until = 0, hold = '', changed = ? WHERE id = ?").bind(b.to, now, r.id), comment(db, r.id, "move", you, b.to === "wish" ? "for one" : "for everybody", now)]);
  },

  async surprise(db, b, now, you) {
    admin(you); const r = await one(db, b.id, you);
    await db.prepare("UPDATE ideas SET surprise = ?, changed = ? WHERE id = ?").bind(b.on ? 1 : 0, now, r.id).run();
  },
};

const size = v => { if (!Object.hasOwn(TALK, v)) throw new No(400, "How big is it?"); return v; };
const comment = (db, id, kind, you, text, now) => db.prepare("INSERT INTO comments (idea, kind, who, by_name, words, at) VALUES (?, ?, ?, ?, ?, ?)").bind(id, kind, you.who, you.name, text, now);
const add = (db, i, now) => db.prepare("INSERT INTO ideas (kind, title, words, size, by_name, at, changed) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id").bind(i.kind, i.title, i.words, i.size, i.by, now, now).first();
const move = (db, r, to, you, now, early) => [
  db.prepare("UPDATE ideas SET stage = ?, until = ?, hold = '', changed = ? WHERE id = ?").bind(to, to === "talk" ? now + TALK[r.size] : 0, now, r.id),
  comment(db, r.id, "move", you, early ? `${to} early` : to, now)];

/** "shelf: game | /doodle | 960 964": where a finished thing stands, how to try it, its pull requests. The last two may be left out. */
const shelf = line => {
  const [area, how = "", refs = "", more] = line.slice(7).split("|").map(x => x.trim());
  if (!SHELVES.includes(area) || how.length > 200 || !/^([SW]?\d{1,5}( [SW]?\d{1,5})*)?$/.test(refs) || more !== undefined) throw new No(400, "Which shelf?");
  return { area, how: how && words(how, 200, "How"), refs };
};
const put = (db, id, d) => db.prepare("INSERT INTO done (idea, area, how, refs) VALUES (?, ?, ?, ?) ON CONFLICT (idea) DO UPDATE SET area = excluded.area, how = excluded.how, refs = excluded.refs").bind(id, d.area, d.how, d.refs);

/** Everybody had their say: the time is up, or every admin starred it. Nobody said wait. */
const free = (r, admins, stars, now) => r.stage === "talk" && !r.hold && (r.until <= now || admins.length > 0 && admins.every(a => stars.includes(a.who)));
const everybody = async db => (await db.prepare("SELECT who, name FROM people WHERE role = 'admin' ORDER BY name").all()).results;
const starred = async (db, id) => (await db.prepare("SELECT who FROM marks WHERE idea = ? AND mark = 'star'").bind(id).all()).results.map(m => m.who);

/** A helper gets the same answer for a surprise as for one that doesn't exist. */
async function one(db, id, you) {
  const r = await db.prepare("SELECT id, kind, size, stage, until, hold, surprise, by_name FROM ideas WHERE id = ?").bind(number(id)).first();
  if (!r || (r.surprise && you.role !== "admin")) throw new No(404, "That one isn't here any more.");
  return r;
}

/** Everything finished. It's long and hardly ever changes, so the page asks for it once; stars and comments on it come with the board. */
async function done(db, you) {
  return { done: (await db.prepare(`SELECT i.id, i.kind, i.title, i.words, i.size, i.stage, i.surprise, i.by_name AS "by", i.at, i.changed, d.area, d.how, d.refs FROM ideas i JOIN done d ON d.idea = i.id WHERE ${you.role === "admin" ? "1 = 1" : "i.surprise = 0"} ORDER BY i.id`).all()).results };
}

/** What this person may see, and nothing else: surprises never leave the server for a helper. Finished things are only in it once somebody starred them or said something. */
async function board(db, you, now) {
  const see = you.role === "admin" ? "1 = 1" : "i.surprise = 0";
  const [i, c, m, a] = await db.batch([
    db.prepare(`SELECT i.id, i.kind, i.title, i.words, i.size, i.bees, i.stage, i.until, i.hold, i.surprise, i.by_name AS "by", i.at, i.changed, p.why AS pick, p.at AS picked FROM ideas i LEFT JOIN picks p ON p.idea = i.id WHERE ${see} AND (i.kind <> 'done' OR i.id IN (SELECT idea FROM comments UNION SELECT idea FROM marks)) ORDER BY i.id LIMIT 2000`),
    db.prepare(`SELECT c.id, c.idea, c.kind, c.who, c.by_name AS "by", c.words, c.at FROM comments c JOIN ideas i ON i.id = c.idea WHERE ${see} ORDER BY c.id`),
    db.prepare(`SELECT m.idea, m.who, m.mark, p.name AS "by" FROM marks m JOIN people p ON p.who = m.who JOIN ideas i ON i.id = m.idea WHERE ${see} ORDER BY m.at, p.name`),
    db.prepare("SELECT who, name FROM people WHERE role = 'admin' ORDER BY name"),
  ]);
  const all = i.results.map(x => ({ ...x, bees: JSON.parse(x.bees), notes: [], marks: [] })), by = new Map(all.map(x => [x.id, x]));
  for (const { idea, who, ...x } of c.results) by.get(idea)?.notes.push({ ...x, mine: who === you.who });
  for (const { idea, who, ...x } of m.results) by.get(idea)?.marks.push({ ...x, mine: who === you.who });
  for (const x of all) x.free = free(x, a.results, m.results.filter(k => k.idea === x.id && k.mark === "star").map(k => k.who), now);
  return { you: { name: you.name, role: you.role }, admins: a.results.map(p => p.name), now, ideas: all };
}

/** The first ideas. This repository is public, so it only holds the fingerprint of the file: exactly that file goes in, exactly once, whoever sends it. */
async function seed(request, env, db, now) {
  if (request.method !== "POST") throw new No(404, "Nothing here.");
  const text = await request.text();
  if (text.length > BIGGEST) throw new No(413, "That's too much.");
  const print = await sha(text);
  if (![...SEEDS, env.SEED].includes(print)) throw new No(403, "Not that one.");
  if (await db.prepare("SELECT 1 FROM facts WHERE name = ?").bind(`seed:${print}`).first()) return { ok: true, old: true };
  const first = (await db.prepare("SELECT COALESCE(MAX(id), 0) AS id FROM ideas").first()).id;
  // all or nothing, and the first line only works once: [{kind, title, words, size, bees, stage, stars: [who], area, how, refs, at}], and {kind: "date", title, at} says when an older one was finished
  await db.batch([
    db.prepare("INSERT INTO facts (name, value) VALUES (?, ?)").bind(`seed:${print}`, now),
    db.prepare(`INSERT INTO ideas (id, kind, title, words, size, bees, stage, by_name, at, changed) SELECT ?1 + key + 1, value ->> 'kind', value ->> 'title', value ->> 'words', value ->> 'size', COALESCE(value -> 'bees', '[]'), value ->> 'stage', 'Claude', COALESCE(value ->> 'at', ?2), COALESCE(value ->> 'at', ?2) FROM json_each(?3) WHERE value ->> 'kind' <> 'date'`).bind(first, now, text),
    db.prepare("UPDATE ideas SET at = d.at, changed = d.at FROM (SELECT value ->> 'title' AS title, value ->> 'at' AS at FROM json_each(?) WHERE value ->> 'kind' = 'date') d WHERE ideas.kind = 'done' AND ideas.by_name = 'Claude' AND ideas.title = d.title").bind(text),
    db.prepare(`INSERT INTO marks (idea, who, mark, at) SELECT ?1 + e.key + 1, s.value, 'star', ?2 FROM json_each(?3) e, json_each(COALESCE(e.value -> 'stars', '[]')) s`).bind(first, now, text),
    db.prepare(`INSERT INTO done (idea, area, how, refs) SELECT ?1 + key + 1, value ->> 'area', COALESCE(value ->> 'how', ''), COALESCE(value ->> 'refs', '') FROM json_each(?2) WHERE value ->> 'kind' = 'done'`).bind(first, text),
  ]);
  return { ok: true, ideas: JSON.parse(text).length };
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
      db.prepare("DELETE FROM facts WHERE (name LIKE 'day:%' AND name < ?) OR (name LIKE 'codes:%' AND name < ?)").bind(`day:${Math.floor(m.at / DAY)}`, `codes:${Math.floor(m.at / TICKET)}`),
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
  // when each of them first came in, so the game knows whom it still has to invite
  async came(db) { return { ok: true, came: Object.fromEntries((await db.prepare("SELECT p.who, f.value FROM people p JOIN facts f ON f.name = 'came:' || p.who").all()).results.map(r => [r.who, r.value])) }; },
  // how much each person uses the board, the last 7 days and ever
  async counts(db, m, now) {
    const week = now - 7 * DAY, rows = (await db.prepare(`SELECT p.name,
      (SELECT COUNT(*) FROM visits v WHERE v.who = p.who AND v.day > ?1) AS dw, (SELECT COUNT(*) FROM visits v WHERE v.who = p.who) AS de,
      (SELECT COUNT(*) FROM marks k WHERE k.who = p.who AND k.at > ?2) AS sw, (SELECT COUNT(*) FROM marks k WHERE k.who = p.who) AS se,
      (SELECT COUNT(*) FROM comments c WHERE c.who = p.who AND c.kind = 'note' AND c.at > ?2) AS cw, (SELECT COUNT(*) FROM comments c WHERE c.who = p.who AND c.kind = 'note') AS ce,
      (SELECT COUNT(*) FROM ideas i WHERE i.by_name = p.name AND i.at > ?2) AS iw, (SELECT COUNT(*) FROM ideas i WHERE i.by_name = p.name) AS ie
      FROM people p ORDER BY p.role, p.name`).bind(day(week), week).all()).results;
    return { ok: true, people: rows.map(r => ({ name: r.name, week: { days: r.dw, stars: r.sw, comments: r.cw, ideas: r.iw }, ever: { days: r.de, stars: r.se, comments: r.ce, ideas: r.ie } })) };
  },
  // from the server's console, where a Claude writes an idea down, comments, moves one along ("to: testing"), says how big it is ("size: s"), recommends it ("pick: why", or "pick: no"), rewrites its words or its name ("words: ...", "name: ..."), puts it on its shelf once it's live ("shelf: game | /doodle | 960"), or reads the whole board
  async add(db, m, now) {
    const once = await db.prepare("INSERT INTO facts (name, value) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING value").bind(`add:${words(m.id, 60, "The id")}`, m.at).first();
    if (!once) return { ok: true, old: true };
    // finished already: "words | shelf: game | /doodle | 960 964" goes straight onto the wall
    const f = /^([^]+?)\s*\|\s*(shelf: [^]+)$/.exec(m.why);
    if (f) {
      const d = shelf(f[2]), id = (await add(db, { kind: "done", title: words(m.title, 80, "The name"), words: words(f[1], LONG, "The words"), size: "s", by: "Claude" }, now)).id;
      await db.batch([db.prepare("UPDATE ideas SET stage = 'live' WHERE id = ?").bind(id), put(db, id, d)]);
      return { ok: true, id };
    }
    return { ok: true, id: (await add(db, { kind: "idea", title: words(m.title, 80, "The name"), words: words(m.why, LONG, "The idea"), size: "q", by: words(m.asker, 40, "Who asked") }, now)).id };
  },
  async note(db, m, now) {
    const r = await one(db, m.request, { role: "admin" }), you = { who: "", name: words(m.by, 40, "By") }, said = words(m.words, LONG, "The comment");
    const big = /^size: (\w+)$/.exec(said)?.[1];
    if (big) { await db.prepare("UPDATE ideas SET size = ?, changed = ? WHERE id = ?").bind(size(big), now, r.id).run(); return { ok: true }; }
    const why = /^pick: ([^]+)$/.exec(said)?.[1];
    if (why === "no") { await db.prepare("DELETE FROM picks WHERE idea = ?").bind(r.id).run(); return { ok: true }; }
    if (why) {
      if (r.kind !== "idea") throw new No(400, "Only an idea for everybody can be a pick.");
      await db.prepare("INSERT INTO picks (idea, why, at) VALUES (?, ?, ?) ON CONFLICT (idea) DO UPDATE SET why = excluded.why").bind(r.id, words(why, 300, "The reason"), now).run();
      return { ok: true };
    }
    // only what no person wrote: nobody's own words change behind their back
    const [, what, fresh] = /^(words|name): ([^]+)$/.exec(said) || [];
    if (fresh) {
      if (r.by_name !== "Claude") throw new No(403, "Those are somebody's own words.");
      await db.prepare(`UPDATE ideas SET ${what === "name" ? "title" : "words"} = ?, changed = ? WHERE id = ?`).bind(what === "name" ? words(fresh, 80, "The name") : words(fresh, LONG, "The idea"), now, r.id).run();
      return { ok: true };
    }
    // a card that went live: its shelf, how to try it and its pull requests, in one line
    if (/^shelf: /.test(said)) {
      if (!["idea", "done"].includes(r.kind)) throw new No(400, "Only something finished has a shelf.");
      const d = shelf(said);
      await db.batch([put(db, r.id, d), ...(r.stage === "live" ? [] : move(db, r, "live", you, now))]);
      return { ok: true };
    }
    const to = /^to: (\w+)$/.exec(said)?.[1];
    if (!to) { await comment(db, r.id, "note", you, said, now).run(); return { ok: true }; }
    if (["game", "done"].includes(r.kind) || !STAGES.includes(to) || r.kind === "wish" && to === "talk") throw new No(400, "Where to?");
    // nobody starts early from here: that takes an admin on the page
    if (r.kind === "idea" && to === "making" && ["idea", "talk"].includes(r.stage) && !free(r, await everybody(db), await starred(db, r.id), now)) throw new No(409, "The others still have time to talk about this one.");
    if (to !== r.stage) await db.batch(move(db, r, to, you, now));
    return { ok: true };
  },
  // in the words the game knows (bums-magic, Magic.list), with everything else beside them for the daily copy
  async board(db, m, now) {
    const { ideas } = await board(db, { role: "admin" }, now);
    return { ok: true, requests: ideas.map(({ words: why, stage, ...i }) => ({ ...i, why, tests: [], state: ["game", "done"].includes(i.kind) ? i.kind : (i.kind === "wish" ? "for one, " : "") + (i.pick ? "pick, " : "") + stage + (i.hold ? `, wait: ${i.hold}` : i.free ? ", everybody had their say" : ""), asker: [i.by, ...i.marks.map(k => `${k.mark === "retire" ? "under review" : k.mark}: ${k.by}`)].join(", ") })) };
  },
};
