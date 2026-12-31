// Is it really midnight there? Checks the 26 places of the New Year's party, and what the page says before, during and after. node tests/events.mjs
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../website/'+f,import.meta.url),'utf8');
const {MIDNIGHTS,newYear,until,FIRST,FLAGS}=new Function(read('events-data.js')+';return {MIDNIGHTS,newYear,until,FIRST,FLAGS}')(), bad=[];
if(MIDNIGHTS.length!==26)bad.push(MIDNIGHTS.length+' places, not 26');
for(const m of MIDNIGHTS){
  const s=new Intl.DateTimeFormat('en-US',{timeZone:m.zone,dateStyle:'short',timeStyle:'medium',hourCycle:'h23'}).format(m.at);
  if(!/^1\/1\/27, 00:00:00$/.test(s))bad.push(`${m.name}: it's ${s} there, not midnight`);
}
for(const m of MIDNIGHTS)for(const f of m.flags)if(!FLAGS[f])bad.push(`${m.name}: no flag ${f}`);
for(const [n,f] of Object.entries(FLAGS))if(f.art.length!==18||f.art.some(r=>r.length!==30||[...r].some(c=>!f[c])))bad.push(`flag ${n} isn't 30 by 18 sparks`);
const is=(when,what)=>{const p=newYear(Date.parse(when)),got=p.on?'on '+p.on.name:p.over?'over':'next '+p.next.name;if(got!==what)bad.push(`${when}: ${got}, should be ${what}`)};
is('2026-12-31T09:59:59Z','next Kiritimati'); is('2026-12-31T10:00:00Z','on Kiritimati'); is('2026-12-31T10:05:00Z','next Auckland');
is('2027-01-01T06:59:00Z','next Denver'); is('2027-01-01T11:00:30Z','on Pago Pago'); is('2027-01-01T11:10:00Z','over');
for(const [ms,w] of [[9e3,'0:09'],[754e3,'12:34'],[3723e3,'1:02:03'],[86400e3,'1 day'],[90000e3,'1 day, 1 hour']])if(until(ms)!==w)bad.push(`${ms} ms reads ${until(ms)}`);
const link=/href="\/?events"/;
for(const f of ['index','events','commands','lore','pets','pick','android','magic'])if(!link.test(read(f+'.html').match(/<nav class="nav"[\s\S]*?<\/nav>/)[0]))bad.push(f+'.html: no Events in the bar');
console.log(bad.length?bad.join('\n'):'26 real midnights, and every page leads there.'); process.exit(bad.length?1:0);
