// Does the weekly race's countdown end on Monday, 0:00 in Denver, also when the clocks change? node tests/speedrun.mjs
import {readFileSync} from 'node:fs';
const page=readFileSync(new URL('../website/index.html',import.meta.url),'utf8'), bad=[];
const [newLand,howLong]=new Function(page.match(/const newLand=.*\nconst howLong=.*\n/)[0]+'return [newLand,howLong]')();
const want={'2027-01-02T12:00:00Z':'2027-01-04T07:00:00Z','2027-01-04T06:59:59.900Z':'2027-01-04T07:00:00Z','2027-01-04T07:00:00Z':'2027-01-11T07:00:00Z',
  '2027-03-13T20:00:00Z':'2027-03-15T06:00:00Z','2027-11-06T20:00:00Z':'2027-11-08T07:00:00Z','2027-07-01T00:00:00Z':'2027-07-05T06:00:00Z'};
for(const [now,end] of Object.entries(want)){const got=newLand(Date.parse(now));if(got!==Date.parse(end))bad.push(`${now}: new land at ${new Date(got).toISOString()}, should be ${end}`)}
for(const [min,say] of [[3120,'2 days 4 hours'],[1441,'1 day'],[1500,'1 day 1 hour'],[61,'1 hour 1 minute'],[1,'1 minute']])if(howLong(min*6e4)!==say)bad.push(`${min} minutes reads "${howLong(min*6e4)}", should be "${say}"`);
console.log(bad.length?bad.join('\n'):'New land comes on Monday, 0:00 in Denver.'); process.exit(bad.length?1:0);
