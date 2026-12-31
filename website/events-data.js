/* New Year's Eve at mcbums.net: whose midnight it is, hour by hour, from 3 AM on December 31 to 4 AM on January 1, Mountain time.
   The same 26 places as in the game (GLITTERizer, bums-newyear, newyear.json). `node tests/events.mjs` checks every one against its real clock.
   [place, who else, time zone, whose flags go up]. Friends' countries (Cab, Dec 31): only the country, never who or how many. */
const YEAR=2027, FIRST=Date.UTC(2026,11,31,10), HOUR=36e5, SHOW=100e3;
const MIDNIGHTS=[
 ['Kiritimati','','Pacific/Kiritimati'],
 ['Auckland','Samoa and Tonga','Pacific/Auckland'],
 ['Fiji','the Marshall Islands','Pacific/Fiji'],
 ['Australia','Sydney and Melbourne','Australia/Sydney','australia'],
 ['Brisbane','Guam','Australia/Brisbane','australia'],
 ['Tokyo','Seoul','Asia/Tokyo'],
 ['Manila','Singapore and Perth','Asia/Manila'],
 ['Bangkok','Jakarta and Hanoi','Asia/Bangkok'],
 ['Dhaka','Bhutan','Asia/Dhaka'],
 ['Karachi','the Maldives','Asia/Karachi'],
 ['Georgia','Dubai and Mauritius','Asia/Tbilisi','georgia'],
 ['Istanbul','Nairobi','Europe/Istanbul'],
 ['Athens','Cairo and Cape Town','Europe/Athens'],
 ['Madrid','Paris, Berlin and Rome','Europe/Madrid'],
 ['Scotland','all of the UK and Portugal','Europe/London','scotland uk'],
 ['Cabo Verde','the Azores','Atlantic/Cape_Verde'],
 ['Nuuk','','America/Nuuk'],
 ['Rio','Buenos Aires','America/Sao_Paulo'],
 ['San Juan','Halifax','America/Puerto_Rico'],
 ['New York','America’s east and Toronto','America/New_York','america'],
 ['Chicago','Texas and Mexico City','America/Chicago','america'],
 ['Denver','America’s mountains','America/Denver','america'],
 ['Los Angeles','America’s west coast','America/Los_Angeles','america'],
 ['Anchorage','','America/Anchorage','america'],
 ['Honolulu','','Pacific/Honolulu','america'],
 ['Pago Pago','','Pacific/Pago_Pago']
].map(([name,also,zone,flags],i)=>({name,also,zone,flags:flags?flags.split(' '):[],at:FIRST+i*HOUR}));

/* what's happening at that moment: the show that's on, the next one, or nothing any more */
function newYear(now=Date.now()){
  const on=MIDNIGHTS.find(m=>now>=m.at&&now<m.at+SHOW), next=MIDNIGHTS.find(m=>m.at>now);
  return {on,next,over:!on&&!next};
}
/* 2:03:09, or "1 day, 4 hours" when it's far away */
function until(ms){
  const s=Math.max(0,Math.ceil(ms/1000)), h=s/3600|0, p=n=>String(n).padStart(2,'0');
  if(h>=24){const d=h/24|0,r=h%24;return d+(d===1?' day':' days')+(r?`, ${r} ${r===1?'hour':'hours'}`:'')}
  return h?`${h}:${p((s/60|0)%60)}:${p(s%60)}`:`${s/60|0}:${p(s%60)}`;
}

/* the flags as 30 by 18 sparks, the same as in the game's newyear.json: a letter is a color */
const FLAGS={
 australia:{b:'#2450e0',r:'#ff2b3c',w:'#ffffff',art:`
rrwbbbwrwbbbwrrbbbbbbbbbbbbbbb
wwrwwbwrwbwwrwwbbbbbbbbbbbbbbb
bbwrrwwrwwrrwbbbbbbbbbwbbbbbbb
wwwwwwwrwwwwwwwbbbbbbwwwbbbbbb
rrrrrrrrrrrrrrrbbbbbbbwbbbbbbb
wwwwwwwrwwwwwwwbbbbbbbbbbbbbbb
bbwrrwwrwwrrwbbbbbbbbbbbbbwbbb
wwrwwbwrwbwwrwwbbbwbbbbbbwwwbb
rrwbbbwrwbbbwrrbbwwwbbbbbbwbbb
bbbbbbbbbbbbbbbbbbwbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbwbbbbb
bbbbbbbwbbbbbbbbbbbbbbbbbbbbbb
bbbbbbwwwbbbbbbbbbbbbbbbbbbbbb
bbbbbwwwwwbbbbbbbbbbbbwbbbbbbb
bbbbbbwwwbbbbbbbbbbbbwwwbbbbbb
bbbbbbbwbbbbbbbbbbbbbbwbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
bbbbbbbbbbbbbbbbbbbbbbbbbbbbbb`.trim().split('\n')},
 georgia:{r:'#ff2b2b',w:'#ffffff',art:`
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwrrrrrwwwwrrrrwwwwrrrrrwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwrrrrrwwwwrrrrwwwwrrrrrwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwrwwwwwwrrrrwwwwwwrwwwwww
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww`.trim().split('\n')},
 scotland:{b:'#1f7bff',w:'#ffffff',art:`
wwwwbbbbbbbbbbbbbbbbbbbbbbwwww
wwwwwwbbbbbbbbbbbbbbbbbbwwwwww
bwwwwwwwbbbbbbbbbbbbbbwwwwwwwb
bbwwwwwwwbbbbbbbbbbbbwwwwwwwbb
bbbbwwwwwwwbbbbbbbbwwwwwwwbbbb
bbbbbbwwwwwwwbbbbwwwwwwwbbbbbb
bbbbbbbwwwwwwwbbwwwwwwwbbbbbbb
bbbbbbbbbwwwwwwwwwwwwbbbbbbbbb
bbbbbbbbbbbwwwwwwwwbbbbbbbbbbb
bbbbbbbbbbbwwwwwwwwbbbbbbbbbbb
bbbbbbbbbwwwwwwwwwwwwbbbbbbbbb
bbbbbbbwwwwwwwbbwwwwwwwbbbbbbb
bbbbbbwwwwwwwbbbbwwwwwwwbbbbbb
bbbbwwwwwwwbbbbbbbbwwwwwwwbbbb
bbwwwwwwwbbbbbbbbbbbbwwwwwwwbb
bwwwwwwwbbbbbbbbbbbbbbwwwwwwwb
wwwwwwbbbbbbbbbbbbbbbbbbwwwwww
wwwwbbbbbbbbbbbbbbbbbbbbbbwwww`.trim().split('\n')},
 uk:{b:'#2450e0',r:'#ff2b3c',w:'#ffffff',art:`
rrwwwbbbbbbbwrrrrwbbbbbbbwwwrr
wrrrwwbbbbbbwrrrrwbbbbbbwwrrrw
wwwrrrwwbbbbwrrrrwbbbbwwrrrwww
bbwwrrrwwwbbwrrrrwbbwwwrrrwwbb
bbbbwwrrrwwbwrrrrwbwwrrrwwbbbb
bbbbbwwwrrrwwrrrrwwrrrwwwbbbbb
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
wwwwwwwwwwwwwrrrrwwwwwwwwwwwww
bbbbbwwwrrrwwrrrrwwrrrwwwbbbbb
bbbbwwrrrwwbwrrrrwbwwrrrwwbbbb
bbwwrrrwwwbbwrrrrwbbwwwrrrwwbb
wwwrrrwwbbbbwrrrrwbbbbwwrrrwww
wrrrwwbbbbbbwrrrrwbbbbbbwwrrrw
rrwwwbbbbbbbwrrrrwbbbbbbbwwwrr`.trim().split('\n')},
 america:{b:'#2f55e6',r:'#ff2b3c',w:'#ffffff',art:`
bbbbbbbbbbbbbrrrrrrrrrrrrrrrrr
bwbwbwbwbwbwbrrrrrrrrrrrrrrrrr
bbbbbbbbbbbbbwwwwwwwwwwwwwwwww
bbwbwbwbwbwbbwwwwwwwwwwwwwwwww
bbbbbbbbbbbbbrrrrrrrrrrrrrrrrr
bwbwbwbwbwbwbrrrrrrrrrrrrrrrrr
bbbbbbbbbbbbbwwwwwwwwwwwwwwwww
bbwbwbwbwbwbbwwwwwwwwwwwwwwwww
bbbbbbbbbbbbbrrrrrrrrrrrrrrrrr
bwbwbwbwbwbwbrrrrrrrrrrrrrrrrr
wwwwwwwwwwwwwwwwwwwwwwwwwwwwww
wwwwwwwwwwwwwwwwwwwwwwwwwwwwww
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
wwwwwwwwwwwwwwwwwwwwwwwwwwwwww
wwwwwwwwwwwwwwwwwwwwwwwwwwwwww
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr
rrrrrrrrrrrrrrrrrrrrrrrrrrrrrr`.trim().split('\n')}
};
