// https://mcbums.net/magic: come in from the game, then the change requests. What a person may see is decided in functions/api, not here.
{
const $=s=>document.querySelector(s), view=$('#view');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STATES={asked:['Asked','#7dc0ff'],making:['Being made','#ffc842'],testing:['Testing','#ff9a50'],live:['Live','#9bff6b'],later:['Not now','#d9ccff']};
const NEXT={asked:[['making','Yes, make it'],['later','Not now']],making:[['testing','Ready to test'],['later','Not now']],testing:[['live','It\'s live'],['making','Back to making']],live:[['testing','Back to testing']],later:[['asked','Ask again']]};
let data=null,filter='all',adding=false,editing=0,busy=false,ticket='',hello='',oops='';
const open=new Set(),reading=new Set(),text={};let sure=0;
const val=id=>esc(text[id]||'');
const when=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'});
let timer;const say=t=>{const e=$('#say');e.textContent=t;e.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('on'),3500)};

const ask=async(what,body)=>{
 let r;try{r=await fetch('/api/'+what,body?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{})}catch{return{status:0,no:'No answer. Are you online?'}}
 let o={};try{o=await r.json()}catch{}
 return r.ok?{status:r.status,o}:{status:r.status,no:o.no||'Something broke. Please try again in a minute.'}};

const door=()=>`<section id="door">${hello?`<h2>Hi, ${esc(hello)}!</h2><button class="go" data-do="in">Come in</button>`
 :`<h2>Knock knock</h2><p>Type <code>/magic</code> in the game and click the button you get.</p><form data-form="code"><label for="code"><em>Or type the code from the game</em><input type="text" id="code" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH" value="${val('code')}"></label><div><button class="go">Knock</button></div></form>`}
 ${oops?`<p class="oops" role="alert">${esc(oops)}</p>`:''}</section>`;

const fields=(k,r)=>`<div class="two"><label for="${k}-title"><em>What is it?</em><input type="text" id="${k}-title" maxlength="80" required placeholder="A one-hit death scythe" value="${r?esc(text[k+'-title']??r.title):val(k+'-title')}"></label><label for="${k}-asker"><em>Who asked?</em><input type="text" id="${k}-asker" maxlength="40" required placeholder="Name" value="${r?esc(text[k+'-asker']??r.asker):val(k+'-asker')}"></label></div><label for="${k}-why"><em>Why?</em><textarea id="${k}-why" maxlength="1500" required placeholder="If I hit it, I want it dead. Or: that's not how those two met!">${r?esc(text[k+'-why']??r.why):val(k+'-why')}</textarea></label>`;
const card=r=>{const [s,c]=STATES[r.state],o=open.has(r.id),ad=data.you.role=='admin',i=r.id;
 return`<li class="card" style="--c:${c}"><button data-do="open" data-id="${i}" aria-expanded="${o}"><span class="state">${s}</span><h3>${esc(r.title)}${r.surprise?' <span class="shh">Surprise</span>':''}<small>Asked by ${esc(r.asker)}, ${when(r.at)}</small></h3><span class="more">${o?'Close':'Open'}</span></button>
 ${!o?'':editing==i?`<form class="add" data-form="edit" data-id="${i}">${fields('e'+i,r)}<div class="row"><button class="go">Save</button><button type="button" class="soft" data-do="edit" data-id="0">Never mind</button></div></form>`
 :`<div class="in"><div><h4>Why</h4><p>${esc(r.why)}</p></div><div><h4>Testing</h4>${r.tests.length?`<ul class="tests">${r.tests.map(t=>`<li class="${t.tried?'ok':''}">${ad?`<button data-do="tried" data-id="${t.id}" data-on="${t.tried?'':1}" aria-label="${esc(t.words)}: ${t.tried?'tried':'not tried yet'}">${t.tried?'Tried':'Not yet'}</button>`:`<b>${t.tried?'Tried':'Not yet'}</b>`}<span>${esc(t.words)}</span></li>`).join('')}</ul>`:'<p class="fine">Nothing to test yet.</p>'}
 ${ad?`<form data-form="test" data-id="${i}"><div class="row"><input type="text" style="flex:1 1 200px;width:auto" id="test-${i}" maxlength="200" required placeholder="Something to try" aria-label="Something to try" value="${val('test-'+i)}"><button class="soft">Add</button></div></form>`:''}</div>
 <div class="acts"><h4>Notes</h4><ul>${r.notes.map(n=>n.kind=='move'?`<li class="moved">${esc(n.by)} moved it to ${(STATES[n.words]||[n.words])[0]}, ${when(n.at)}</li>`:`<li><b>${esc(n.by)}:</b> ${esc(n.words)}</li>`).join('')||'<li class="fine">No notes yet.</li>'}${reading.has(i)?'<li class="fine" role="status">Claude is reading…</li>':''}</ul>
 <form data-form="note" data-id="${i}"><div class="row"><input type="text" style="flex:1 1 220px;width:auto" id="note-${i}" maxlength="1500" required placeholder="Add a note" aria-label="Add a note" value="${val('note-'+i)}"><button class="soft">Add</button></div></form></div>
 ${ad?`<div class="acts row">${NEXT[r.state].map(([t,w],k)=>`<button class="${k||r.state=='live'?'soft':'go'}" data-do="move" data-id="${i}" data-to="${t}">${w}</button>`).join('')}<button class="soft" data-do="surprise" data-id="${i}" data-on="${r.surprise?'':1}">${r.surprise?'Not a surprise any more':'Mark as a surprise'}</button><button class="soft" data-do="edit" data-id="${i}">Change the words</button><button class="soft" data-do="gone" data-id="${i}">${sure==i?'Really? Tap again':'Take it off'}</button></div>`:''}</div>`}</li>`};
// how magic gets made: a real one, start to finish
const SHOTS=[['reaper','Something big? The Reaper comes himself.'],['ring','Right click: a ring of souls, monsters only.'],['cat','Never a cat.']];
const PARTS=[['if i want it dead','One hit. Even a Warden, even the Ender Dragon.'],['no questions asked','That line is on the scythe now, word for word.'],['completely amazing and godlike','A glowing skull, a golden halo, a raven wing, a blade of soul fire.'],['wickedly fun','“Next stop, nowhere.” It has jokes.']];
const example=()=>`<section class="how"><h2>How we make magic</h2><ol>
 <li><b>The wish, word for word</b><blockquote>“I want a one hit sword. if i want it dead. i ****ing dies. no questions asked. and i want it to look completely amazing and godlike. super custom. Something about DEATH SYCTH or somehting wickedly fun”</blockquote><p class="fine">Typos and all. That's all a wish needs: say it how you feel it.</p></li>
 <li><b>The magic: Dead End, the Death Scythe</b><div class="shots">${SHOTS.map(([n,t])=>`<figure><img src="/magic/scythe-${n}.webp" width="720" height="474" alt=""><figcaption>${t}</figcaption></figure>`).join('')}</div>
 <dl>${PARTS.map(([w,m])=>`<div><dt>“${w}”</dt><dd>${m}</dd></div>`).join('')}</dl></li>
 <li><b>Then a small change</b><blockquote>“i don't love needing to crouch. i wanna kill if i hit lol”</blockquote><p>So: one plain hit, no crouching. And a new line on the scythe: “If I hit it, I kill it.”</p></li></ol>
 <p>New ideas, small changes, and “that's not how the story goes” all belong here.</p></section>`;
const board=()=>{const all=data.requests,show=all.filter(r=>filter=='all'||r.state==filter);
 return`<div class="row" style="justify-content:space-between"><h2>Change requests</h2><button class="${adding?'soft':'go'}" data-do="adding">${adding?'Close':'Add a request'}</button></div>
 <div class="stats"><button data-do="filter" data-id="all" aria-pressed="${filter=='all'}">All ${all.length}</button>${Object.entries(STATES).map(([k,[n,c]])=>`<button style="--c:${c}" data-do="filter" data-id="${k}" aria-pressed="${filter==k}">${n} ${all.filter(r=>r.state==k).length}</button>`).join('')}</div>
 ${adding?`<form class="add" data-form="add">${fields('new')}<div><button class="go">Add it</button></div></form>`:''}
 <ul class="cards">${show.map(card).join('')||`<li class="fine">${all.length?'Nothing here right now.':'No requests yet. What should we make first?'}</li>`}</ul>
 ${example()}
 <p class="fine">You're ${esc(data.you.name)}, ${data.you.role=='admin'?'an admin. Surprises are only seen by admins':'a helper'}. <button class="soft" data-do="out">Sign out everywhere</button></p>`};

const draw=()=>{const a=document.activeElement?.id,at=a&&document.activeElement.selectionStart;
 [$('#title').textContent,$('#under').textContent]=data?['Behind the curtain','What\'s asked, what\'s cooking, what needs a try.']:['Come on in','One command, one button.'];
 view.innerHTML=data?board():door();
 if(a&&$('#'+a)){$('#'+a).focus({preventScroll:true});try{$('#'+a).setSelectionRange(at,at)}catch{}}};
const got=r=>{if(r.status==401){data=null;hello='';oops=r.no;return}if(r.no){say(r.no);return}if(r.o.requests)data=r.o;return true};
const send=async(what,body,done)=>{if(busy)return;busy=true;const r=await ask(what,body);busy=false;if(got(r))done?.();draw()};

// Claude's quick answer comes by itself a few seconds later; the words are already saved by then
const answer=async id=>{if(!data?.claude||reading.has(id))return;reading.add(id);draw();const r=await ask('answer',{id});reading.delete(id);if(data)got(r);draw()};
const come=async b=>{if(busy)return;busy=true;const r=await ask('in',b);busy=false;if(r.no){oops=r.no;hello=ticket=''}else{data=r.o;oops='';delete text.code}draw()};
const DO={
 in:()=>come({ticket}),
 gone:b=>{const i=+b.dataset.id;if(sure!=i){sure=i;draw();return}sure=0;send('gone',{id:i},()=>say('Taken off.'))},
 open:b=>{sure=0;const i=+b.dataset.id;open.has(i)?open.delete(i):open.add(i);editing=0;draw()},
 filter:b=>{filter=b.dataset.id;draw()}, adding:()=>{adding=!adding;draw();if(adding)$('#new-title').focus()}, edit:b=>{for(const k of['title','asker','why'])delete text[`e${editing}-${k}`];editing=+b.dataset.id;draw()},
 move:b=>send('move',{id:+b.dataset.id,to:b.dataset.to},()=>say(`Moved to ${STATES[b.dataset.to][0]}`)),
 surprise:b=>send('surprise',{id:+b.dataset.id,on:!!b.dataset.on}), tried:b=>send('tried',{test:+b.dataset.id,on:!!b.dataset.on}),
 out:async()=>{const r=await ask('out',{});if(r.no&&r.status!=401)return say(r.no);data=null;hello='';oops='';draw()}};
const FORM={
 code:()=>come({code:text.code||''}),
 add:()=>send('add',{title:text['new-title'],asker:text['new-asker'],why:text['new-why']},()=>{for(const k of['title','asker','why'])delete text['new-'+k];adding=false;filter='all';const id=Math.max(...data.requests.map(r=>r.id));open.add(id);say('Added.');answer(id)}),
 edit:i=>{const r=data.requests.find(r=>r.id==i),g=k=>text[`e${i}-${k}`]??r[k];return send('edit',{id:i,title:g('title'),asker:g('asker'),why:g('why')},()=>{for(const k of['title','asker','why'])delete text[`e${i}-${k}`];editing=0;say('Saved.')})},
 note:i=>send('note',{id:i,words:text['note-'+i]},()=>{delete text['note-'+i];answer(i)}),
 test:i=>send('test',{id:i,words:text['test-'+i]},()=>delete text['test-'+i])};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)DO[b.dataset.do](b)});
document.addEventListener('submit',e=>{e.preventDefault();const{form,id}=e.target.dataset;FORM[form](+id)});
document.addEventListener('input',e=>{if(e.target.id)text[e.target.id]=e.target.value});

const start=async()=>{
 // the ticket comes after a #, so it is never sent along with the page itself; take it out of the address right away
 const t=/^#([0-9A-Za-z_-]{20,80})$/.exec(location.hash);if(location.hash)history.replaceState(null,'',location.pathname);
 if(t){ticket=t[1];const r=await ask('hello',{ticket});if(r.no)oops=r.no;else{data=null;hello=r.o.name;oops='';draw();return}}
 const r=await ask('board');if(r.o)data=r.o;else if(r.status!=401)oops=r.no;draw()};
addEventListener('hashchange',()=>{if(location.hash)start()});
// somebody else may have changed something: look again when the page comes back to the front
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!data||busy||editing||adding)return;const r=await ask('board');if(got(r)||r.status==401)draw()});
start();
}
