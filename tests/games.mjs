// Is every game on the front page's list complete? node tests/games.mjs
import {readFileSync,existsSync} from 'node:fs';
const web=new URL('../website/',import.meta.url), read=f=>readFileSync(new URL(f,web),'utf8');
const [GAMES,KINDS]=new Function(read('games-data.js')+';return [GAMES,KINDS]')(), page=read('index.html'), bad=[];
const ids=Object.keys(GAMES), count=+page.match(/class="count"><b>(\d+)/)[1], logos=readFileSync(new URL('games.png',web)).readUInt32BE(16)/32, seen={};
if(ids.length!==count)bad.push(`the page says ${count} games, but there are ${ids.length} in games-data.js`);
if(ids.length!==logos)bad.push(`games.png has ${logos} logos for ${ids.length} games`);
for(const w of (page+read('commands.html')).matchAll(/games\.png\?(\d+)\)[^}]*?0\/(\d+)px (\d+)px/g))if(+w[2]!==logos*w[3]||+w[1]!==logos)bad.push(`games.png?${w[1]} is ${w[2]}px wide there, it should be ?${logos} and ${logos*w[3]}px`);
for(const [id,g] of Object.entries(GAMES)){
  const no=m=>bad.push(`${id}: ${m}`);
  if(page.includes(`id="${id}"`))no('the page already uses that id for something else');
  if(!g.name||!g.joke||!/^#[0-9a-f]{6}$/.test(g.color))no('needs a name, a joke and a color');
  if(!KINDS[g.kind])no(`"${g.kind}" is no kind`);
  if(!(g.icon>=0&&g.icon<logos))no('its logo is not in games.png'); else if(seen[g.icon])no(`same logo as ${seen[g.icon]}`);
  seen[g.icon]=id;
  if(!g.join?.startsWith('/')||!/^\d/.test(g.who)||typeof g.time!=='string'||typeof g.solo!=='string'||g.how?.length!==3)no('needs a command, for how many, how long, three steps and a line for on your own');
  if(g.played!==null&&!(Number.isInteger(g.played)&&g.played>=0))no('played is a whole number, 0 if nobody did yet, or null if nobody counts it');
  if(g.kind==='pop'&&g.played!==null)no('pop-up games write no rounds, so played is null');
  if(g.pic&&(!g.pic[1]||!existsSync(new URL(g.pic[0],web))))no('its picture or the words for it are missing');
}
const by=ids.sort((a,b)=>(GAMES[b].played??-1)-(GAMES[a].played??-1));
for(const id of by.slice(0,6))if(!GAMES[id].pic)bad.push(`${id} is one of the six most played, but has no picture for the top`);
console.log(bad.length?bad.join('\n'):`All ${count} games are complete.`); process.exit(bad.length?1:0);
