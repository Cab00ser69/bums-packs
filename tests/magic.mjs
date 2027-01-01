// The whole of functions/api, against a real local Pages server with its own empty database, and the page in a real browser if playwright is there.
//   node tests/magic.mjs        (needs npx; starts wrangler by itself)
import { spawn } from "node:child_process";
import { generateKeyPairSync, sign, createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PORT = 8799, AT = `http://localhost:${PORT}`, { publicKey, privateKey } = generateKeyPairSync("ed25519"), other = generateKeyPairSync("ed25519").privateKey;
// a file of first ideas: only its fingerprint is known to the server
const FIRST = JSON.stringify([{ kind: "idea", title: "Old pond", words: "It's \"wet\"", size: "s", bees: ["Dig", "Fill"], stage: "making", stars: [] }, { kind: "game", title: "Climbing", words: "Up", size: "q", bees: [], stage: "idea", stars: [] }, { kind: "done", title: "Old duck", words: "Quacks", size: "s", stage: "live", area: "toy", how: "/duck", refs: "12 S3", at: 1700000000000 }, { kind: "date", title: "Old duck", at: 1766700000000 }, { kind: "date", title: "A slide", at: 5 }]);
const server = spawn("npx", ["--yes", "wrangler@4", "pages", "dev", "website", "--port", `${PORT}`, "--d1", "MAGIC", "--persist-to", mkdtempSync(join(tmpdir(), "magic-")), "--compatibility-date", "2026-12-01", "--binding", `GAME_KEY=${publicKey.export({ type: "spki", format: "der" }).toString("base64")}`, "--binding", `SEED=${createHash("sha256").update(FIRST).digest("hex")}`], { detached: true, stdio: ["ignore", "pipe", "pipe"] });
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
const A = randomUUID(), B = randomUUID(), C = randomUUID(), H = randomUUID(), S = randomUUID(), both = [{ who: A, name: "Ann", role: "admin" }, { who: B, name: "Bea", role: "admin" }, { who: C, name: "Cat", role: "admin" }, { who: H, name: "Hal", role: "helper" }];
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
  ok("the list", (await game({ kind: "list", people: both })).people === 4);
  ok("an older list changes nothing", (await game({ kind: "list", people: [], at: Date.now() - 60000 })).old === true);
  ok("no ticket for somebody who isn't on it", (await knock(S)).r.status === 409);

  ok("nobody came in yet", JSON.stringify((await game({ kind: "came" })).came) === "{}" && (await game({ kind: "came" }, other)).status === 403);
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

  const came = (await game({ kind: "came" })).came; ok("the game hears who came in, and since when", Object.keys(came).sort().join() === [A, H].sort().join() && Math.abs(came[A] - Date.now()) < 60000, JSON.stringify(came));
  const bea = await enter(B), cat = await enter(C), idea = (b, t) => (b.ideas || []).find(i => i.title === t);
  await web("add", { title: "A slide", words: "Whee <b>", size: "s" }, hal);
  let b = await web("add", { title: "Secret cake", words: "Shh", size: "q" }, ann);
  const slide = idea(b, "A slide").id, cake = idea(b, "Secret cake").id, get = async (t, who = ann) => idea(await web("board", null, who), t);
  await web("surprise", { id: cake, on: true }, ann); await web("note", { id: cake, words: "Shhh, cake" }, ann); await web("mark", { id: cake, mark: "star" }, ann);
  const seen = JSON.stringify(await web("board", null, hal));
  ok("a helper sees nothing of a surprise", /A slide/.test(seen) && !/cake|Shh/i.test(seen), seen);
  ok("a helper can't touch a surprise", (await web("note", { id: cake, words: "hi" }, hal)).status === 404 && (await web("mark", { id: cake, mark: "star" }, hal)).status === 404);
  for (const [what, body] of [["move", { id: slide, to: "talk" }], ["surprise", { id: slide, on: true }], ["hold", { id: slide, on: true }], ["gone", { id: slide }], ["add", { kind: "game", title: "x", words: "x", size: "q" }]]) ok(`a helper can't ${what}`, (await web(what, body, hal)).status === 403);
  ok("a helper can comment, star and change their own words", idea(await web("note", { id: slide, words: "Yes please" }, hal), "A slide").notes[0].by === "Hal" && idea(await web("mark", { id: slide, mark: "star" }, hal), "A slide").marks[0].by === "Hal" && (await web("edit", { id: slide, title: "A slide", words: "Wheee", size: "s" }, hal)).status === 200);
  await web("add", { title: "Ann's", words: "a", size: "q" }, ann);
  ok("but not somebody else's", (await web("edit", { id: (await get("Ann's")).id, title: "x", words: "x", size: "q" }, hal)).status === 403);
  ok("empty, too long, no such size, stage or mark", (await Promise.all([web("add", { title: " ", words: "b", size: "q" }, ann), web("add", { title: "x".repeat(81), words: "b", size: "q" }, ann), web("add", { title: "x", words: "b", size: "toString" }, ann), web("move", { id: slide, to: "gone" }, ann), web("mark", { id: slide, mark: "keep" }, ann)])).every(r => r.status === 400));
  ok("odd names for actions", (await web("constructor", {}, ann)).status === 404 && (await web("__proto__", {}, ann)).status === 404);

  await web("mark", { id: slide, mark: "star" }, ann); await web("mark", { id: slide, mark: "star" }, ann);
  let s = await get("A slide"); ok("one star each, with names", s.marks.length === 2 && s.marks.filter(m => m.mine).length === 1, JSON.stringify(s.marks));
  s = idea(await web("mark", { id: slide, mark: null }, ann), "A slide"); ok("a star can come off", s.marks.length === 1 && s.marks[0].by === "Hal");
  const words = idea(await web("board", null, ann), "A slide").notes[0].id; await web("unsay", { note: words }, ann); ok("nobody takes back somebody else's words", (await get("A slide")).notes.length === 1);
  await web("unsay", { note: words }, hal); ok("your own you can", (await get("A slide")).notes.length === 0);

  ok("nothing starts straight from an idea", (await web("move", { id: slide, to: "making" }, ann)).status === 409);
  s = idea(await web("move", { id: slide, to: "talk" }, ann), "A slide"); const days = (s.until - Date.now()) / 864e5;
  ok("a swarm gets three days to talk", s.stage === "talk" && days > 2.99 && days <= 3 && !s.free, days);
  s = idea(await web("move", { id: cake, to: "talk" }, ann), "Secret cake"); ok("a quick win gets one", (s.until - Date.now()) / 864e5 <= 1);
  ok("not before the others spoke", (await web("move", { id: slide, to: "making" }, ann)).status === 409);
  for (const who of [ann, bea, hal]) await web("mark", { id: slide, mark: "star" }, who);
  ok("a helper's star doesn't stand in for an admin's", !(await get("A slide")).free);
  await web("mark", { id: slide, mark: "star" }, cat); ok("all admins starred it: it's free", (await get("A slide")).free);
  s = idea(await web("hold", { id: slide, on: true }, cat), "A slide"); ok("wait, let's talk", s.hold === "Cat" && !s.free && (await web("move", { id: slide, to: "making" }, ann)).status === 409);
  await web("hold", { id: slide, on: false }, cat); s = idea(await web("move", { id: slide, to: "making" }, ann), "A slide"); ok("go on, and it starts", s.stage === "making" && s.notes.map(n => n.words).join() === "talk,wait,go on,making", JSON.stringify(s.notes));
  s = idea(await web("move", { id: cake, to: "making", anyway: true }, ann), "Secret cake"); ok("starting early works, and the board says who", s.stage === "making" && s.notes.at(-1).words === "making early" && s.notes.at(-1).by === "Ann");

  const plant = body => fetch(`${AT}/api/seed`, { method: "POST", body }).then(async r => ({ status: r.status, ...await r.json() }));
  ok("only the right file fills the board", (await plant(FIRST + " ")).status === 403 && (await plant("undefined")).status === 403 && (await plant("")).status === 403);
  const sown = await Promise.all([plant(FIRST), plant(FIRST)]); ok("and only once", (await plant(FIRST)).old === true && (await web("board", null, ann)).ideas.filter(i => i.title === "Old pond").length === 1, JSON.stringify(sown));
  s = await get("Old pond"); ok("with its small jobs", s.bees.join() === "Dig,Fill" && s.stage === "making" && s.words === 'It\'s "wet"' && s.by === "Claude");
  const climb = (await get("Climbing")).id; await web("mark", { id: climb, mark: "keep" }, ann); await web("mark", { id: climb, mark: "retire" }, ann); await web("mark", { id: climb, mark: "polish" }, bea);
  ok("one word each on a game", (await get("Climbing")).marks.map(m => m.mark).sort().join() === "polish,retire");
  ok("a game has no stars and no roadmap", (await web("mark", { id: climb, mark: "star" }, ann)).status === 400 && (await web("move", { id: climb, to: "talk" }, ann)).status === 400);

  const made = async who => (await web("done", null, who)).done, duck = (await made(ann))[0];
  ok("what's finished has a list of its own", (await made(ann)).length === 1 && duck.area === "toy" && duck.how === "/duck" && duck.refs === "12 S3" && duck.at === 1766700000000 && !await get("Old duck") && (await web("done")).status === 401);
  s = idea(await web("mark", { id: duck.id, mark: "star" }, ann), "Old duck"); ok("a star brings it onto the board", s?.marks.length === 1 && idea(await web("note", { id: duck.id, words: "More ducks" }, hal), "Old duck").notes.length === 1);
  ok("it doesn't move", (await web("move", { id: duck.id, to: "talk" }, ann)).status === 400 && (await web("kind", { id: duck.id, to: "idea" }, ann)).status === 400 && (await game({ kind: "note", request: duck.id, by: "Claude", words: "to: idea" })).status === 400);
  await web("surprise", { id: duck.id, on: true }, ann); ok("a helper sees no hidden one", (await made(hal)).length === 0 && !idea(await web("board", null, hal), "Old duck")); await web("surprise", { id: duck.id, on: false }, ann);

  s = idea(await web("add", { kind: "wish", title: "A hat for Dot", words: "Tall", size: "q" }, hal), "A hat for Dot");
  ok("magic for one: no waiting", s.kind === "wish" && (await web("move", { id: s.id, to: "talk" }, ann)).status === 400 && idea(await web("move", { id: s.id, to: "making" }, ann), "A hat for Dot").notes.at(-1).words === "making");
  s = idea(await web("kind", { id: s.id, to: "idea" }, ann), "A hat for Dot"); ok("good for everybody: then everybody gets their time", s.kind === "idea" && s.stage === "idea" && (await web("move", { id: s.id, to: "making" }, ann)).status === 409 && (await web("kind", { id: s.id, to: "wish" }, hal)).status === 403 && (await web("kind", { id: climb, to: "wish" }, ann)).status === 400);

  const w = { kind: "add", id: "x1", title: "From the console", asker: "Claude", why: "Because", by: "Claude" }, first = await game(w);
  ok("the console writes one down, once", first.id > 0 && (await game(w)).old === true && (await game({ kind: "note", request: first.id, by: "Claude", words: "On it" })).ok);
  ok("the console can't start early either", (await game({ kind: "note", request: first.id, by: "Claude", words: "to: making" })).status === 409 && (await game({ kind: "note", request: first.id, by: "Claude", words: "to: moon" })).status === 400);
  ok("nobody on the page says it's ready or live", (await Promise.all(["testing", "live"].map(to => web("move", { id: slide, to }, ann)))).every(r => r.status === 403) && (await get("A slide")).stage === "making");
  ok("but it moves things along", (await game({ kind: "note", request: slide, by: "Claude", words: "to: testing" })).ok && (await get("A slide")).stage === "testing");
  ok("and says how big it is", (await game({ kind: "note", request: first.id, by: "Claude", words: "size: b" })).ok && (await get("From the console")).size === "b" && (await game({ kind: "note", request: first.id, by: "Claude", words: "size: huge" })).status === 400);
  const all = (await game({ kind: "board" })).requests, r = all.find(r => r.id === slide);
  ok("the console reads it all, in the game's words", all.length === 8 && ["id", "title", "asker", "why", "state", "surprise"].every(k => r[k] !== undefined) && Array.isArray(r.tests) && r.notes.every(n => n.kind && n.by && n.words) && r.asker.includes("star: Bea") && r.state === "testing", JSON.stringify(r));
  const own = await game({ kind: "add", id: "own-1", asker: "Claude", title: "Mine to mend", why: "Old words" });
  ok("the console mends its own words", (await game({ kind: "note", request: own.id, by: "Claude", words: "words: New words" })).ok && (await get("Mine to mend")).words === "New words");
  ok("and nobody else's", (await game({ kind: "note", request: slide, by: "Claude", words: "words: Ha" })).status === 403);
  const sug = (await get("Mine to mend")).id, tell = w => game({ kind: "note", request: sug, by: "Claude", words: w });
  ok("no yes before it's a pick", (await web("yes", { id: sug }, ann)).status === 400);
  ok("the console picks one, and says why", (await tell("pick: It's <b>lovely")).ok && (await get("Mine to mend")).pick === "It's <b>lovely" && (await game({ kind: "note", request: climb, by: "Claude", words: "pick: x" })).status === 400 && (await tell("pick: " + "x".repeat(301))).status === 400);
  ok("a helper can't say the yes", (await web("yes", { id: sug }, hal)).status === 403 && (await get("Mine to mend")).stage === "idea");
  s = idea(await web("yes", { id: sug }, ann), "Mine to mend"); ok("a yes is a star, and the talk begins", s.stage === "talk" && s.marks.length === 1 && s.marks[0].by === "Ann" && !s.free && s.notes.at(-1).words === "talk", JSON.stringify(s));
  s = idea(await web("yes", { id: sug }, bea), "Mine to mend"); ok("a second yes only adds a star", s.marks.length === 2 && s.notes.length === 1);
  ok("the console can take the pick back", (await game({ kind: "board" })).requests.find(r => r.id === sug).state === "pick, talk" && (await tell("pick: no")).ok && !(await get("Mine to mend")).pick);
  const next = await game({ kind: "add", id: "own-2", asker: "Claude", title: "Pick desk", why: "Yes?" }), nextP = await game({ kind: "add", id: "own-3", asker: "Claude", title: "Pick phone", why: "Yes?" });
  for (const x of [next, nextP]) await game({ kind: "note", request: x.id, by: "Claude", words: "pick: Because <i>" });
  const tell2 = (n, w) => game({ kind: "note", request: n, by: "Claude", words: w }), fin = { kind: "add", id: "fin-1", asker: "Claude", title: "Loud socks", why: "They | squeak. | shelf: look | /socks | 12 W3" }, wall = async t => (await made(ann)).find(i => i.title === t);
  const up = await game(fin), sock = await wall("Loud socks");
  ok("one line puts a finished thing on the wall", up.id === sock?.id && (await game(fin)).old && sock.kind === "done" && sock.stage === "live" && sock.words === "They | squeak." && sock.area === "look" && sock.how === "/socks" && sock.refs === "12 W3" && !await get("Loud socks"), JSON.stringify(sock));
  const gone = await game({ kind: "add", id: "fin-2", asker: "Claude", title: "Went live", why: "Soon" });
  ok("a card that went live gets its shelf", (await tell2(gone.id, "shelf: town")).ok && (await get("Went live")).stage === "live" && (await wall("Went live")).area === "town" && (await tell2(gone.id, "shelf: pet | Pet it | 9")).ok && (await wall("Went live")).refs === "9" && (await get("Went live")).notes.length === 1);
  ok("no such shelf, no odd numbers, no game", (await Promise.all([tell2(gone.id, "shelf: moon"), tell2(gone.id, "shelf: pet | x | <b>"), tell2(gone.id, "shelf: pet | x | 1 | 2"), tell2(climb, "shelf: game")])).every(r => r.status === 400) && (await game({ ...fin, id: "fin-3", title: "Nope", why: "x | shelf: moon" })).status === 400 && !await wall("Nope"));
  const pig = (await game({ kind: "add", id: "bob-1", asker: "Claude", title: "A clever pig", why: "Gold vest. 👉 /pig 1 📸 idea-price-tag-1 📸 idea-price-tag-2 📸 idea-price-tag-3 📸 idea-price-tag-4 📸 idea-price-tag-5 📸 idea-price-tag-6 📍 bobs" })).id;
  const ball = (await game({ kind: "add", id: "big-1", asker: "Claude", title: "Ball game", why: "Roll fast. ¶ Bounce. ¶ ☐ 🎩 Slippery: like soap. 📸 idea-carnival-light 📸 idea-carnival-gates 📍 big" })).id;
  await game({ kind: "add", id: "big-2", asker: "Claude", title: "Ball pool", why: "Splash? 📸 idea-carnival-light 📍 big" });
  const room = (await game({ kind: "add", id: "bob-2", asker: "Claude", title: "The finished room", why: "Look! 📸 idea-pemberton-room-1 📍 bobs" })).id; await game({ kind: "note", request: room, by: "Claude", words: "to: testing" });
  await game({ kind: "add", id: "folk-1", asker: "Claude", title: "Who's who in town", why: "Shape them. ¶ No homework. 📍 folk" });
  ok("a card of Claude's can get a new name, others can't", (await tell2(ball, "name: Ball games")).ok && !!await get("Ball games") && (await tell2(ball, "name: Ball game")).ok && (await tell2(slide, "name: Nope")).status === 403 && (await tell2(ball, "name: " + "x".repeat(81))).status === 400 && !!await get("Ball game"));
  ok("a yes works in the big post too", idea(await web("yes", { id: ball }, bea), "Ball game").stage === "talk");
  ok("a yes works in Bob's corner too", (await web("yes", { id: pig }, hal)).status === 403 && idea(await web("yes", { id: pig }, bea), "A clever pig").stage === "talk");
  ok("an admin can take one off", !idea(await web("gone", { id: first.id }, ann), "From the console"));

  const use = (await game({ kind: "counts" })).people, annUse = use.find(p => p.name === "Ann");
  ok("simple counts, the same day only once", use.length === 4 && annUse.week.days === 1 && annUse.ever.days === 1 && annUse.week.comments >= 1 && use.find(p => p.name === "Hal").ever.ideas >= 1 && (await game({ kind: "counts" }, other)).status === 403, JSON.stringify(use));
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
      await p.click("[data-do=in]"); await p.waitForSelector("#road"); await p.reload(); await p.waitForSelector("#road"); await wide("board"); await shot("board");
      const d = p.locator("dialog[open]"), pond = `Pond ${size}`, star = d.locator("[data-do=star]");
      ok(`${size}: a hello the first time`, await p.locator("#hello h2", { hasText: "Hi Ann" }).count() === 1);
      const fk = p.locator("#folk"), bob = fk.locator(".n", { hasText: "Bob the Bartender" }); await wide("folk"); await fk.scrollIntoViewIfNeeded(); await shot("folk");
      await bob.locator("[role=checkbox]", { hasText: "Sillier" }).click(); await bob.locator("[aria-checked=true]", { hasText: "Ann" }).waitFor(); await bob.locator("[data-do=own]").click(); await d.waitFor(); ok(`${size}: own words start with the name`, await p.evaluate(() => document.activeElement.value) === "Bob the Bartender: "); await p.keyboard.type("loves stars"); await d.locator("[data-form=note] .go").click(); await p.keyboard.press("Escape"); await bob.locator(".own", { hasText: "loves stars" }).waitFor();
      await bob.locator("[aria-checked=true]").click(); await bob.locator("[aria-checked=true]").waitFor({ state: "detached" }); await fk.locator("[data-k=police]").click(); ok(`${size}: who's who by place, pictures there`, await fk.locator(".n").count() === 8 && await fk.locator(".n img").first().evaluate(async i => { i.loading = "eager"; await i.decode(); return i.naturalWidth > 0; }) && await p.locator("#ideas .n, #turn li", { hasText: "Who's who" }).count() === 0); await shot("folk-police");
      const pk = p.locator("#picks .n", { hasText: `Pick ${size}` }); ok(`${size}: picks come first`, await p.evaluate(() => document.querySelector("#picks").compareDocumentPosition(document.querySelector("#road")) & 4) > 0);
      await pk.locator("[data-do=yes]").click(); await pk.locator("[aria-pressed=true]", { hasText: "You said yes" }).waitFor(); await pk.locator("[data-k=change]").click(); await d.waitFor(); ok(`${size}: change it leads to the box`, await p.evaluate(() => document.activeElement.tagName === "TEXTAREA")); await p.keyboard.press("Escape");
      const bg = p.locator("#big .n"); ok(`${size}: the big post leads with one wide card`, await bg.count() === 2 && await bg.first().evaluate(n => n.classList.contains("lead1") && n.querySelectorAll(":scope > p").length === 2 && n.offsetWidth === n.parentNode.offsetWidth) && await bg.locator("[data-do=mine]").count() === 0 && !(await p.textContent("#big")).includes("¶") && await p.locator("#ideas .n, #turn li", { hasText: "Ball game" }).count() === 0); const tk = bg.first().locator("[role=checkbox]"); await tk.click(); await bg.first().locator("[aria-checked=true]", { hasText: "👍 Ann" }).waitFor(); ok(`${size}: a tick is a tick, no comment to count`, !(await bg.first().locator("[data-k=change]").textContent()).includes("💬")); await wide("the big post"); if (process.env.SHOTS) await p.locator("#big").screenshot({ path: `${process.env.SHOTS}/${size}-big.png` }); await tk.click(); await bg.first().locator("[aria-checked=false]").waitFor();
      const bc = p.locator("#bobs .n"); ok(`${size}: Bob's corner has the pictures and the command`, await bc.count() === 2 && await bc.nth(1).locator(".row button").count() === 2 && (await bc.nth(1).textContent()).includes("Love it") && (await bc.nth(1).textContent()).includes("In the game now") && await bc.first().locator(".mock img").count() === 6 && await bc.first().locator("code").textContent() === "/pig 1" && !/📍|📸/.test(await p.textContent("main")) && await p.locator("#ideas .n, #turn li", { hasText: "clever pig" }).count() === 0);
      await bc.locator("[data-do=mine]").click(); await bc.locator("[data-do=mine][aria-pressed=true]", { hasText: "yours" }).waitFor(); await bc.getByText("🙋 Ann").waitFor(); await wide("Bob's corner"); if (process.env.SHOTS) await p.locator("#bobs").screenshot({ path: `${process.env.SHOTS}/${size}-bobs.png` }); await bc.locator("[data-do=mine]").click(); await bc.locator("[data-do=mine][aria-pressed=false]").waitFor();
      await p.click("[data-do=hi]"); await p.reload(); await p.waitForSelector("#road"); ok(`${size}: the hello stays away after that`, await p.locator("#hello").count() === 0);
      await p.click("[data-do=add][data-k=idea]"); await p.fill("#idea-title", pond); await p.fill("#idea-words", "Ducks <img src=x onerror=alert(1)>"); await p.selectOption("#idea-size", "s"); await p.click("[data-form=add] .go");
      await d.locator("h2", { hasText: pond }).waitFor(); await star.click(); await d.locator("[data-do=star][aria-pressed=true]").waitFor();
      ok(`${size}: focus stays on the star`, await p.evaluate(() => document.activeElement?.dataset.do === "star" && !!document.activeElement.closest("dialog")));
      await d.locator("textarea").fill("Quack"); await d.locator("[data-form=note] .go").click(); await d.locator(".talk li", { hasText: "Quack" }).waitFor(); ok(`${size}: the box is empty again`, await d.locator("textarea").inputValue() === "");
      await d.locator("[data-to=talk]").click(); await d.locator("[data-to=making]", { hasText: "Start early" }).click(); await d.locator("[data-to=making]", { hasText: "Really" }).waitFor(); await d.locator("[data-do=hold]").click(); await d.getByText("Ann said wait").waitFor();
      await wide("dialog"); if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${size}-one.png` });
      await d.locator("[data-do=edit]").click(); await d.locator("#edit-title").fill(`Big pond ${size}`); await d.locator("[data-form=edit] .go").click(); await d.locator("h2", { hasText: `Big pond ${size}` }).waitFor();
      ok(`${size}: words stay words`, await p.locator("main img:not(.shots img, .mock img, .folk img), dialog img").count() === 0);
      await p.keyboard.press("Escape"); await p.waitForFunction(() => !document.querySelector("dialog[open]"));
      const play = p.locator("#games .n", { hasText: "Climbing" }); await play.locator("[data-k=keep]").click(); await play.locator("[data-k=polish]").click(); await play.locator("[data-k=polish][aria-pressed=true]").waitFor(); ok(`${size}: one vote`, await play.locator("[aria-pressed=true]").count() === 1);
      const found = p.locator("#wall .n"); await p.fill("#dq", "quack nothing"); await p.waitForFunction(() => !document.querySelector("#wall .n")); await p.fill("#dq", "DUCK #12"); await found.waitFor(); ok(`${size}: search finds the duck and keeps its place`, await found.count() === 1 && await p.evaluate(() => document.activeElement.id === "dq"));
      await (size === "phone" ? p.selectOption("#da", "toy") : p.click("[data-do=da][data-k=toy]")); await p.waitForFunction(() => document.querySelector("#da").value === "toy"); await found.locator(".t1").click(); await d.locator(".refs a").first().waitFor(); ok(`${size}: links to GitHub`, await d.locator(".refs a").count() === 2); await d.locator("[data-do=about]").click(); ok(`${size}: a new idea from it`, await p.inputValue("#idea-words") === "About Old duck: "); await p.click("[data-form=add] [data-do=add]"); await p.fill("#dq", "");
      await p.click("[data-do=f][data-k=b]"); await p.click("[data-do=f][data-k=all]"); await p.waitForTimeout(300); await p.reload(); await p.waitForSelector("#road"); await wide("board, full"); await shot("board2");
      const b2 = await knock(B); await p.goto(`${AT}/magic#${b2.t}`); await p.click("[data-do=in]"); await p.waitForSelector("#road"); ok(`${size}: another admin sees who starred`, await p.locator("#road .n", { hasText: `Big pond ${size}` }).getByText("★ Ann").count() === 1);
      const h = await knock(H); await p.goto(`${AT}/magic#${h.t}`); await p.click("[data-do=in]"); await p.locator("text=a helper").waitFor(); ok(`${size}: a helper sees no cake`, !/cake/i.test(await p.textContent("body"))); await p.locator("#road .t1").first().click(); await d.waitFor(); ok(`${size}: and no admin buttons`, await d.locator("[data-do=move],[data-do=gone],[data-do=hold]").count() === 0); await p.keyboard.press("Escape");
      await p.click("[data-do=out]"); await p.waitForSelector("#code"); ok(`${size}: no errors`, !er.length, er.join("; ")); await ctx.close();
    }
    await br.close();
  }
  let last; for (let i = 0; i < 40; i++) last = await web("in", { code: "NOPE" + i });
  ok("guessing codes gets shut", last.status === 429); ok("the button still works then", (await web("in", { ticket: (await knock(A)).t })).status === 200);
} catch (e) { bad++; console.error(e, out.slice(-3000)); } finally { try { process.kill(-server.pid); } catch {} }
console.log(bad ? `${bad} FAILED` : "ALL GOOD"); process.exit(bad ? 1 : 0);
