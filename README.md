# bums-packs

MC BUMS server resource packs: textures and sounds only.

Each release holds one pack zip that the MC BUMS server's build makes. The server sends players this link and the pack's SHA-1.

## The mcbums.net page

`website/` is the page at https://mcbums.net: one `index.html`, its pictures and its fonts, with no build step. Cloudflare Pages publishes that folder whenever `main` changes. This repository is public, so keep players' names and anything private out of it.

`website/packs/` holds the optional packs for players (Feather, Feather Build, Dream, Dream Build), each for Lunar and CurseForge. Keep the file names when you update one: links in Discord use them. These are not the server's resource pack. Cloudflare Pages takes files up to 25 MiB.
