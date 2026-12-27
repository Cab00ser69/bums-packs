// The whole of functions/api, against a real local Pages server with its own empty database, and the page in a real browser if playwright is there.
//   node tests/magic.mjs        (needs npx; starts wrangler by itself)
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { generateKeyPairSync, sign, createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = 8799, AT = `http://localhost:${PORT}`, { publicKey, privateKey } = generateKeyPairSync("ed25519"), other = generateKeyPairSync("ed25519").privateKey;
// stands in for Claude: remembers what it was sent, says what we tell it to
const heard = []; let says = { stop_reason: "end_turn", content: [{ type: "text", text: "Heard you! See https://evil.example/x <b>now</b>" }] };
const pretend = createServer((q, r) => { let b = ""; q.on("data", d => b += d); q.on("end", () => { heard.push({ key: q.headers["x-api-key"], ...JSON.parse(b) }); r.end(JSON.stringify(says)); }); }).listen(8798);
const server = spawn("npx", ["--yes", "wrangler@4", "pages", "dev", "website", "--port", `${PORT}`, "--d1", "MAGIC", "--persist-to", mkdtempSync(join(tmpdir(), "magic-")), "--compatibility-date", "2026-12-01", "--binding", `GAME_KEY=${publicKey.export({ type: "spki", format: "der" }).toString("base64")}`, "--binding", "CLAUDE_KEY=pretend", "--binding", "CLAUDE_AT=http://127.0.0.1:8798"], { detached: true, stdio: ["ignore", "pipe", "pipe"] });
let out = ""; server.stdout.on("data", d => out += d); server.stderr.on("data", d => out += d);
let bad = 0; const ok = (what, yes, more = "") => { console.log(yes ? "ok  " : "FAIL", what, yes ? "" : more); if (!yes) bad++; };
const sha = s => createHash("sha256").update(s).digest("hex");
const game = async (m, key = privateKey, change = "") => {
  const raw = JSON.stringify({ to: "mcbums.net/magic", at: Date.now(), ...m });
  const r = await fetch(`${AT}/api/game`, { method: "POST", headers: { "x-bums-signature": sign(null, Buffer.from(raw), key).toString("base64") }, body: raw + change });
  return { status: r.status, ...await r.json() };
};
const web = async (what, body, cookie = "", origin = AT) => {
  const r = await fetch(`${AT}/api/${what}`, { method: body ? "POST" : "GET", headers: { ...(body && { "content-type": "application/json" }), ...(origin && { origin }), cookie }, body: body && JSON.stringify(body) });
  return { status: r.status, cookie: (r.headers.get("set-cookie") || "").split(";")[0], flags: r.headers.get("set-cookie") || "", text: "", ...await r.json() };
};
const A = randomUUID(), H = randomUUID(), S = randomUUID(), both = [{ who: A, name: "Ann", role: "admin" }, { who: H, name: "Hal", role: "helper" }];
let codes = 0;
const knock = async who => { const t = randomBytes(32).toString("base64url"), code = "K" + String(codes++).padStart(7, "2"); return { t, code, r: await game({ kind: "ticket", hash: sha(t), code: sha(code), who }) }; };
const enter = async who => (await web("in", { ticket: (await knock(who)).t })).cookie;

try {
  for (let i = 0; ; i++) { try { await fetch(AT); break; } catch { if (i > 120) throw new Error("no server\n" + out); await new Promise(r => setTimeout(r, 500)); } }
  ok("a stranger's board is shut", (await web("board")).status === 401);
  ok("a stranger can't write", (await web("add", { title: "x", asker: "x", why: "x" })).status === 401);
  ok("a wrong signature", (await game({ kind: "list", people: both }, other)).status === 403);
  ok("a changed message", (await game({ kind: "list", people: both }, privateKey, " ")).status === 403);
  ok("an old message", (await game({ kind: "list", people: both, at: Date.now() - 180000 })).status === 403);
  ok("a message for somewhere else", (await game({ kind: "list", people: both, to: "elsewhere" })).status === 403);
  ok("the list", (await game({ kind: "list", people: both })).people === 2);
  ok("an older list changes nothing", (await game({ kind: "list", people: [], at: Date.now() - 60000 })).old === true);
  ok("no ticket for somebody who isn't on it", (await knock(S)).r.status === 409);

  const k = await knock(A);
  ok("hello says who", (await web("hello", { ticket: k.t })).name === "Ann" && (await web("hello", { ticket: k.t })).name === "Ann");
  ok("not from another site", (await web("in", { ticket: k.t }, "", "https://evil.example")).status === 403 && (await web("in", { ticket: k.t }, "", null)).status === 403);
  const race = await Promise.all([1, 2, 3, 4].map(() => web("in", { ticket: k.t }))), won = race.filter(r => r.status === 200);
  ok("a ticket works exactly once", won.length === 1 && race.every(r => [200, 410].includes(r.status)), JSON.stringify(race.map(r => r.status)));
  ok("the cookie is locked down", /^__Host-bums=[0-9a-f]{64}; Path=\/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax$/.test(won[0].flags), won[0].flags);
  const ann = won[0].cookie, c = await knock(H), hal = (await web("in", { code: `${c.code.slice(0, 4).toLowerCase()}-${c.code.slice(4)}` })).cookie;
  ok("a code works too", (await web("board", null, hal)).you?.role === "helper");
  const old = await knock(H); await knock(H);
  ok("a newer ticket ends the older one", (await web("in", { ticket: old.t })).status === 410);
  const late = randomBytes(32).toString("base64url"); await game({ kind: "ticket", hash: sha(late), code: sha("LATE"), who: H, at: Date.now() - 118000 });
  ok("a ticket sent late still works", (await web("hello", { ticket: late })).name === "Hal");

  await web("add", { title: "A slide", asker: "Bea", why: "Whee <b>" }, hal);
  let b = await web("add", { title: "Secret cake", asker: "Ann", why: "Shh" }, ann);
  const id = t => b.requests.find(r => r.title === t).id, slide = id("A slide"), cake = id("Secret cake");
  b = await web("surprise", { id: cake, on: true }, ann); await web("note", { id: cake, words: "Shhh, cake" }, ann); await web("test", { id: cake, words: "Eat it" }, ann);
  const seen = JSON.stringify(await web("board", null, hal));
  ok("a helper sees nothing of a surprise", /A slide/.test(seen) && !/cake|Shh|Eat it/i.test(seen), seen);
  ok("a helper can't touch a surprise", (await web("note", { id: cake, words: "hi" }, hal)).status === 404);
  for (const [what, body] of [["move", { id: slide, to: "live" }], ["surprise", { id: slide, on: true }], ["edit", { id: slide, title: "x", asker: "x", why: "x" }], ["test", { id: slide, words: "x" }], ["tried", { test: 1, on: true }]]) ok(`a helper can't ${what}`, (await web(what, body, hal)).status === 403);
  ok("a helper can add a note", (await web("note", { id: slide, words: "Yes please" }, hal)).requests?.[0].notes[0].by === "Hal");
  ok("no such state", (await web("move", { id: slide, to: "gone" }, ann)).status === 400);
  ok("empty and too long", (await web("add", { title: " ", asker: "a", why: "b" }, ann)).status === 400 && (await web("add", { title: "x".repeat(81), asker: "a", why: "b" }, ann)).status === 400);
  b = await web("move", { id: slide, to: "testing" }, ann); b = await web("test", { id: slide, words: "Slide down" }, ann);
  const t = b.requests.find(r => r.id === slide).tests[0].id; b = await web("tried", { test: t, on: true }, ann);
  const s = b.requests.find(r => r.id === slide); ok("moved, with who did it, and tried", s.state === "testing" && s.notes.some(n => n.kind === "move" && n.by === "Ann") && s.tests[0].tried === 1);
  b = await web("edit", { id: slide, title: "A long slide", asker: "Bea", why: "Whee" }, ann); ok("changed words", b.requests.find(r => r.id === slide).title === "A long slide");
  ok("odd names for actions", (await web("constructor", {}, ann)).status === 404 && (await web("__proto__", {}, ann)).status === 404);

  const before = heard.length, two = await Promise.all([1, 2].map(() => web("answer", { id: slide }, hal)));
  b = await web("board", null, ann); const mine = b.requests.find(r => r.id === slide).notes.filter(n => n.kind === "claude");
  ok("Claude answers once, without links", mine.length === 1 && heard.length === before + 1 && mine[0].by === "Claude" && !/evil/.test(mine[0].words) && two.every(r => r.status === 200), JSON.stringify(mine));
  ok("Claude only talks, and hears only this request", !heard.at(-1).tools && heard.at(-1).key === "pretend" && !/cake/i.test(JSON.stringify(heard.at(-1).messages)));
  ok("no answer to its own answer", (await web("answer", { id: slide }, ann)).status === 200 && heard.length === before + 1);
  ok("no answer for a helper on a surprise, or a stranger", (await web("answer", { id: cake }, hal)).status === 404 && (await web("answer", { id: slide })).status === 401);
  says = { stop_reason: "refusal", content: [] }; await web("note", { id: slide, words: "And now?" }, ann);
  ok("no good answer is said kindly, and can be asked again", (await web("answer", { id: slide }, ann)).status === 503 && (await web("answer", { id: slide }, ann)).status === 503 && heard.length === before + 3);
  says = { stop_reason: "end_turn", content: [{ type: "text", text: "Whee <img src=x>" }] };
  const spare = (await web("add", { title: "Spare", asker: "a", why: "b".repeat(1500) }, ann)).requests.find(r => r.title === "Spare").id;
  ok("a helper can't take one off, an admin can", (await web("gone", { id: spare }, hal)).status === 403 && !(await web("gone", { id: spare }, ann)).requests.some(r => r.id === spare));

  const w = { kind: "add", id: "x1", title: "From the console", asker: "Dot", why: "Because", by: "Claude" }, first = await game(w);
  ok("the console writes one down, once", first.id > 0 && (await game(w)).old === true && (await game({ kind: "note", request: first.id, by: "Claude", words: "On it" })).ok);
  ok("the console reads it all", (await game({ kind: "board" })).requests.length === 3);

  const again = await enter(A); await web("out", {}, ann);
  ok("signing out works everywhere", (await web("board", null, ann)).status === 401 && (await web("board", null, again)).status === 401);
  const boss = await enter(A);
  await game({ kind: "list", people: [{ who: A, name: "Ann", role: "helper" }] });
  ok("made a helper: at once", (await web("board", null, boss)).you.role === "helper" && !/cake/.test(JSON.stringify(await web("board", null, boss))));
  ok("taken off the list: out at once", (await web("board", null, hal)).status === 401);
  await game({ kind: "list", people: both }); ok("back on the list doesn't bring the old cookie back", (await web("board", null, hal)).status === 401);

  if (process.env.PLAYWRIGHT) {
    const { chromium } = await import(process.env.PLAYWRIGHT), br = await chromium.launch({ executablePath: process.env.CHROME });
    for (const [size, width] of [["desk", 1240], ["phone", 375]]) {
      const ctx = await br.newContext({ viewport: { width, height: 850 } }), p = await ctx.newPage(), er = []; p.on("pageerror", e => er.push(e.message)); p.on("console", m => m.type() === "error" && !/401|410/.test(m.text()) && er.push(m.text()));
      const shot = n => process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${size}-${n}.png`, fullPage: true }), wide = async n => ok(`${size}: ${n} fits`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.goto(`${AT}/in`); await p.waitForSelector("#code"); await wide("door"); await shot("door");
      await p.fill("#code", "WRONG"); await p.press("#code", "Enter"); await p.waitForSelector(".oops");
      const k = await knock(A); await p.goto(`${AT}/magic#${k.t}`); await p.waitForSelector("[data-do=in]"); ok(`${size}: the ticket is out of the address`, !p.url().includes(k.t)); await shot("hi");
      await p.click("[data-do=in]"); await p.waitForSelector(".cards"); await p.reload(); await p.waitForSelector(".cards"); await shot("board");
      ok(`${size}: titles have room`, await p.evaluate(() => [...document.querySelectorAll(".card h3")].every(h => h.offsetWidth > innerWidth * .5)));
      await p.click("[data-do=adding]"); await p.fill("#new-title", `Pond ${size}`); await p.fill("#new-asker", "Cal"); await p.fill("#new-why", "Ducks <img src=x onerror=alert(1)>"); await p.click("[data-form=add] .go");
      const c = p.locator(".card", { has: p.locator("h3", { hasText: `Pond ${size}` }) }); await c.locator("[data-form=note] input").fill("Quack"); await c.locator("[data-form=note] button").click(); await c.getByText("Quack").waitFor(); await c.getByText("Whee <img src=x>").first().waitFor();
      await c.locator("[data-form=test] input").fill("Swim"); await c.locator("[data-form=test] button").click(); await c.locator("[data-do=tried]").click(); await c.locator(".tests .ok").waitFor();
      await c.locator("[data-to=making]").click(); await c.getByText("Ann moved it to Being made").waitFor(); await c.locator("[data-do=surprise]").click(); await c.locator(".shh").waitFor();
      await c.locator("[data-do=edit]").click(); await c.locator("[data-form=edit] input").first().fill(`Big pond ${size}`); await c.locator("[data-form=edit] .go").click(); await p.locator("h3", { hasText: `Big pond ${size}` }).waitFor();
      ok(`${size}: the example's pictures`, await p.evaluate(async () => { const all = [...document.querySelectorAll(".shots img")]; await Promise.all(all.map(i => i.decode())); return all.length === 3; }));
      ok(`${size}: words stay words`, await p.locator(".card img").count() === 0); await wide("board"); await shot("board2");
      const h = await knock(H); await p.goto(`${AT}/magic#${h.t}`); await p.click("[data-do=in]"); await p.locator("text=a helper").waitFor(); ok(`${size}: a helper sees no pond`, !/pond/i.test(await p.textContent("#view"))); await shot("helper");
      await p.click("[data-do=out]"); await p.waitForSelector("#code"); ok(`${size}: no errors`, !er.length, er.join("; ")); await ctx.close();
    }
    await br.close();
  }
  let last; for (let i = 0; i < 40; i++) last = await web("in", { code: "NOPE" + i });
  ok("guessing codes gets shut", last.status === 429); ok("the button still works then", (await web("in", { ticket: (await knock(A)).t })).status === 200);
} catch (e) { bad++; console.error(e, out.slice(-3000)); } finally { pretend.close(); try { process.kill(-server.pid); } catch {} }
console.log(bad ? `${bad} FAILED` : "ALL GOOD"); process.exit(bad ? 1 : 0);
