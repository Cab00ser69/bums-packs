// Browsers keep our .js and .css files for four hours, so a new page could run with an old file. Each one is asked for with a number made from what's in it.
// node tests/fresh.mjs        says which number is out of date
// node tests/fresh.mjs fix    writes the right ones
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const web=new URL('../website/',import.meta.url), fix=process.argv[2]==='fix', bad=[];
for(const f of readdirSync(web).filter(f=>f.endsWith('.html')&&f!=='magic.html')){ // magic.html counts by hand
  const was=readFileSync(new URL(f,web),'utf8');
  const now=was.replace(/((?:<script[^>]*\ssrc|<link rel="stylesheet" href)=")([\w-]+\.(?:js|css))(?:\?\w*)?"/g,(all,a,file)=>{
    const right=`${a}${file}?${createHash('sha256').update(readFileSync(new URL(file,web))).digest('hex').slice(0,8)}"`;
    if(right!==all)bad.push(`${f}: ${file} has changed`); return right});
  if(fix&&now!==was)writeFileSync(new URL(f,web),now);
}
console.log(!bad.length?'Every page asks for its newest files.':fix?`Fixed. ${bad.join(', ')}`:`${bad.join('\n')}\nRun: node tests/fresh.mjs fix`); process.exit(bad.length&&!fix?1:0);
