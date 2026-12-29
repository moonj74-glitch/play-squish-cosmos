'use strict';
/* Squish Cosmos 3D world, part 9 of 10: players and PINs (WORLDv18), like the original game.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice.
   The players list, each player's save key and the start-up choice are in 01-core.js (they must be known before the
   save loads); this part draws the "Who's playing?" screen, the PIN lock and the Player section of Settings.
   A PIN only keeps other players out casually, as in the original: it does not encrypt anything, and a lost PIN
   can't be recovered (start a new player instead). */

/* the original game's PIN hash, unchanged */
function pinHash(v){let h=5381;const t='sqc:'+v;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return 'h'+(h>>>0).toString(36);}
/* the original game's retry delays: 1, 2, 4 and 8 s, then 1 to 5 minutes; kept across reloads */
const PIN_TRIES=new Map();
function pinAttempt(id,v){const key='sqcw1.pinThrottle.'+id,now=Date.now();let r=PIN_TRIES.get(id)||{n:0,until:0};
 try{const d=JSON.parse(localStorage.getItem(key)||'null');if(d&&Number.isSafeInteger(d.n)&&d.n>=0&&d.n<=20&&Number.isFinite(d.until)&&d.until<=now+300000&&d.until>r.until)r=d;}catch(e){}
 if(r.until>now)return {ok:false,wait:Math.ceil(Math.min(r.until-now,300000)/1000)};
 const p=PL.list.find(x=>x.id===id);
 if(/^\d{4}$/.test(v)&&p&&p.pin&&pinHash(v)===p.pin){PIN_TRIES.delete(id);try{localStorage.removeItem(key);}catch(e){}return {ok:true,wait:0};}
 const n=Math.min((r.n||0)+1,20),delay=n>=5?Math.min(300000,60000*Math.pow(2,Math.min(n-5,3))):1000*Math.pow(2,n-1);
 r={n,until:now+delay};PIN_TRIES.set(id,r);try{localStorage.setItem(key,JSON.stringify(r));}catch(e){}
 return {ok:false,wait:Math.ceil(delay/1000)};}
function playerSummary(id){let r=null;try{r=JSON.parse(localStorage.getItem(playerKey(id))||'null');}catch(e){}
 if(!r||typeof r!=='object')return 'Not started yet';const n=Array.isArray(r.pets)?r.pets.length:0,b=Array.isArray(r.beaten)?r.beaten.length:0;
 return `${n} pet${n===1?'':'s'} · ${Math.max(0,Math.floor(+r.dust||0))} ✦${b?` · ${b} boss${b===1?'':'es'} beaten`:''}`;}
function plShow(view,id){stopControls();PLX.view=view;PLX.id=id||null;PLX.err='';hideCard();$('#help').classList.remove('on');$('#pl').classList.add('on');plRender();}
function plHide(){PLX.view=null;$('#pl').classList.remove('on');try{canvas.focus({preventScroll:true});}catch(e){}}
function plRender(){const box=$('#plBox'),back=!GATE;let h='';
 if(PLX.view==='pick'){h=`<div class="eyebrow">Squish Cosmos World</div><h2 id="plT">Who's playing?</h2><div class="plgrid">${PL.list.map(p=>`<button class="plcard" data-pl="pick" data-id="${p.id}"${!GATE&&p.id===PID?' aria-current="true"':''}><span class="nm">${p.pin?'🔒 ':''}${esc(p.name)}</span><span class="ct">${!GATE&&p.id===PID?'Playing now · ':''}${esc(playerSummary(p.id))}</span></button>`).join('')}${PL.list.length<PMAX?'<button class="plcard new" data-pl="new"><span class="nm">＋ New player</span><span class="ct">Start fresh</span></button>':''}</div>
  <p class="model">Each player has their own pets, stardust and progress on this device.</p>${back?'<div class="lxbtns"><button class="act alt" data-pl="back">Back to the game</button></div>':''}`;}
 else if(PLX.view==='pin'){const p=PL.list.find(x=>x.id===PLX.id)||playerMe();
  h=`<div class="eyebrow">Locked player</div><h2 id="plT">🔒 ${esc(p.name)}</h2><p>Type ${esc(p.name)}'s 4-number PIN.</p>
  <input class="pin" id="plPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="PIN" aria-describedby="plErr">
  <p class="no" id="plErr" role="alert">${esc(PLX.err||'')}</p><div class="lxbtns"><button class="act" data-pl="unlock" data-id="${p.id}">Unlock</button>${PL.list.length>1||back?'<button class="act alt" data-pl="list">Back</button>':''}</div>
  <p class="model">Forgot the PIN? PINs can't be recovered, so start a new player instead.</p>${PL.list.length<PMAX?'<div class="lxbtns"><button class="act alt" data-pl="new">Start a new player</button></div>':''}`;}
 else if(PLX.view==='new'){h=`<h2 id="plT">New player</h2><p>What should we call you?</p>
  <input class="nm" id="plName" maxlength="20" autocomplete="off" autocapitalize="words" aria-label="Player name" placeholder="Captain ${PL.list.length+1}">
  <p class="model">A first name or a nickname is plenty. It stays on this device. The new player starts fresh, with their own free egg.</p>
  <div class="lxbtns"><button class="act" data-pl="create">Start playing</button><button class="act alt" data-pl="${GATE||PL.list.length>1?'list':'back'}">Back</button></div>`;}
 else if(PLX.view==='wait')h='<h2 id="plT">Loading…</h2>';
 box.innerHTML=h;box.scrollTop=0;const f=box.querySelector('input')||box.querySelector('.act,.plcard');if(f)setTimeout(()=>{try{f.focus({preventScroll:true});}catch(e){}},30);}
/* Choosing a player restarts the world on that player's own save. */
async function playerGo(id, name, acceptedPin) {
 if(!GATE&&id===PID){plHide();return;}
 const view=PLX.view;
 PLX.view='wait';plRender();
 try {
  const chosen=await playersUpdate((next,locked)=>{
   const p=id===null ? playerNew(next,name,locked) : next.list.find(player=>player.id===id);
   if(!p || (id!==null&&p.pin&&p.pin!==acceptedPin))return null;
   next.last=p.id;
   return p.id;
  });
  if(!chosen){Object.assign(PL,playersRead());PLX.view='pick';plRender();toast('The player list changed. Choose a player and try again.',4000);return;}
  persist();
  try{sessionStorage.setItem(PSESS,chosen);}catch(e){}
  setTimeout(()=>location.reload(),150);
 }catch(e){PLX.view=view;plRender();toast('This browser would not save the player change. Try again.',5000);}
}
function playerNew(next,name,locked) {
 if(next.list.length>=PMAX)return null;
 let id;
 if(locked){
  let n=2;
  while(n<10000&&(next.list.some(p=>p.id==='p'+n)||localStorage.getItem(playerKey('p'+n))!==null))n++;
  if(n===10000)return null;
  id='p'+n;
 }else{
  // Unique keys also keep save slots apart in browsers without cross-tab locks.
  do{
   id='p-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
  }while(next.list.some(p=>p.id===id)||localStorage.getItem(playerKey(id))!==null);
 }
 const p={id,name:playerName(name)||'Captain '+(next.list.length+1)};
 if(!locked)localStorage.setItem(playerKey(id),JSON.stringify({profileName:p.name}));
 next.list.push(p);
 return p;
}
$('#pl').addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(!b||!PLX.view||PLX.view==='wait')return;const a=b.dataset.pl;audio();
 if(a==='back'){plHide();return;}
 if(a==='list'){PLX.view='pick';PLX.err='';}
 else if(a==='new'){PLX.view='new';PLX.err='';}
 else if(a==='pick'){const p=PL.list.find(x=>x.id===b.dataset.id);if(!p)return;if(!GATE&&p.id===PID){plHide();return;}if(p.pin){PLX.view='pin';PLX.id=p.id;PLX.err='';}else{playerGo(p.id);return;}}
 else if(a==='unlock'){const id=b.dataset.id,v=($('#plPin').value||'').trim(),r=pinAttempt(id,v);if(r.ok){playerGo(id,undefined,PL.list.find(p=>p.id===id)?.pin);return;}
  SFX.fizzle();PLX.err=`That PIN didn't work. Try again in ${r.wait} second${r.wait===1?'':'s'}.`;}
 else if(a==='create'){playerGo(null,$('#plName').value);return;}
 plRender();});
$('#pl').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){const b=$('#plBox .act');if(b){e.preventDefault();b.click();}}});
function updateCurrentPlayer(change, success) {
 playersUpdate(next=>{
  const player=next.list.find(p=>p.id===PID);
  if(!player)return null;
  change(player);
  return player;
 }).then(player=>{
  if(player){try{sessionStorage.setItem(PSESS,PID);}catch(e){}} toast(player?success:'The player list changed. Reopen Settings and try again.',3500);
  if(player&&LX&&LX.view==='settings')lxRender();   /* Dec 24: the list is saved a moment later, so the panel is drawn again: it went on offering "Set PIN" after a PIN was saved */
 }).catch(()=>toast('This browser would not save. Try again.',4000));
}
function playersAct(a){
 if(a==='plswitch'||a==='plnew'){persist();lxClose();Object.assign(PL,playersRead());plShow(a==='plnew'?'new':'pick');return true;}
 if(a==='plrename'){
  const name=playerName($('#plRename').value);
  if(!name){toast('Type a name first.',3000);return false;}
  updateCurrentPlayer(player=>{player.name=name;},'Saved. You are '+name+'.');return false;
 }
 if(a==='plsetpin'){
  const value=($('#plSetPin').value||'').trim();
  if(!/^\d{4}$/.test(value)){toast('A PIN is exactly 4 numbers.',3500);return false;}
  updateCurrentPlayer(player=>{player.pin=pinHash(value);},'PIN saved. Keep it somewhere safe: it cannot be recovered.');
  return false;
 }
 if(a==='plrmpin'){updateCurrentPlayer(player=>{delete player.pin;},'PIN removed.');return false;}
 return false;
}
/* at start-up: with more than one player, or a PIN, the world asks who's playing first (nothing is saved meanwhile) */
if(GATE){const me=playerMe();if(PL.list.length===1&&me.pin)plShow('pin',me.id);else plShow('pick');}
if(TEST)Object.assign(window.__w,{get PL(){return PL;},PLX,get PID(){return PID;},get GATE(){return GATE;},playerKey,pinHash,pinAttempt,plShow,plHide,playerGo,playersRead,playersPanel});
