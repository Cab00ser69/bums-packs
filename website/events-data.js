/* New Year's Eve at mcbums.net: whose midnight it is, hour by hour, from 3 AM on December 31 to 4 AM on January 1, Mountain time.
   The same 26 places as in the game (GLITTERizer, bums-newyear, newyear.json). `node tests/events.mjs` checks every one against its real clock.
   [place, who else, time zone] */
const YEAR=2027, FIRST=Date.UTC(2026,11,31,10), HOUR=36e5, SHOW=100e3;
const MIDNIGHTS=[
 ['Kiritimati','','Pacific/Kiritimati'],
 ['Auckland','Samoa and Tonga','Pacific/Auckland'],
 ['Fiji','the Marshall Islands','Pacific/Fiji'],
 ['Sydney','Melbourne','Australia/Sydney'],
 ['Brisbane','Guam','Australia/Brisbane'],
 ['Tokyo','Seoul','Asia/Tokyo'],
 ['Manila','Singapore and Perth','Asia/Manila'],
 ['Bangkok','Jakarta and Hanoi','Asia/Bangkok'],
 ['Dhaka','Bhutan','Asia/Dhaka'],
 ['Karachi','the Maldives','Asia/Karachi'],
 ['Dubai','Mauritius','Asia/Dubai'],
 ['Istanbul','Nairobi','Europe/Istanbul'],
 ['Athens','Cairo and Cape Town','Europe/Athens'],
 ['Madrid','Paris, Berlin and Rome','Europe/Madrid'],
 ['London','Lisbon and Reykjavik','Europe/London'],
 ['Cabo Verde','the Azores','Atlantic/Cape_Verde'],
 ['Nuuk','','America/Nuuk'],
 ['Rio','Buenos Aires','America/Sao_Paulo'],
 ['San Juan','Halifax','America/Puerto_Rico'],
 ['New York','Toronto and Lima','America/New_York'],
 ['Chicago','Dallas and Mexico City','America/Chicago'],
 ['Denver','Calgary and Phoenix','America/Denver'],
 ['Los Angeles','Seattle and Vancouver','America/Los_Angeles'],
 ['Anchorage','','America/Anchorage'],
 ['Honolulu','','Pacific/Honolulu'],
 ['Pago Pago','','Pacific/Pago_Pago']
].map(([name,also,zone],i)=>({name,also,zone,at:FIRST+i*HOUR}));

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
