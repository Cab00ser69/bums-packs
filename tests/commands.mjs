// Which holiday lines does the commands page show on which day? node tests/commands.mjs
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../website/'+f,import.meta.url),'utf8');
const code=read('commands.html').match(/const day=[\s\S]*?SECTIONS\.splice\(.*\n/)[0], bad=[];
const shown=when=>new Function('Date',read('commands-data.js')+';'+code+';return SECTIONS')(class extends Date{constructor(){super(when)}});
const want={'2026-12-29T19:00Z':'/tree /santa /sleigh /capsule /newyear','2026-12-31T06:59Z':'/tree /santa /sleigh /capsule /newyear','2026-12-31T07:01Z':'/tree /santa /capsule /newyear',
  '2027-01-02T07:01Z':'/tree /santa /capsule','2027-01-06T07:01Z':'/tree /santa','2027-01-07T07:01Z':'','2027-07-04T12:00Z':'','2027-12-02T12:00Z':'/santa'};
const all=shown('2026-12-29T19:00Z').length;
for(const [when,cmds] of Object.entries(want)){
  const s=shown(when), h=s.find(x=>x.id=='holidays'), got=h?h.cmds.map(c=>c[0]).join(' '):'';
  if(got!==cmds)bad.push(`${when}: shows "${got}", should be "${cmds}"`);
  if(s.length!==(cmds?all:all-1))bad.push(`${when}: ${s.length} sections`);
}
console.log(bad.length?bad.join('\n'):'The holiday lines come and go on their days.'); process.exit(bad.length?1:0);
