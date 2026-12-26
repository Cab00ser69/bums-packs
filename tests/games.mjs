// Does every tile on the arcade wall have a card, and every card a tile? node tests/games.mjs
import {readFileSync} from 'node:fs';
const web=new URL('../website/',import.meta.url), read=f=>readFileSync(new URL(f,web),'utf8');
const GAMES=new Function(read('games-data.js')+';return GAMES')(), page=read('index.html');
const tiles=[...page.matchAll(/data-g="([^"]+)"/g)].map(m=>m[1]), count=+page.match(/class="count"><b>(\d+)/)[1], bad=[];
if(new Set(tiles).size!==tiles.length)bad.push('a tile is there twice');
if(tiles.length!==count)bad.push(`the page says ${count} games, but there are ${tiles.length} tiles`);
for(const t of tiles)if(!GAMES[t])bad.push(`${t}: no card in games-data.js`);
for(const [id,g] of Object.entries(GAMES)){
  if(!tiles.includes(id))bad.push(`${id}: no tile in index.html`);
  if(page.includes(`id="${id}"`))bad.push(`${id}: the page already uses that id for something else`);
  if(g.length!==5||!g[0].startsWith('/')||!g[1]||g[3].length!==3)bad.push(`${id}: needs a command, for how many, how long, three steps and a line for on your own`);
}
console.log(bad.length?bad.join('\n'):`All ${count} games have their card.`); process.exit(bad.length?1:0);
