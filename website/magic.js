// https://mcbums.net/magic: come in from the game, then the planning board. What a person may see or do is decided in functions/api, not here.
{
const $=s=>document.querySelector(s),view=$('#view'),one=$('#one');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STAGES={idea:'💡 Idea',talk:'⏳ Time to talk',making:'🍳 Being made',testing:'🧪 Try it',live:'✅ Live',later:'😴 Resting'};
const LANES=[['talk','#ffd84d','Nothing is waiting for a talk.'],['making','#ffb072','The stove is empty.'],['testing','#86d5ff','Nothing to try right now.'],['live','#8fe39c','Nothing yet.']];
const NEXT={idea:[['talk','Let\'s do it']],talk:[['making','Start making it'],['idea','Back to the ideas']],making:[['later','Let it rest']],testing:[['making','Needs more work']],live:[],later:[['idea','Wake it up']]};
const FORONE={idea:[['making','Let\'s do it'],['later','Let it rest']],making:NEXT.making,testing:NEXT.testing,live:NEXT.live,later:NEXT.later};
const SHOTS=[['reaper','Something big? The Reaper comes himself.'],['ring','A ring of souls, monsters only.'],['cat','Never a cat.']];
const VOTES={keep:['💛','Keep'],polish:['🔧','Polish'],retire:['🔎','Under review']},SIZE={q:'Quick win',s:'Swarm',b:'Big'};
// the shelves of everything that's finished
const SHELF={game:'🎮 Games',toy:'🧸 Silly toys',pet:'🐾 Pets',kind:'💛 Friends',town:'🏘️ Town',palace:'🏨 Palace',isle:'🏝️ Islands and bases',look:'🎩 Looks',coin:'🪙 Coins, shop, casino',gear:'⛏️ Gear and storage',train:'🚂 Trains',time:'🎄 Seasons and nights',guide:'🧭 Finding your way',smooth:'🔧 Smoother and safer',web:'🌐 Website',r5:'📦 r5 days',new:'✨ From this board'};
const HUB='https://github.com/Cab00ser69/',REPO={'':'GLITTERizer',S:'BMC6-Server',W:'bums-packs'},PAGE=24;
const HUE=['#ffd84d,#6b5200','#ff9ec4,#7a1f4c','#8fe39c,#1a5c33','#86d5ff,#12507a','#ffb072,#7d3a0c','#c9b0ff,#4a329c','#ff9a8d,#86291f','#7fe5d6,#0c5a52'];
const hue=i=>`--n:light-dark(${HUE[i%HUE.length]})`;
let data=null,ticket='',hello='',oops='',f='all',g='all',adding='',editing=false,shown=0,sure='',order=[],since=0;
let hi=true;try{hi=!localStorage.getItem('magic-hello')}catch{}
let shelf=null,da='all',ds='new',dq='',dn=PAGE;
const text={},val=id=>esc(text[id]||'');
const when=t=>new Date(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const dated=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',...(new Date(t).getFullYear()!=new Date().getFullYear()&&{year:'numeric'})}),tag=i=>`<time class="dt" datetime="${new Date(i.kind=='done'?i.at:i.changed).toISOString().slice(0,10)}">📅 ${dated(i.kind=='done'?i.at:i.changed)}</time>`;
const names=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1);
let timer;const say=t=>{const e=$('#say');e.textContent=t;try{e.hidePopover();e.showPopover()}catch{}e.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>{e.classList.remove('on');try{e.hidePopover()}catch{}},3500)};

const ask=async(what,body)=>{
 let r;try{r=await fetch('/api/'+what,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})}catch{return{status:0,no:'No answer. Are you online?'}}
 let o={};try{o=await r.json()}catch{}
 return r.ok?{status:r.status,o}:{status:r.status,no:o.no||'Something broke. Please try again in a minute.'}};

// ---- reading the board ----
const boss=()=>data.you.role=='admin',stars=i=>i.marks.filter(m=>m.mark=='star'),talked=i=>i.notes.filter(n=>n.kind=='note');
const fresh=i=>i.kind!='done'&&i.at>since&&i.by!=data.you.name||i.notes.some(n=>n.at>since&&!n.mine);
const mine=i=>i.marks.some(m=>m.mine)||i.notes.some(n=>n.mine&&n.kind=='note');
const ideas=()=>data.ideas.filter(i=>i.kind=='idea'),games=()=>data.ideas.filter(i=>i.kind=='game'),wishes=()=>data.ideas.filter(i=>i.kind=='wish'),at=s=>ideas().filter(i=>i.stage==s),picks=()=>ideas().filter(i=>i.pick&&['idea','talk'].includes(i.stage)).sort((a,b)=>a.picked-b.picked||a.id-b.id);
/** The board, with the finished things in it: their words were read once, their stars and comments come with every answer. */
const fit=o=>{if(!shelf)return o;const by=new Map(o.ideas.map(i=>[i.id,i])),on=new Map(shelf.map(({id,area,how,refs})=>[id,{area,how,refs}]));o.ideas=[...o.ideas.filter(i=>i.kind!='done').map(i=>({...i,...on.get(i.id)})),...shelf.filter(d=>d.kind=='done').map(d=>({bees:[],...d,notes:by.get(d.id)?.notes||[],marks:by.get(d.id)?.marks||[]}))];return o};
const fetchShelf=async()=>{const r=await ask('done');if(r.o){shelf=r.o.done;if(data){data=fit(data);draw()}}};
/** Most stars first, newest first. Only worked out when the page is opened, so nothing jumps away under your finger. */
const sort=()=>{order=[...data.ideas].sort((a,b)=>stars(b).length-stars(a).length||b.at-a.at||a.id-b.id).map(i=>i.id)};
const sorted=l=>l.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));

// ---- drawing ----
const starB=i=>{const m=i.marks.some(m=>m.mine),n=stars(i).length;return`<button class="star" data-do="star" data-id="${i.id}" aria-pressed="${m}" aria-label="Star ${esc(i.title)}"><i>${m?'★':'☆'}</i>${n||''}</button>`};
const sayB=i=>{const n=talked(i).length;return`<button class="say" data-do="open" data-id="${i.id}" data-k="say" aria-label="${n} comments on ${esc(i.title)}">💬 ${n||'Say something'}</button>`};
const who=i=>stars(i).length?`<span>★ ${esc(names(stars(i).map(m=>m.by)))}</span>`:'';
const tags=i=>tag(i)+(fresh(i)?'<span class="t new">New</span>':'')+(i.surprise?'<span class="t shh">Surprise</span>':'');
const state=i=>i.hold?`<span class="t wait">✋ ${esc(i.hold)} said wait</span>`:i.stage!='talk'?'':i.free?'<span class="t ok">Everybody had their say</span>':`<span class="t">Until ${when(i.until)}</span>`;
const title=i=>`<h3><button class="t1" data-do="open" data-id="${i.id}">${esc(i.title)}</button></h3>`;
/** A card's words may end with "📸 idea-name", also more than once: then /magic/idea-name.webp, one of our own pictures, hangs under them. "👉 /command" says how to see it in the game, "📍 bobs" puts the card in Bob's corner and "📍 big" into the big post at the top, where the oldest card leads. "📍 folk" is the one card under "Who's who in town". " ¶ " starts a new paragraph, and one that begins with "☐ Name: " gets a box to tick; a tick is kept as the comment "☑ Name". */
const ticked=(i,name)=>i.notes.filter(n=>n.kind=='note'&&(name?n.words=='☑ '+name:n.words.startsWith('☑ ')));
const para=(i,p)=>{const[,name,rest]=/^☐ ([^:]{1,60}): ([^]+)$/u.exec(p)||[];if(!name)return`<p>${esc(p)}</p>`;const l=ticked(i,name),on=l.some(n=>n.mine);return`<button class="tick" role="checkbox" aria-checked="${on}" data-do="tick" data-id="${i.id}" data-name="${esc(name)}"><i>${on?'☑':'☐'}</i><span><b>${esc(name)}:</b> ${esc(rest)}${l.length?` <small>👍 ${esc(names([...new Set(l.map(n=>n.by))]))}</small>`:''}</span></button>`};
const END=/(?:\s*(?:📸 idea-[a-z0-9-]{1,40}|📍 (?:bobs|big|folk)))+\s*$/u,ends=i=>END.exec(i.words)?.[0]||'',place=i=>i.kind=='idea'&&/📍 (bobs|big|folk)/u.exec(ends(i))?.[1]||'';
const told=i=>{const e=ends(i),[w,cmd]=i.words.slice(0,i.words.length-e.length).split(/\s*👉 (?=\/)/u),pics=[...e.matchAll(/📸 idea-([a-z0-9-]+)/gu)],note=i.stage=='testing'?'In the game now':place(i)=='big'?'From the little try-out place':place(i)?'Just an idea':'Mock-up, not built yet';
 return`${w.split(/\s*¶\s*/u).map(p=>para(i,p)).join('')}${cmd?`<p class="how1">👉 See it in the game: <code>${esc(cmd)}</code></p>`:''}${pics.length?`<div class="pics${pics.length>3?' many':''}">`:''}${pics.map((m,k)=>`<figure class="mock"><img src="/magic/idea-${m[1]}.webp" width="960" height="540" loading="lazy" alt="${pics.length>3?`Picture ${k+1}`:note}: ${esc(i.title)}"><figcaption>${pics.length>3?`Picture ${k+1}`:note+(pics.length>1?`, picture ${k+1}`:'')}</figcaption></figure>`).join('')}${pics.length?'</div>':''}`};
const card=i=>`<article class="n" style="${hue(i.id)}"><header>${title(i)}${starB(i)}</header>${told(i)}<div class="m">${tags(i)}<span class="t">${SIZE[i.size]}</span>${who(i)}${sayB(i)}</div></article>`;
const wish=i=>`<article class="n" style="${hue(i.id)}"><header>${title(i)}${starB(i)}</header><p>${esc(i.words)}</p><div class="m">${tags(i)}<span class="t">${STAGES[i.stage]}</span>${who(i)}${sayB(i)}</div></article>`;
const pick=i=>{const yes=i.marks.some(m=>m.mine);return`<article class="n" style="${hue(i.id)}"><header>${title(i)}</header>${told(i)}<p class="why"><b>Why I'd pick it:</b> ${esc(i.pick)}</p><div class="m">${tags(i)}<span class="t">${SIZE[i.size]}</span>${state(i)}${stars(i).length?`<span>👍 ${esc(names(stars(i).map(m=>m.by)))}</span>`:''}</div><div class="row two"><button data-do="${yes?'star':'yes'}" data-id="${i.id}" aria-pressed="${yes}" aria-label="Yes, please: ${esc(i.title)}">${yes?'👍 You said yes':'👍 Yes, please'}</button><button data-do="open" data-id="${i.id}" data-k="change" aria-label="Change something about ${esc(i.title)}">✏️ Change it${talked(i).length?` (${talked(i).length} 💬)`:''}</button></div></article>`};
// Bob's corner: whoever builds there says yes, says what to change, or keeps it for themselves
const MINE="🙋 I'd love to do this one myself.",keeps=i=>i.notes.filter(n=>n.kind=='note'&&n.words==MINE);
const bobs=(i,lead)=>{const built=i.stage=='testing',yes=i.marks.some(m=>m.mine),me=keeps(i).find(n=>n.mine),l=talked(i).length-keeps(i).length-ticked(i).length;return`<article class="n${lead===true?' lead1':''}" style="${hue(i.id)}"><header>${title(i)}</header>${told(i)}<div class="m">${tags(i)}${['idea','talk'].includes(i.stage)?'':`<span class="t">${STAGES[i.stage]}</span>`}${stars(i).length?`<span>👍 ${esc(names(stars(i).map(m=>m.by)))}</span>`:''}${keeps(i).length?`<span>🙋 ${esc(names(keeps(i).map(n=>n.by)))}</span>`:''}</div><div class="row two"><button data-do="${yes||built||!boss()?'star':'yes'}" data-id="${i.id}" aria-pressed="${yes}" aria-label="${built?'Love it':'Yes, please'}: ${esc(i.title)}">${built?yes?'💛 You love it':'💛 Love it':yes?'👍 You said yes':'👍 Yes, please'}</button><button data-do="open" data-id="${i.id}" data-k="change" aria-label="Change something about ${esc(i.title)}">✏️ Change it${l?` 💬${l}`:''}</button>${boss()&&!built&&place(i)=='bobs'?`<button class="wide" data-do="mine" data-id="${i.id}" aria-pressed="${!!me}" aria-label="I'd love to do this one myself: ${esc(i.title)}">${me?'🙋 This one is yours':"🙋 I'd love to do this myself"}</button>`:''}</div></article>`};
const corner=p=>ideas().filter(i=>place(i)==p&&i.stage!='live').sort((a,b)=>a.id-b.id);
// Who's who in town: everybody from lore-data.js, with moods to tick. All of it is kept as comments on one card: "☑ Bob: 🤪 Sillier", or "Bob: ..." in somebody's own words
const MOODS=['🤗 Kinder','🤪 Sillier','🎩 Fancier','😤 Grumpier','😎 Bolder','🙈 Shyer'],BARS=PLACES.find(p=>p[0]=='casino')[4];
const TOWN=[['bar','🍹 Bob, Barb and the bars',[...STARS.slice(0,2),...BOBS,...BARS]],['farm','🌾 The farm and out and about',[STARS[2],...PLACES.find(p=>p[0]=='outside')[4]]],['police','🚓 The police',POLICE],...PLACES.filter(p=>!['casino','outside'].includes(p[0])).map(p=>[p[0],{palace:'🏨 ',fork:'🍽️ ',shops:'🛍️ ',aquarium:'🐠 ',bigtop:'🎪 '}[p[0]]+p[1],p[4]])];
let tw='bar';
const person=(i,[id,name,known,says])=>{const own=i.notes.filter(n=>n.kind=='note'&&n.words.startsWith(name+': ')),any=i.notes.some(n=>n.words.startsWith(`☑ ${name}: `));return`<article class="n folk" style="${hue(i.id+name.length)}"><header>${id=='randy'?'<b class="pic">🦝</b>':`<img class="pic" src="/lore/${id}.webp" width="84" height="172" loading="lazy" alt="">`}<div><h3>${esc(name)}</h3><p>${esc(known)}</p><p>“${esc(says)}”</p></div></header><div class="moods" role="group" aria-label="Make ${esc(name)} more like this">${MOODS.map(m=>{const l=ticked(i,`${name}: ${m}`),on=l.some(n=>n.mine);return`<button role="checkbox" aria-checked="${on}" data-do="tick" data-id="${i.id}" data-name="${esc(`${name}: ${m}`)}">${m}${l.length?` <small>${esc(names([...new Set(l.map(n=>n.by))]))}</small>`:''}</button>`}).join('')}</div>${own.map(n=>`<p class="own">💬 <b>${esc(n.by)}:</b> ${esc(n.words.slice(name.length+2))}</p>`).join('')}<button class="words" data-do="own" data-id="${i.id}" data-name="${esc(name)}" aria-label="Tell us about ${esc(name)} in your own words">✏️ ${own.length||any?'Say more':'In your own words'}</button></article>`};
const folk=i=>!i?'':`<section class="band" id="folk" style="--c:light-dark(#efe4ff,#2f1f4f)"><div class="w"><h2>🎭 ${esc(i.title)}</h2><div class="lead">${told(i)}</div>${bar('tw',tw,TOWN.map(([k,n])=>[k,n]))}<div class="g">${TOWN.find(t=>t[0]==tw)[2].map(p=>person(i,p)).join('')}</div></div></section>`;
const greet=()=>`<section class="band" id="hello" style="--c:light-dark(#ffe0ec,#4a1733)"><div class="w"><h2>👋 Hi ${esc(data.you.name)}! No homework here.</h2><p class="lead">This is where you can peek at what's done, what's cooking and what's still a dream. Say something whenever you feel like it. Just playing is perfect too.</p><div class="bar"><button data-do="jump" data-k="picks">🌟 Pick some magic</button><button data-do="jump" data-k="testing">🧪 See what's ready to try</button><button data-do="jump" data-k="games">🎮 Say which games you love</button><button data-do="jump" data-k="done">🏆 Look what we made</button><button class="go" data-do="hi">Got it!</button></div></div></section>`;
const small=i=>`<article class="n"><header>${title(i)}${starB(i)}</header><div class="m">${tags(i)}${state(i)}${who(i)}${sayB(i).replace(' Say something','')}</div></article>`;
const votes=i=>`<div class="votes">${Object.entries(VOTES).map(([k,[e,n]])=>{const l=i.marks.filter(m=>m.mark==k);return`<button data-do="vote" data-id="${i.id}" data-k="${k}" aria-pressed="${l.some(m=>m.mine)}" aria-label="${n} ${esc(i.title)}"><i>${e}</i>${n}<small>${esc(l.map(m=>m.by).join(', '))||'&nbsp;'}</small></button>`}).join('')}</div>`;
const game=i=>`<article class="n" style="${hue(i.id)}"><header>${title(i)}${sayB(i).replace(' Say something','')}</header>${i.at&&fresh(i)||i.surprise?`<div class="m" style="margin:0">${tags(i)}</div>`:''}<p>${esc(i.words)}</p>${votes(i)}</article>`;
const refs=i=>(i.refs||'').split(' ').filter(Boolean).map(r=>{const[,k,n]=/^([SW]?)(\d+)$/.exec(r);return`<a href="${HUB}${REPO[k]}/issues/${n}" target="_blank" rel="noopener noreferrer">#${n}</a>`}).join(' ');
const area=i=>i.area||'new';
const made=i=>`<article class="n" style="${hue(Object.keys(SHELF).indexOf(area(i)))}"><header>${title(i)}${starB(i)}</header><p>${esc(i.words)}</p>${i.how?`<p class="how1">👉 ${esc(i.how)}</p>`:''}<div class="m">${tags(i)}<span class="t">${SHELF[area(i)]}</span>${who(i)}${sayB(i).replace(' Say something','')}</div></article>`;
const finished=()=>[...data.ideas.filter(i=>i.kind=='done'),...at('live')];
const shelves=()=>[['all','Everything',finished().length],...Object.entries(SHELF).map(([k,n])=>[k,n,finished().filter(i=>area(i)==k).length])].filter(x=>x[2]);
const wall=()=>{const q=dq.toLowerCase().split(/\s+/).filter(Boolean),l=finished().filter(i=>{const t=`${i.title} ${i.words} ${i.how||''} ${(i.refs||'').split(' ').map(r=>'#'+r.replace(/\D/,'')).join(' ')}`.toLowerCase();return(da=='all'||area(i)==da)&&q.every(w=>t.includes(w))&&(ds=='new'||ds=='star'&&stars(i).length||ds=='talk'&&talked(i).length)}).sort((a,b)=>ds=='star'&&stars(b).length-stars(a).length||(b.kind=='done'?b.at:b.changed)-(a.kind=='done'?a.at:a.changed)||b.id-a.id);
 return`<p class="who" role="status">${l.length} ${l.length==1?'thing':'things'}</p><div class="g">${l.slice(0,dn).map(made).join('')||'<p>Nothing here. Try another word or shelf.</p>'}</div>${l.length>dn?`<div class="row more"><button class="go" data-do="more">Show more</button></div>`:''}`};
const fields=(k,i)=>{const v=n=>esc(text[`${k}-${n}`]??i?.[n]??''),z=text[k+'-size']??i?.size??'q';return`<label for="${k}-title">Name<input type="text" id="${k}-title" maxlength="80" required value="${v('title')}"></label><label for="${k}-words">${i?.kind=='game'||k=='game'?'What is it?':i?.kind=='wish'||k=='wish'?'Who is it for, and how should it feel?':'What happens, and why would we love it?'}<textarea id="${k}-words" maxlength="1500" required>${v('words')}</textarea></label>${i&&i.kind!='idea'||k!='idea'&&!i?'':`<label for="${k}-size">How big?<select id="${k}-size"><option value="q"${z=='q'?' selected':''}>Quick win</option><option value="s"${z=='s'?' selected':''}>Swarm: several small jobs</option><option value="b"${z=='b'?' selected':''}>Big: needs a plan first</option></select></label>`}`};
const bar=(d,now,l)=>`<div class="bar">${l.map(([k,n])=>`<button data-do="${d}" data-k="${k}" aria-pressed="${now==k}">${n}</button>`).join('')}</div>`;
const form=k=>adding!=k?'':`<form class="new" data-form="add" data-k="${k}">${fields(k)}<div class="row"><button class="go">Put it on the board</button><button type="button" data-do="add" data-k="">Never mind</button></div></form>`;

const board=()=>{
 const turn=at('talk').filter(i=>!mine(i)&&!i.pick&&!place(i)),top=picks().filter(i=>!place(i)),bar1=corner('bobs'),big=corner('big'),open=sorted(at('idea').filter(i=>!place(i)&&(!i.pick||f!='all')).filter(i=>f=='all'||f==i.size||f=='new'&&fresh(i)||f=='star'&&stars(i).length)),rest=at('later');
 const play=sorted(games().filter(i=>g=='all'||g=='mine'&&!i.marks.some(m=>m.mine)||g=='new'&&fresh(i)||g=='talk'&&(i.marks.some(m=>m.mark!='keep')||talked(i).length)));
 return`${hi?greet():''}${big.length?`<section class="band" id="big" style="--c:light-dark(#d9f4ff,#0f3144)"><div class="w"><h2>🫧 One big idea</h2><p class="lead">Nothing is decided yet. Say yes to the parts you love, and change the ones you'd do differently.</p><div class="g">${big.map((i,k)=>bobs(i,!k)).join('')}</div></div></section>`:''}${bar1.length?`<section class="band" id="bobs" style="--c:light-dark(#ffe3cf,#41210f)"><div class="w"><h2>🍹 Ideas for Bob's Bar</h2><p class="lead">The bar belongs to the friends who build it. These are only ideas, and nothing gets built there without a yes. Like it? Want it different? Rather do it yourself? All three are great answers.</p><div class="g">${bar1.map(bobs).join('')}</div></div></section>`:''}${folk(corner('folk')[0])}${top.length?`<section class="band" id="picks" style="--c:light-dark(#fff3c4,#3d3310)"><div class="w"><h2>🌟 Claude's picks</h2><p class="lead">What I'd do next. ${boss()?'One yes gets it going, and the others still get time to talk.':'Star it if you like it.'} Want it different? Say so. Don't like it? Say that too.</p><div class="g">${top.map(pick).join('')}</div></div></section>`:''}${turn.length?`<section class="band" id="turn" style="--c:light-dark(#ffe15a,#5c4a00)"><div class="w"><h2>⏳ Your word, please</h2><p class="lead">These start soon. Star it, or say what you'd change.</p><ul>${turn.map(i=>`<li><button data-do="open" data-id="${i.id}" data-k="turn">${esc(i.title)}</button></li>`).join('')}</ul></div></section>`:''}
 <section class="band" id="road" style="--c:light-dark(#e3f3ff,#10233f)"><div class="w"><h2>🗺️ The roadmap</h2><div class="road">${LANES.map(([k,c,no])=>{const l=at(k).sort((a,b)=>b.changed-a.changed||a.id-b.id),cut=k=='live'?5:l.length;return`<div class="lane" id="${k}" style="--l:${c}"><h3>${STAGES[k]}</h3>${l.slice(0,cut).map(small).join('')||`<p>${no}</p>`}${k=='live'?`<button data-do="jump" data-k="done">See everything we made</button>`:''}</div>`}).join('')}</div></div></section>
 <section class="band" id="ideas"><div class="w"><div class="top"><h2>💡 Big ideas</h2><button class="go" data-do="add" data-k="idea">Add an idea</button></div><p class="lead">For the whole server.</p>${form('idea')}
 ${bar('f',f,[['all','All'],['new','New for you'],['star','⭐ Starred'],['q','Quick wins'],['s','Swarms'],['b','Big ones']])}<div class="g">${open.map(card).join('')||'<p>Nothing here right now.</p>'}</div>
 ${rest.length?`<h2 style="font-size:28px;margin-top:40px">😴 Resting</h2><div class="g">${rest.map(card).join('')}</div>`:''}</div></section>
 <section class="band" id="done" style="--c:light-dark(#fff0d6,#2c2145)"><div class="w"><h2>🏆 Look what we made!</h2><p class="lead">Everything that's finished. Star your favorites, say what it still needs, or get a new idea from it.</p>
 <label for="dq" class="find">Find something<input type="search" id="dq" maxlength="60" placeholder="penguin, casino, bots..." value="${esc(dq)}"></label>
 <label for="da" class="find onphone">Shelf<select id="da">${shelves().map(([k,n,c])=>`<option value="${k}"${k==da?' selected':''}>${n} (${c})</option>`).join('')}</select></label><div class="onbig">${bar('da',da,shelves().map(([k,n,c])=>[k,`${n} <small>${c}</small>`]))}</div>${bar('ds',ds,[['new','Newest first'],['star','⭐ Starred'],['talk','💬 Talked about']])}
 <div id="wall">${shelf?wall():'<p class="lead">Carrying it all in...</p>'}</div></div></section>
 <section class="band" id="games" style="--c:light-dark(#e3dcff,#231c55)"><div class="w"><div class="top"><h2>🎮 Does it still spark?</h2>${boss()?'<button data-do="add" data-k="game">Add a game</button>':''}</div><p class="lead">🔎 Under review means "let's talk about this one". No button here ever removes a game.</p>${form('game')}
 ${bar('g',g,[['all','All'],['mine','Not voted yet'],['talk','Up for a talk'],['new','New for you']])}<div class="g s">${play.map(game).join('')||'<p>Nothing here right now.</p>'}</div></div></section>
 <section class="band" id="wishes" style="--c:light-dark(#ffe0ec,#4a1733)"><div class="w"><div class="top"><h2>🎁 Magic for one</h2><button data-do="add" data-k="wish">Add a wish</button></div><p class="lead">One thing for one friend. No waiting, just magic. Like this one:</p>${form('wish')}
 <blockquote>“I want a one hit sword. If I want it dead, it dies. No questions asked. Something about a DEATH SCYTHE, or something wickedly fun.”</blockquote><div class="shots">${SHOTS.map(([n,t])=>`<figure><img src="/magic/scythe-${n}.webp" width="720" height="474" loading="lazy" alt=""><figcaption>${t}</figcaption></figure>`).join('')}</div>
 ${wishes().length?`<div class="g">${sorted(wishes()).map(wish).join('')}</div>`:''}</div></section>
 <section class="band" id="how" style="--c:light-dark(#cdf3da,#0f3a26)"><div class="w"><h2>🌈 How it goes</h2><ul class="how"><li>⭐ Star what makes you smile, and say what you'd change.</li><li>⏳ “Let's do it” gives everybody time to talk first: three days, or one for a quick win. All of ${esc(names(data.admins))} starred it? Then it can start sooner.</li><li>✋ “Wait, let's talk” keeps it where it is until you're happy.</li><li>📊 We only count visits, stars and comments, so we know if this board is any help.</li><li>👋 Votes never take a game away by themselves. We talk first.</li></ul>
 <div class="row"><span>You're ${esc(data.you.name)}${boss()?'':', a helper'}.</span><button data-do="out">Sign out everywhere</button></div></div></section>`};

const STEP={'wait':'said: wait, let\'s talk','go on':'said: go on','making early':'started it early','for one':'made it magic for one','for everybody':'made it an idea for everybody'};
const sheet=i=>{const ed=boss()||i.by==data.you.name,n=i.id;
 return`<div class="d"><header><h2 id="one-h">${esc(i.title)}</h2><button data-do="shut" aria-label="Close">✕</button></header>
 ${editing?`<form data-form="edit" data-id="${n}">${fields('edit',i)}<div class="row"><button class="go">Save</button><button type="button" data-do="edit">Never mind</button></div></form>`
 :`${told(i)}${i.bees.length?`<ul class="bees">${i.bees.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:''}
 ${i.how?`<p>👉 ${esc(i.how)}</p>`:''}${i.refs?`<p class="refs">On GitHub, for whoever has a key there: ${refs(i)}</p>`:''}
 ${i.kind=='game'?votes(i):`<div class="row">${starB(i)}<span class="who">${stars(i).length?esc(names(stars(i).map(m=>m.by))):'No stars yet'}</span></div><div class="row">${i.kind=='done'?'':`<span class="t">${STAGES[i.stage]}</span>`}${state(i)}<span class="t">${i.kind=='done'?SHELF[area(i)]:i.kind=='wish'?'🎁 For one':SIZE[i.size]}</span>${i.surprise?'<span class="t shh">Surprise: only admins see it</span>':''}</div>
 ${i.stage=='live'?`<div class="row"><button class="go" data-do="about" data-id="${n}">💡 I have an idea for this</button></div>`:''}
 ${boss()&&i.kind!='done'?`<div class="row">${(i.kind=='wish'?FORONE:NEXT)[i.stage].map(([to,w],k)=>{const early=i.kind=='idea'&&to=='making'&&i.stage=='talk'&&!i.free,s=sure==to+n;return`<button class="${k||early||['making','testing'].includes(i.stage)?'':'go'}" data-do="move" data-id="${n}" data-to="${to}"${early?' data-early="1"':''}>${early?s?'Really start before the others spoke?':'Start early':w}</button>`}).join('')}${i.kind=='idea'&&['talk','making'].includes(i.stage)?`<button data-do="hold" data-id="${n}" data-on="${i.hold?'':1}">${i.hold?'Go on':'✋ Wait, let\'s talk'}</button>`:''}</div>${i.stage=='making'?'<p class="who">🧪 Once it\'s really in the game, Claude moves it to Ready to try.</p>':''}`:''}`}`}
 <h3>💬 Comments</h3><ul class="talk">${i.notes.map(c=>c.kind=='move'?`<li class="mv">${esc(c.by)} ${STEP[c.words]||`moved it to ${STAGES[c.words]||esc(c.words)}`}, ${when(c.at)}</li>`:`<li>${c.mine?`<button class="un" data-do="unsay" data-id="${c.id}">${sure=='un'+c.id?'Really?':'Take back'}</button>`:''}<b>${esc(c.by)}</b><time>${when(c.at)}</time><br>${esc(c.words)}</li>`).join('')||'<li class="mv">Nobody said anything yet.</li>'}</ul>
 <form data-form="note" data-id="${n}"><textarea id="note-${n}" maxlength="1500" required aria-label="Your comment" placeholder="Love it, change it, or no thanks?">${val('note-'+n)}</textarea><div class="row"><button class="go">Say it</button></div></form>
 ${editing||!ed?'':`<div class="row"><button data-do="edit">Change the words</button>${boss()?`${['idea','wish'].includes(i.kind)?`<button data-do="kind" data-id="${n}" data-to="${i.kind=='idea'?'wish':'idea'}">${i.kind=='idea'?'It\'s for one friend':'Good for everybody!'}</button>`:''}${i.kind!='game'?`<button data-do="surprise" data-id="${n}" data-on="${i.surprise?'':1}">${i.surprise?'Not a surprise any more':'Hide from helpers'}</button>`:''}<button data-do="gone" data-id="${n}">${sure=='gone'+n?'Really? Tap again':'Take it off the board'}</button>`:''}</div>`}</div>`};

const door=()=>`<section id="door">${hello?`<h2>Hi, ${esc(hello)}!</h2><button class="go" data-do="in">Come in</button>`
 :`<h2>Knock knock</h2><p>Type <code>/magic</code> in the game and click the button you get.</p><form data-form="code"><label for="code">Or type the code from the game<input type="text" id="code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH" value="${val('code')}"></label><div><button class="go">Knock</button></div></form>`}
 ${oops?`<p class="oops" role="alert">${esc(oops)}</p>`:''}</section>`;
const TILES=()=>[['big','🫧 One big idea',corner('big').length,'#a5e6ff'],['bobs','🍹 Ideas for Bob\'s Bar',corner('bobs').length,'#ffc59a'],['folk','🎭 Who\'s who in town',corner('folk').length&&TOWN.flatMap(t=>t[2]).length,'#d9c2ff'],['picks','🌟 Claude\'s picks',picks().length,'#ffe15a'],['making','🍳 Being made',at('making').length,'#ff9ec4'],['testing','🧪 Ready to try',at('testing').length,'#86d5ff'],['ideas','💡 Ideas, half planned',at('idea').length+at('talk').length,'#c9b0ff'],['done','🏆 Things we made',shelf?finished().length:'...','#ffb072'],['new','✨ New for you',data.ideas.filter(fresh).length,'#7ee29b']].filter(t=>!['picks','bobs','big','folk'].includes(t[0])||t[2]);

/** The same button again after everything was drawn anew. */
const again=e=>e?.id?'#'+CSS.escape(e.id):e?.dataset?.do?`[data-do="${e.dataset.do}"]${['id','k','to','name'].map(k=>e.dataset[k]===undefined?'':`[data-${k}="${CSS.escape(e.dataset[k])}"]`).join('')}`:'';
const draw=()=>{const a=document.activeElement,inside=one.contains(a),key=again(a),from=a?.selectionStart,up=one.scrollTop;
 $('#in').innerHTML=data?'':door();view.innerHTML=data?board():'';
 $('#tiles').innerHTML=data?TILES().map(([k,n,x,c])=>`<button style="--k:${c}" data-do="jump" data-k="${k}"><b>${x}</b>${n}</button>`).join(''):'';
 const i=data&&shown&&data.ideas.find(i=>i.id==shown);
 if(i){one.innerHTML=sheet(i);if(!one.open)one.showModal();else one.scrollTop=up}else{shown=0;if(one.open)one.close();one.innerHTML=''}
 const b=key&&(inside&&i?one:document).querySelector(key);if(b&&b!=document.activeElement){b.focus({preventScroll:true});try{b.setSelectionRange(from,from)}catch{}}};

// ---- doing things: one after the other, so quick fingers lose nothing ----
let line=Promise.resolve(),waiting=0;
const got=r=>{if(r.status==401){data=shelf=null;shown=0;hello='';oops=r.no;return}if(r.no){say(r.no);return}return true};
const send=(what,body,done)=>{waiting++;return line=line.then(async()=>{const r=await ask(what,body);waiting--;const ok=got(r);if(ok&&!waiting)data=fit(r.o);if(ok&&shelf?.some(d=>d.id==body.id)&&/^(edit|gone|surprise)$/.test(what))await fetchShelf();if(ok)done?.();if(!ok&&data&&!waiting){const b=await ask('board');if(b.o&&!waiting)data=fit(b.o)}draw()})};
const mark=(id,m)=>{const i=data.ideas.find(i=>i.id==id),old=i.marks.find(x=>x.mine)?.mark,now=old==m?null:m;
 i.marks=i.marks.filter(x=>!x.mine);if(now)i.marks.push({by:data.you.name,mark:now,mine:true});draw();send('mark',{id,mark:now})};
const come=async b=>{const r=await ask('in',b);if(r.no){oops=r.no;hello=ticket=''}else{data=fit(r.o);oops='';delete text.code;sort();fetchShelf()}draw()};
const twice=(k,then)=>{if(sure!=k){sure=k;draw();return}sure='';then()};
const clear=k=>{for(const n of['title','words','size'])delete text[`${k}-${n}`]};
const DO={
 in:()=>come({ticket}),
 jump:b=>{const k=b.dataset.k;if(k=='new'){f='new';g='new';draw()}$(k=='new'?'#ideas':$('#'+k)?'#'+k:'#ideas').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},
 hi:()=>{hi=false;try{localStorage.setItem('magic-hello',1)}catch{}draw();scrollTo({top:$('#view').offsetTop})},yes:b=>{const id=+b.dataset.id;send('yes',{id},()=>say('Yes! The others get their word, then it can start.'))},
 tick:b=>{const i=data.ideas.find(i=>i.id==b.dataset.id),name=b.dataset.name,n=ticked(i,name).find(n=>n.mine);n?send('unsay',{note:n.id}):send('note',{id:i.id,words:'☑ '+name},()=>say('Ticked! Mix in as many as you like.'))},
 mine:b=>{const i=data.ideas.find(i=>i.id==b.dataset.id),n=keeps(i).find(n=>n.mine);n?send('unsay',{note:n.id},()=>say('Back on the pile of ideas.')):send('note',{id:i.id,words:MINE},()=>say('It\'s yours! Claude keeps its paws off.'))},
 star:b=>mark(+b.dataset.id,'star'),vote:b=>mark(+b.dataset.id,b.dataset.k),
 open:b=>{shown=+b.dataset.id;editing=false;sure='';draw();if(b.dataset.k=='change')$('#note-'+shown)?.focus()},shut:()=>one.close(),
 tw:b=>{tw=b.dataset.k;draw()},own:b=>{shown=+b.dataset.id;editing=false;sure='';const k='note-'+shown,w=b.dataset.name+': ';if(!text[k]?.startsWith(w))text[k]=w;draw();const t=$('#'+k);t?.focus();t?.setSelectionRange(t.value.length,t.value.length)},
 f:b=>{f=b.dataset.k;draw()},g:b=>{g=b.dataset.k;draw()},more:()=>{dn+=PAGE;$('#wall').innerHTML=wall()},da:b=>{da=b.dataset.k;dn=PAGE;draw()},ds:b=>{ds=b.dataset.k;dn=PAGE;draw()},
 about:b=>{const i=data.ideas.find(i=>i.id==b.dataset.id);clear('idea');text['idea-words']=`About ${i.title}: `;adding='idea';shown=0;draw();const e=$('#idea-title');$('#ideas').scrollIntoView();e.focus({preventScroll:true})},
 add:b=>{adding=adding==b.dataset.k?'':b.dataset.k;draw();if(adding)$(`#${adding}-title`).focus()},
 edit:()=>{editing=!editing;clear('edit');draw()},
 move:b=>{const id=+b.dataset.id,to=b.dataset.to,go=()=>send('move',{id,to,anyway:!!b.dataset.early},()=>say(to=='talk'?'Everybody gets time to talk now.':`Moved to ${STAGES[to]}`));b.dataset.early?twice(to+id,go):go()},
 hold:b=>send('hold',{id:+b.dataset.id,on:!!b.dataset.on}),
 surprise:b=>send('surprise',{id:+b.dataset.id,on:!!b.dataset.on}),
 kind:b=>send('kind',{id:+b.dataset.id,to:b.dataset.to}),
 unsay:b=>twice('un'+b.dataset.id,()=>send('unsay',{note:+b.dataset.id})),
 gone:b=>twice('gone'+b.dataset.id,()=>send('gone',{id:+b.dataset.id},()=>{shown=0;say('Taken off.')})),
 out:async()=>{const r=await ask('out',{});if(r.no&&r.status!=401)return say(r.no);data=shelf=null;hello='';oops='';draw();scrollTo(0,0)}};
const FORM={
 code:()=>come({code:text.code||''}),
 add:e=>{const k=e.dataset.k;send('add',{kind:k,title:text[k+'-title'],words:text[k+'-words'],size:text[k+'-size']||'q'},()=>{clear(k);adding='';f=g='all';if(!waiting){sort();shown=Math.max(...data.ideas.map(i=>i.id))}say('It\'s on the board!')})},
 edit:e=>{const i=data.ideas.find(i=>i.id==e.dataset.id),v=k=>text['edit-'+k]??i[k];send('edit',{id:i.id,title:v('title'),words:v('words'),size:v('size')},()=>{clear('edit');editing=false;say('Saved.')})},
 note:e=>{const k='note-'+e.dataset.id;send('note',{id:+e.dataset.id,words:text[k]},()=>delete text[k])}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)DO[b.dataset.do](b);else if(e.target==one)one.close()});
document.addEventListener('submit',e=>{e.preventDefault();FORM[e.target.dataset.form](e.target)});
document.addEventListener('input',e=>{if(e.target.id=='dq'){dq=e.target.value;dn=PAGE;$('#wall').innerHTML=shelf?wall():''}else if(e.target.id=='da'){da=e.target.value;dn=PAGE;draw()}else if(e.target.id)text[e.target.id]=e.target.value});
one.addEventListener('close',()=>{if(!shown)return;const id=shown;shown=0;editing=false;sure='';one.innerHTML='';view.querySelector(`[data-do=open][data-id="${id}"]`)?.focus({preventScroll:true})});

// what's new since this browser was last here
const KEY='magic-seen';try{since=+localStorage.getItem(KEY)||Date.now()}catch{since=Date.now()}
addEventListener('pagehide',()=>{if(data)try{localStorage.setItem(KEY,data.now)}catch{}});

const start=async()=>{
 // the ticket comes after a #, so it is never sent along with the page itself; take it out of the address right away
 const t=/^#([0-9A-Za-z_-]{20,80})$/.exec(location.hash);if(location.hash)history.replaceState(null,'',location.pathname);
 if(t){ticket=t[1];const r=await ask('hello',{ticket});if(r.no)oops=r.no;else{data=null;hello=r.o.name;oops='';draw();return}}
 const r=await ask('board');if(r.o){data=r.o;sort();fetchShelf()}else if(r.status!=401)oops=r.no;draw()};
addEventListener('hashchange',()=>{if(location.hash)start()});
// somebody else may have changed something: look again when the page comes back to the front
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!data||waiting)return;const r=await ask('board');if(waiting)return;if(got(r))data=fit(r.o);draw()});
start();

// the picture: everything is made of blocks
const R=(x,y,w,h,c,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${o}"/>`;
let v=`<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171a45"/><stop offset="1" stop-color="#3b4a8f"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#ffb14a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb14a" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="620" fill="url(#n)"/>`;
let r=7;const q=()=>(r=r*16807%2147483647)/2147483647;
for(let i=0;i<70;i++){const s=q()<.2?5:3;const X=q()*1200|0,Y=q()*330|0;if(X>760||Y>185)v+=R(X,Y,s,s,"#fff",.35+q()*.6)}
const rb=["#ff6b5e","#ff9f43","#ffe15a","#6fe08a","#59d3e8","#8b9bff","#ff8fd8"];
rb.forEach((c,i)=>v+=R(858+i*24,60,9,300,c,.28));
for(let x=0;x<1200;x+=40){const h=150+Math.round(Math.sin(x/170)*2.2+Math.sin(x/70))*20+(x>760&&x<1120?50:0);v+=R(x,560-h,40,h+60,"#2b3a78")}
const P="#cfd4ff",S="#a3abeb";
v+=R(840,320,200,80,P)+R(940,320,100,80,S)+R(880,280,120,40,P)+R(940,280,60,40,S)+R(900,256,80,24,"#ffd76a")+R(920,236,40,20,"#ffd76a")+R(934,206,12,30,"#ffd76a")+R(820,280,30,120,P)+R(1030,280,30,120,S)+R(816,266,38,14,"#ff8fd8")+R(1026,266,38,14,"#59d3e8");
for(let i=0;i<5;i++)v+=R(862+i*34,340,14,24,"#ffcf5a");v+=R(928,366,24,34,"#7a4a2a");
for(let x=0;x<1200;x+=40){const h=100+Math.round(Math.sin(x/110+2)*1.5)*20;v+=R(x,560-h,40,h+60,"#1f5a4a")+R(x,560-h,40,10,"#2f7d5e")}
for(const [x,y,s] of[[60,470,1.3],[190,490,1],[1090,480,1.25],[1010,500,.9]]){const t=(a,b,w,h,c)=>R(x+a*s,y+b*s,w*s,h*s,c);v+=t(-9,-50,18,60,"#5a3a24")+t(-50,-100,100,50,"#17493c")+t(-34,-134,68,36,"#1e5c49")+t(-16,-156,32,24,"#256b55")}
v+=R(0,520,1200,100,"#174436")+R(0,520,1200,10,"#2f7d5e")+`<ellipse cx="600" cy="520" rx="340" ry="190" fill="url(#gl)"/>`;
v+=R(540,520,120,16,"#6b4526")+R(560,508,80,14,"#8a5a31")+R(566,470,68,40,"#ff6a2b")+R(578,440,44,60,"#ff9f43")+R(590,424,20,30,"#ffe15a")+R(588,474,24,34,"#fff3b0");
const bum=(x,d,hair,shirt,sk)=>R(x,436,40,36,sk)+R(x,430,40,14,hair)+R(d>0?x+30:x+4,450,6,6,"#1c1b3a")+R(x+4,472,32,40,shirt)+R(d>0?x+30:x-12,480,22,11,sk)+R(d>0?x+20:x-16,508,36,14,"#2a2f66");
v+=bum(424,1,"#ff8fd8","#59d3e8","#f0c29b")+bum(336,1,"#ffe15a","#8b9bff","#9a6540")+bum(736,-1,"#5a3a24","#ff6b5e","#d79a70")+bum(824,-1,"#6fe08a","#ffcf5a","#f0c29b");
for(let i=0;i<38;i++){const y=195+q()*215,w=30+(410-y)*.55,s=5+q()*8|0;v+=R(600+(q()-.5)*2*w|0,y|0,s,s,rb[i%7],.95)}
// a small swarm of bees with dotted trails
const bee=(x,y,s,d)=>{for(let i=1;i<9;i++)v+=R(x-d*i*17*s,y+Math.sin(i*.9)*13*s,4*s,4*s,"#ffe9a8",.75-i*.07);
const t=(a,b,w,h,k,o)=>v+=R(d>0?x+a*s:x-(a+w-34)*s,y+b*s,w*s,h*s,k,o);
t(8,-10,9,11,"#dff4ff",.9);t(18,-12,9,13,"#fff",.95);t(0,0,34,20,"#ffc928");t(8,0,6,20,"#1c1b3a");t(20,0,5,20,"#1c1b3a");t(0,15,34,5,"#d98a10",.55);t(29,5,4,5,"#1c1b3a");t(-5,8,5,4,"#1c1b3a")};
bee(560,330,1.5,1);bee(690,262,1.15,-1);bee(480,395,1,1);bee(760,360,1.2,1);bee(690,205,.8,1);bee(380,340,.9,-1);
$('#sky').innerHTML=v;
}
