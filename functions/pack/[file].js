// https://mcbums.net/pack/<sha1>.zip: the game server's own resource pack, always at this one https address.
// Nothing is uploaded here. The server makes the pack at each start; the first time somebody asks for a new one, it's fetched from
// the server through its tunnel, and Cloudflare keeps a copy. The game checks the SHA-1 itself. See README.md.
const SERVER = "http://edu-nouveau.tun.ply.gg:14104";

const no = (status, why) => new Response(why + "\n", { status, headers: { "cache-control": "no-store" } });

export async function onRequest({ request, params, env, waitUntil }) {
  if (request.method !== "GET") return no(405, "Only GET works here.");
  const name = /^([0-9a-f]{40})\.zip$/.exec(params.file);
  if (!name) return no(404, "No such pack.");

  // the query is left out, so nobody can make us fetch the same pack again and again
  const key = new URL(`/pack/${name[0]}`, request.url).href;
  const kept = await caches.default.match(key);
  if (kept) return kept;

  // none of the player's headers go along: the game sends their name and id with a pack request
  let pack;
  try {
    pack = await fetch(`${env.PACK_SERVER || SERVER}/eu.pb4.polymer.autohost/polymer/resources+${name[0]}`);
  } catch {
    return no(502, "The game server can't be reached right now.");
  }
  if (pack.status !== 200 || pack.headers.get("content-type") !== "application/zip") {
    await pack.body?.cancel();
    return pack.status >= 500 ? no(502, "The game server can't be reached right now.") : no(404, "No such pack.");
  }

  const size = pack.headers.get("content-length");
  const headers = { "content-type": "application/zip", "cache-control": "public, max-age=2592000, immutable" };
  if (size) headers["content-length"] = size;
  const [theirs, ours] = pack.body.tee();
  if (size) waitUntil(keep(key, ours, headers, Number(size)));
  else await ours.cancel();
  return new Response(theirs, { headers });
}

// Only a whole pack is kept: a download that broke off halfway would otherwise be handed to everybody for a month.
async function keep(key, body, headers, size) {
  try {
    const all = await new Response(body).arrayBuffer();
    if (all.byteLength === size) await caches.default.put(key, new Response(all, { headers }));
  } catch {
    // the next one who asks gets it from the server again
  }
}
