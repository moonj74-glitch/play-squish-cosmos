'use strict';
/* Squish Cosmos 3D world, part 1 of 10: start-up values, the save, sound, renderer and camera, small builders, worlds, characters.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
// The static retry link also works if this script itself never arrived.
let bootFailed=!getComputedStyle(document.documentElement).getPropertyValue('--bg')||
 !window.THREE||!window.SQC_BENCHES||!window.SQC_ARENA||!window.SQC_SPEECH||!window.SQC_FROM2D;
addEventListener('error',e=>{
 if(e.target?.tagName==='SCRIPT'&&e.target.src.includes('/game/'))bootFailed=true;
},true);
addEventListener('load',()=>{
 const b=document.getElementById('boot');if(!b)return;
 if(!bootFailed){b.remove();return}
 const link=b.querySelector('a');
 link.previousSibling.textContent='A game file did not load. ';
 for(const child of document.body.children)if(child!==b)child.inert=true;
 link.focus();
});
const T=THREE,$=s=>document.querySelector(s);
// BEST1 camera: players start with the new Follow view (lower, looking ahead). The older test suites were written for the
// High view, so the test modes keep High unless the address also says 'adv' (#wtest-adv, #wtest-fresh-adv).
const CAM0=/wtest/.test(location.hash)&&!/adv/.test(location.hash)?'high':'adv',CAMS=CAM0==='high'?['high','close']:['adv','close','high'],CAMN={adv:'Follow',high:'High',close:'Close'};
const TEST=/wtest/.test(location.hash),PERF=/perf/.test(location.hash)||TEST;
const PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const angDiff=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return d;};
const ease=(t)=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const TOUCH=matchMedia('(pointer: coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);
// BEST1: the last few page errors are kept for the device report (Settings); nothing is sent anywhere
const BUILD='WORLDv20 ONE VERSION',ERRS=[];let ctxLost=false,ctxLosses=0;
addEventListener('error',e=>{ERRS.push(String(e.message||e.type).slice(0,160)+(e.lineno?' @'+e.lineno:''));if(ERRS.length>5)ERRS.shift();});
addEventListener('unhandledrejection',e=>{ERRS.push('promise: '+String(e.reason&&e.reason.message||e.reason).slice(0,160));if(ERRS.length>5)ERRS.shift();});
if(TOUCH)document.body.classList.add('touch');

/* ---------- WORLDv18 players, like the original game: each player has their own save on this device and may add a
   4-number PIN. Player 1's save stays at the old key sqcw1.proto, so a save from before WORLDv18 simply is player 1's
   progress. Before the players list is first written, that save is copied once to sqcw1.proto.before-players (a backup
   that is never overwritten). A save left without a list entry (a damaged list) is listed again, so no progress is lost.
   With more than one player, or a PIN, the world asks who's playing before it loads any save (09-players.js draws it). ---------- */
const PKEY='sqcw1.players',PREBAK='sqcw1.proto.before-players',PSESS='sqcw1.session',PMAX=8;
function playerKey(id){return id==='p1'?'sqcw1.proto':'sqcw1.p.'+id;}
function playerName(t){return String(t==null?'':t).replace(/[\u0000-\u001f\u007f<>"&]/g,'').replace(/\s+/g,' ').trim().slice(0,20);}
function playersRead(){let r=null;try{r=JSON.parse(localStorage.getItem(PKEY)||'null');}catch(e){}const list=[],seen=new Set(),add=(id,name,pin)=>{if(list.length>=PMAX||seen.has(id))return;seen.add(id);const o={id,name:playerName(name)||(id==='p1'?'Captain':'Player '+id.slice(1))};if(typeof pin==='string'&&/^h[0-9a-z]{1,8}$/.test(pin))o.pin=pin;list.push(o);};
 if(r&&typeof r==='object'&&Array.isArray(r.list))for(const p of r.list)if(p&&typeof p.id==='string'&&/^p(?:[1-9]\d{0,3}|-[0-9a-f]{32})$/.test(p.id))add(p.id,p.name,p.pin);
 try{if(!seen.has('p1'))add('p1','Captain');const ks=[];for(let i=0;i<localStorage.length;i++)ks.push(localStorage.key(i)||'');for(const k of ks.sort()){const m=/^sqcw1\.p\.(p(?:[1-9]\d{0,3}|-[0-9a-f]{32}))$/.exec(k);if(m){let name=null;try{if(m[1].startsWith("p-"))name=JSON.parse(localStorage.getItem(k)||"{}")?.profileName;}catch(e){}add(m[1],name);}}}catch(e){}
 if(!list.length)list.push({id:'p1',name:'Captain'});
 return {last:list.some(p=>p.id===(r&&r.last))?r.last:list[0].id,list,had:!!(r&&Array.isArray(r.list))};}
const PL=playersRead();
function playersWrite(next) {
 const {last,list}=next;
 localStorage.setItem(PKEY,JSON.stringify({v:1,last,list}));
 Object.assign(PL,{last,list,had:true});
}
async function playersUpdate(change) {
 const commit=locked=>{
  const next=playersRead(), result=change(next,locked);
  if(result!==null)playersWrite(next);
  return result;
 };
 return navigator.locks ? navigator.locks.request(PKEY,()=>commit(true)) : Promise.resolve().then(()=>commit(false));
}
if(!PL.had){try{const old=localStorage.getItem('sqcw1.proto');if(old!==null&&localStorage.getItem(PREBAK)===null)localStorage.setItem(PREBAK,old);if(localStorage.getItem(PKEY)===null)playersWrite(PL);}catch(e){}}
let PID=PL.last,GATE=false;const PLX={view:null,id:null,err:''};
/* GREV Z.ai M1: the generated arena.js (launch-pad probe, probeHold) reads the original game's PASSIVE global (the player
   whose tab only watches). The world has no watch-only tab, so it is always null; without this line the probe loop
   threw "PASSIVE is not defined" on its first frame. */
let PASSIVE=null;
{let s=null;try{s=sessionStorage.getItem(PSESS);}catch(e){}if(PL.list.some(p=>p.id===s))PID=s;const me=PL.list.find(p=>p.id===PID);if((PL.list.length>1||me.pin)&&s!==PID)GATE=true;}
/* ---------- the save (the world's own sqcw1.* keys only; never reads or writes the game's sqc2.* or squishCosmos.* keys) ---------- */
/* GREV P-04: a test address with 'fresh' in it (#wtest-fresh) starts empty and saves to its own key, so it can never
   overwrite a real player's progress. */
const FRESH=/fresh/.test(location.hash);
const SKEY=playerKey(PID)+(FRESH?'.fresh':'');
let saveBase, saveReloadPending=false, warnedSaveConflict=false;
function playerMe(){return PL.list.find(p=>p.id===PID)||PL.list[0];}
/* REPAIR1 (Dec 6): the same cleaning rules for a stored save and for a pasted Save Code: cleanSave(r) keeps only known, in-range values */
const freshSave=()=>({dust:0,stars:{},hatched:false,starlingColor:null,sound:true,cam:CAM0,camV:2,moon:{got:[],drops:0,rocks:[],clues:[]},learn:{},xq:{},att:[],bench:{},pets:[],cr:{},nu:1,active:null,free:{solar:1},beaten:[],story:[],lum:[],grad:null,music:null,q:{},el:{H:0},elSeen:{},recipes:[],stats:{},fits:{},arSet:{},mods:[null,null,null,null,null,null,null,null,null]});
let SAVE=freshSave();
// Inventory has no new fields. The daily gift ceiling is not a storage limit.
function inventoryCount(v){return Number.isSafeInteger(v)&&v>=0;}
function addStock(bag,key,quantity){
 const before=bag[key]||0;
 bag[key]=Math.min(Number.MAX_SAFE_INTEGER,before+quantity);
 return bag[key]-before;
}
let cleanErr=null;
function cleanSave(r){const SAVE=freshSave();cleanErr=null;if(!r||typeof r!=='object'||Array.isArray(r))return SAVE;try{
 SAVE.dust=Math.max(0,Math.min(1e6,+r.dust||0));SAVE.hatched=!!r.hatched;SAVE.sound=r.sound!==false;SAVE.cam=r.cam==='close'?'close':r.camV===2&&(r.cam==='high'||r.cam==='adv')?r.cam:CAM0; // camera view: Close is kept; a save from before the Follow view (no camV) gets the default
 if(typeof r.starlingColor==='string'&&/^#[0-9a-f]{6}$/i.test(r.starlingColor))SAVE.starlingColor=r.starlingColor;
 if(r.stars&&typeof r.stars==='object')for(const k of ['bd','rd','sun','white','blue'])if(r.stars[k])SAVE.stars[k]=Math.min(9999,+r.stars[k]||0);
 // Moon Base progress (added in WORLDv2; older prototype saves simply don't have it)
 if(r.moon&&typeof r.moon==='object'){SAVE.moon.drops=Math.max(0,Math.min(1e6,Math.floor(+r.moon.drops||0)));if(Array.isArray(r.moon.got))SAVE.moon.got=[...new Set(r.moon.got.filter(x=>['mA','mB','mC'].includes(x)))];
  if(Array.isArray(r.moon.rocks))SAVE.moon.rocks=[...new Set(r.moon.rocks.filter(x=>/^[abc][123]$/.test(x)))];if(Array.isArray(r.moon.clues))SAVE.moon.clues=[...new Set(r.moon.clues.filter(x=>['prints','flag','camera','lro'].includes(x)))];}
 // WORLDv5 lessons: only ids that exist in the generated curriculum, only known values (older saves have none)
 const C0=window.SQC_CURRICULUM||{lessons:[]},LIDS=new Set(C0.lessons.map(l=>l.id)),XIDS=new Set(C0.lessons.flatMap(l=>l.checks.map(c=>c.id)));
 if(r.learn&&typeof r.learn==='object')for(const [id,v] of Object.entries(r.learn)){if(!LIDS.has(id)||!v||typeof v!=='object')continue;const o={};
  if(['tested','learned','needs'].includes(v.s))o.s=v.s;if(v.first==='n'||v.first==='t')o.first=v.first;if(v.last==='pass'||v.last==='fail')o.last=v.last;if(v.act)o.act=1;if(v.read)o.read=1;if(v.lab)o.lab=1;if(+v.at>0)o.at=+v.at;SAVE.learn[id]=o;}
 if(r.xq&&typeof r.xq==='object')for(const [id,v] of Object.entries(r.xq))if(XIDS.has(id)&&v&&typeof v==='object')SAVE.xq[id]={ok:!!v.ok,at:+v.at||0};
 if(Array.isArray(r.att))SAVE.att=r.att.filter(x=>typeof x==='string'&&x.length<60).slice(-30);
 // WORLDv6 benches: goals solved per lesson bench (only known lesson ids, small whole numbers)
 if(r.bench&&typeof r.bench==='object')for(const [id,v] of Object.entries(r.bench))if(LIDS.has(id)&&Number.isInteger(v)&&v>0&&v<=20)SAVE.bench[id]=v;
 // WORLDv6 pets: only creatures and eggs that exist in the original game's data; whole numbers only
 const L0=window.SQC_LEGACY||{creatures:[],eggs:{}},CIDS=new Set(L0.creatures.map(c=>c.id)),EIDS=new Set(Object.keys(L0.eggs)),int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const NK=new Set(Object.keys(L0.needs||{}));if(Array.isArray(r.pets))for(const p of r.pets.slice(0,5000))if(p&&int(p.u,1,1e7)&&CIDS.has(p.id)&&!SAVE.pets.some(q=>q.u===p.u))SAVE.pets.push({u:p.u,id:p.id,sh:p.sh?1:0,at:+p.at||0,age:int(p.age,0,5)?p.age:0,xp:int(p.xp,0,1e5)?p.xp:0,nova:int(p.nova,0,2)?p.nova:0,needs:Array.isArray(p.needs)?[...new Set(p.needs.filter(n=>NK.has(n)))].slice(0,2):[],fit:(()=>{const f={},FK=Object.fromEntries((L0.fits||[]).map(x=>[x.id,x]));if(p.fit&&typeof p.fit==='object')for(const sl of ['head','face','neck'])if(FK[p.fit[sl]]&&FK[p.fit[sl]].slot===sl)f[sl]=p.fit[sl];return f;})()});
 if(r.cr&&typeof r.cr==='object')for(const [id,v] of Object.entries(r.cr))if(CIDS.has(id)&&v&&int(v.n,1,1e5))SAVE.cr[id]={n:v.n,s:int(v.s,0,v.n)?v.s:0};
 SAVE.nu=Math.max(1,...SAVE.pets.map(p=>p.u+1),int(r.nu,1,1e7)?r.nu:1);if(SAVE.pets.some(p=>p.u===r.active))SAVE.active=r.active;
 if(r.free&&typeof r.free==='object'){SAVE.free={};for(const [k,v] of Object.entries(r.free))if(EIDS.has(k)&&inventoryCount(v))SAVE.free[k]=v;}
 if(r.pendEgg&&EIDS.has(r.pendEgg.egg)){SAVE.pendEgg={egg:r.pendEgg.egg,free:!!r.pendEgg.free};if(int(r.pendEgg.n,1,5)){SAVE.pendEgg.n=r.pendEgg.n;SAVE.pendEgg.ok=int(r.pendEgg.ok,0,r.pendEgg.n)?r.pendEgg.ok:0;}}if(r.eggTip)SAVE.eggTip=1;if(r.rideTip)SAVE.rideTip=1;if(r.hubSeen)SAVE.hubSeen=1;const MK=Object.keys((L0.music)||{});if(MK.includes(r.music))SAVE.music=r.music;
 // WORLDv7: question boxes (original spaced repetition), elements, recipes found, stats
 const QIDS=new Set(C0.bank?C0.bank.map(q=>q.id):[]);if(r.q&&typeof r.q==='object')for(const [id,v] of Object.entries(r.q))if(QIDS.has(id)&&v&&int(v.b,0,5))SAVE.q[id]={b:v.b,r:int(v.r,0,1e6)?v.r:0,w:int(v.w,0,1e6)?v.w:0};
 const ELKS=new Set((L0.elements||[]).map(e=>e.k));if(r.el&&typeof r.el==='object')for(const [k,v] of Object.entries(r.el))if(ELKS.has(k)&&inventoryCount(v))SAVE.el[k]=v;
 if(r.elSeen&&typeof r.elSeen==='object')for(const k of Object.keys(r.elSeen))if(ELKS.has(k)&&r.elSeen[k])SAVE.elSeen[k]=1;
 if(Array.isArray(r.recipes))SAVE.recipes=[...new Set(r.recipes.filter(i=>int(i,0,(L0.recipes||[]).length-1)))];
 {const FK=new Set((L0.fits||[]).map(x=>x.id));if(r.fits&&typeof r.fits==='object')for(const k of Object.keys(r.fits))if(FK.has(k)&&r.fits[k])SAVE.fits[k]=1;}
 if(r.arSet&&typeof r.arSet==='object'){const a=r.arSet;if(typeof a.sens==='number'&&a.sens>=1&&a.sens<=10)SAVE.arSet.sens=a.sens;if(typeof a.inv==='boolean')SAVE.arSet.inv=a.inv;if(typeof a.calm==='boolean')SAVE.arSet.calm=a.calm;}
 if(r.stats&&typeof r.stats==='object')for(const k of ['rounds','answered','correct','bestStreak','fusions','tasks'])if(int(r.stats[k],0,1e7))SAVE.stats[k]=r.stats[k];
 if(Array.isArray(r.beaten))SAVE.beaten=[...new Set(r.beaten.filter(o=>int(o,1,8)))].sort();if(Array.isArray(r.story))SAVE.story=[...new Set(r.story.filter(o=>int(o,1,8)))].sort();const LMS=new Set((L0.lums||[]).map(l=>l.id));if(Array.isArray(r.lum))SAVE.lum=[...new Set(r.lum.filter(id=>LMS.has(id)))];if(int(r.grad,1,4e12)&&SAVE.beaten.length===8)SAVE.grad=r.grad;
 /* BEST4: Daily Star date, backup times, tips seen, vibration off */
 if(typeof r.lastDaily==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(r.lastDaily))SAVE.lastDaily=r.lastDaily;if(int(r.bk,1,4e12))SAVE.bk=r.bk;if(int(r.bkNag,1,4e12))SAVE.bkNag=r.bkNag;if(r.a2hsTip)SAVE.a2hsTip=1;if(int(r.seenAt,1,4e12))SAVE.seenAt=r.seenAt;if(r.rematch&&typeof r.rematch==='object'){SAVE.rematch={};for(const [k,v] of Object.entries(r.rematch))if(/^[1-8]$/.test(k)&&typeof v==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(v))SAVE.rematch[k]=v;}if(r.hapOff)SAVE.hapOff=1;if(r.chatTip)SAVE.chatTip=1;
 /* station modules: 9 build slots, each empty or one known module, never the same module twice */
 {const MDS=new Set((L0.mods||[]).map(m=>m.id)),seen=new Set();if(Array.isArray(r.mods)&&r.mods.length===9)SAVE.mods=r.mods.map(m=>MDS.has(m)&&!seen.has(m)?(seen.add(m),m):null);}
 /* FROM2D (Dec 11): the date a 2D game player's progress was brought into the world */
 if(int(r.from2d,1,4e12))SAVE.from2d=r.from2d;}catch(e){cleanErr=e;}return SAVE;}   /* a value that breaks the rules mid-way keeps what was read so far (as before) and sets cleanErr */
/* REPAIR1: a stored save that can't be read or cleaned is never overwritten: its text is first copied to <its key>.damaged.
   If even that copy can't be written, saving stays off for this visit so the stored save is left exactly as it was. */
const DMG=SKEY+'.damaged';let saveOff=false,saveFailN=0,loadNote='';
/* Dec 28 (Perplexity job 18, tried in a browser by the PC seat): cleanSave keeps only ids it finds in the lesson list and the creature list. When one of
   those files did not load, it would drop every lesson or pet, and the next save would store that. So nothing is stored, exported or restored on such a
   visit: the save on this device stays exactly as it is, and the player is asked to reload. */
const PARTS_MISSING=!(window.SQC_CURRICULUM&&(SQC_CURRICULUM.lessons||[]).length&&window.SQC_LEGACY&&(SQC_LEGACY.creatures||[]).length);
if(PARTS_MISSING){saveOff=true;loadNote='parts';setTimeout(saveWarn,0);}
if(!GATE){let blocked=false;try{saveBase=localStorage.getItem(SKEY);}catch(e){blocked=true;saveOff=true;loadNote='blocked';}
 if(!blocked&&!FRESH&&saveBase){try{const r=JSON.parse(saveBase);if(!r||typeof r!=='object'||Array.isArray(r))throw new Error('not a save');SAVE=cleanSave(r);if(cleanErr)throw cleanErr;}
  catch(e){try{const old=localStorage.getItem(DMG);if(old!==null&&old!==saveBase)localStorage.setItem(DMG+'.'+Date.now(),old);localStorage.setItem(DMG,saveBase);if(localStorage.getItem(DMG)!==saveBase)throw new Error('not kept');loadNote='damaged';}catch(e2){saveOff=true;loadNote='damaged-kept';}}}}
function saveMatches(current, explain=false) {
  if (current === saveBase) return true;
  if (!explain && saveBase !== undefined) { otherWindow(); return false; }
  if (explain || !warnedSaveConflict) {
    warnedSaveConflict = true;
    toast(saveBase === undefined
      ? 'Couldn’t verify this player’s saved progress. Make a Save Code before reloading.'
      : 'This player’s progress was saved in another tab. Make a Save Code to keep this tab’s progress, or reload to continue saving.', 7000);
  }
  return false;
}
/* Dec 24: two windows on one player. A window whose save is no longer the newest can't save any more, so the player is told
   in a banner that stays (a passing message was easy to miss, and everything after it was lost), with a button that reloads. */
function otherWindow() {
  if (warnedSaveConflict) return;
  warnedSaveConflict = true;
  try {
    const el = document.getElementById('saveWarn'), sp = el.querySelector('span'), b = el.querySelector('button');
    sp.textContent = 'This player was played in another window, so this window can’t save any more. Reload to carry on from there. (To keep what you did here, first make a Save Code in ⚙ Settings.)';
    if (!el.querySelector('.rl')) { const r = document.createElement('button'); r.className = 'rl'; r.textContent = 'Reload'; r.addEventListener('click', () => location.reload()); el.insertBefore(r, b); }
    el.classList.add('on');
    b.addEventListener('click', () => el.classList.remove('on'), {once: true});
  } catch (e) {}
}
addEventListener('storage', (e) => { if (!GATE && !saveOff && !saveReloadPending && saveBase !== undefined && e.key === SKEY && e.newValue !== saveBase) otherWindow(); });
function persist() {
  if (bootFailed || GATE || saveReloadPending) return false;
  if (saveOff) { saveWarn(); return false; }
  try {
    const out = PID.startsWith('p-') ? {...SAVE, profileName: playerMe().name} : SAVE;
    const text = JSON.stringify(out);
    if (!saveMatches(localStorage.getItem(SKEY))) return false;
    localStorage.setItem(SKEY, text);
    saveBase = text;
    saveFailN = 0;
    return true;
  } catch (e) {
    saveFailN++;
    saveWarn(e);
    return false;
  }
}
/* GREV P-06: when this browser refuses to save (storage full, private mode, storage blocked), say so once per session
   in a banner that stays until it is closed, instead of failing silently. */
let saveWarned=false;
const PARTS_TEXT='Part of the game did not load, so nothing is saved on this visit. Your earlier progress is safe. Reload the page to play on.';
/* GREV r3 (Vibe C3): when the reason is a full storage quota, the banner says so */
function saveWarn(err){if(saveWarned)return;saveWarned=true;try{const el=document.getElementById('saveWarn');if(!el)return;
 if(PARTS_MISSING){el.querySelector('span').textContent=PARTS_TEXT;const r=document.createElement('button');r.className='rl';r.textContent='Reload';r.addEventListener('click',()=>location.reload());el.querySelector('button').replaceWith(r);/* only Reload: what is played now would be lost */}
 const full=err&&(err.name==='QuotaExceededError'||err.name==='NS_ERROR_DOM_QUOTA_REACHED'||err.code===22||err.code===1014),sp=el.querySelector('span');
 if(full&&sp)sp.textContent="This device's storage for the game is full, so progress isn't saving. Open ☰ ⚙ Settings → Make a Save Code to keep your progress.";
 el.classList.add('on');
 const b=el.querySelector('button:not(.rl)');if(b)b.addEventListener('click',()=>el.classList.remove('on'),{once:true});}catch(e){}}

/* ---------- sound (tiny synth; starts on the first tap or key) ---------- */
let AC=null,BEAT_T=0,BEAT_S=0;   /* BEAT_*: the Music Studio's space beat */
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){AC=null;}}if(AC&&AC.state!=='running')AC.resume().catch(()=>{});if(AC&&SAVE.music&&SAVE.sound&&typeof MUS!=='undefined'&&!MUS.key&&!BEAT_T)musicPlay(SAVE.music);}
function tone(f,dur,type='sine',vol=.12,slide=0,delay=0){if(!AC||!SAVE.sound)return;const t0=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t0+dur);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.015);g.gain.exponentialRampToValueAtTime(.0005,t0+dur);o.connect(g).connect(AC.destination);o.start(t0);o.stop(t0+dur+.05);}
const SFX={jump:()=>tone(330,.18,'square',.05,1.8),coin:()=>{tone(988,.08,'square',.05);tone(1319,.18,'square',.05,1,.07);},
 gas:()=>{tone(180,.7,'sawtooth',.03,.6);tone(90,.7,'triangle',.05,.8);},lever:()=>tone(140,.25,'square',.06,.5),
 ignite:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,.9,'triangle',.07,1,i*.09));},fizzle:()=>{tone(220,.8,'sine',.08,.35);},
 hatch:()=>{[784,988,1175,1568].forEach((f,i)=>tone(f,.25,'square',.04,1,i*.08));},pet:()=>{tone(660,.12,'sine',.08,1.3);tone(880,.15,'sine',.06,1,.1);},
 door:()=>tone(440,.3,'triangle',.06,.7),vent:()=>tone(300,.6,'sawtooth',.03,.3),
 launch:()=>{tone(90,1.1,'sawtooth',.06,2.4);tone(180,1.1,'triangle',.04,3);},land:()=>{tone(260,.5,'triangle',.05,.4);},
 crystal:()=>{[880,1175,1568,2093].forEach((f,i)=>tone(f,.3,'sine',.06,1,i*.07));},release:()=>tone(1200,.08,'square',.04,.7),
 thunk:()=>{tone(85,.35,'square',.09,.5);tone(170,.25,'triangle',.06,.6);},lift:()=>tone(220,.8,'triangle',.03,1.8),
 pick:()=>tone(520,.12,'triangle',.06,1.5),drop:()=>tone(400,.12,'triangle',.05,.6),boing:()=>tone(300,.25,'sine',.08,2.2),crack:()=>{tone(1400,.08,'square',.05,.4);tone(200,.2,'sawtooth',.05,.5);},
 splat:()=>{tone(120,.35,'sawtooth',.07,.3);tone(60,.4,'square',.05,.5);},shutter:()=>{tone(2000,.03,'square',.05,1);tone(1200,.05,'square',.04,1,.05);}};

/* ---------- renderer and camera ---------- */
const canvas=$('#c');
/* GREV P-08: with WebGL off or unavailable, show a plain message instead of a blank page (progress is untouched) */
const renderer=(()=>{try{return new T.WebGLRenderer({canvas,antialias:!TOUCH,powerPreference:'high-performance'});}
 catch(e){const b=document.getElementById('nogl');if(b)b.classList.add('on');const x=document.getElementById('boot');if(x)x.remove();throw e;}})();
// BEST1: if the graphics driver resets, pause instead of freezing; three.js rebuilds the scene when the context returns
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ctxLost=true;ctxLosses++;document.getElementById('ctxlost').classList.add('on');});
canvas.addEventListener('webglcontextrestored',()=>{ctxLost=false;document.getElementById('ctxlost').classList.remove('on');applySize();});
document.getElementById('ctxReload').addEventListener('click',()=>location.reload());
const camera=new T.PerspectiveCamera(55,innerWidth/innerHeight,.1,500);
let pixelMode=false,quality=1;
function applySize(){const w=innerWidth,h=innerHeight,dpr=Math.min(window.devicePixelRatio||1,2);
 renderer.setPixelRatio(pixelMode?Math.min(.36,dpr):dpr*quality);renderer.setSize(w,h,false);canvas.style.width=w+'px';canvas.style.height=h+'px';
 camera.aspect=w/h;camera.fov=w<h?66:55;camera.updateProjectionMatrix();canvas.classList.toggle('px',pixelMode);}
addEventListener('resize',applySize);

/* ---------- small builders ---------- */
const MATS={};
// cartoon shading: a 4-step light ramp (soft bands instead of flat or realistic lighting)
const TOON_GRAD=(()=>{const d=new Uint8Array([105,105,105,255,170,170,170,255,225,225,225,255,255,255,255,255]);const t=new T.DataTexture(d,4,1);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t;})();
function TM(o){return new T.MeshToonMaterial(Object.assign({gradientMap:TOON_GRAD},o||{}));}
function mat(c,o){const k=c+JSON.stringify(o||{});if(!o||!o.unique){if(MATS[k])return MATS[k];}const m=TM(Object.assign({color:c},o||{}));delete m.unique;if(!o||!o.unique){MATS[k]=m;m.userData.shared=1;}return m;}
// frees an object's own shapes and materials (shared, cached materials are kept)
function freeObj(o){o.traverse(m=>{if(m.geometry)m.geometry.dispose();const ms=m.material?(Array.isArray(m.material)?m.material:[m.material]):[];for(const x of ms)if(!x.userData.shared)x.dispose();});}
function fmat(c,o){return TM(Object.assign({color:c,transparent:true,opacity:1},o||{}));} // a material that can fade (camera occlusion)
function mesh(geo,m,x=0,y=0,z=0,parent){const o=new T.Mesh(geo,m);o.position.set(x,y,z);if(parent)parent.add(o);return o;}
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const GLOW=glowTex();
function glow(color,size,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:GLOW,color,transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(size,size,1);return s;}
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function label(text,{bg='rgba(42,31,102,.92)',fg='#ffffff',border='#ffd76a',h=.62}={}){
 const c=document.createElement('canvas'),g=c.getContext('2d'),fs=44;g.font=`800 ${fs}px system-ui,-apple-system,"Segoe UI",sans-serif`;
 const w=Math.ceil(g.measureText(text).width)+fs*1.1;c.width=w;c.height=Math.round(fs*1.7);g.font=`800 ${fs}px system-ui,-apple-system,"Segoe UI",sans-serif`;
 rrect(g,3,3,w-6,c.height-6,c.height/2-3);g.fillStyle=bg;g.fill();g.lineWidth=5;g.strokeStyle=border;g.stroke();g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,c.height/2+2);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(h*w/c.height,h,1);s.renderOrder=5;s.userData.base=s.scale.clone();s.userData.text=text;LABELS.push(s);return s;}
const LABELS=[];const _lp=new T.Vector3();
// signs never grow bigger on screen than they look from 6 m away (no giant labels in the close camera)
function fadeLabels(){for(const l of LABELS){if(!l.parent)continue;l.getWorldPosition(_lp);const d=_lp.distanceTo(camera.position),f=Math.min(1,d/6),b=l.userData.base;l.scale.set(b.x*f,b.y*f,1);l.material.opacity=clamp((d-1)/1.5,0,1);}}
function blob(r){const m=new T.Mesh(new T.CircleGeometry(r,20),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3,depthWrite:false}));m.rotation.x=-PI/2;m.renderOrder=1;return m;}
function eye(r){const g=new T.Group();mesh(new T.SphereGeometry(r,12,10),mat(0x1a1030),0,0,0,g);mesh(new T.SphereGeometry(r*.36,8,6),new T.MeshBasicMaterial({color:0xffffff}),r*.3,r*.35,r*.72,g);return g;}

/* ---------- a world (one scene) with its colliders and things to use ---------- */
function newWorld(name){return {name,scene:new T.Scene(),boxes:[],circles:[],items:[],fade:[],triggers:[],sparkles:[],anim:[],fx:[],props:[],bound:null,spawn:{x:0,z:0,f:0}};}
// a rounded, bevelled box (cartoon blocks instead of sharp ones), centred like BoxGeometry
const RBOX={};function rboxGeo(w,h,d){const k=[w,h,d].map(v=>v.toFixed(2)).join('x');if(RBOX[k])return RBOX[k];
 const b=Math.min(.09,w/5,h/5,d/5),r=Math.min(.18,w/3,d/3),sw=w-2*b,sd=d-2*b,rr=Math.max(.001,Math.min(r-b*.5,sw/2,sd/2)),sh=new T.Shape(),x=-sw/2,y=-sd/2;
 sh.moveTo(x+rr,y);sh.lineTo(x+sw-rr,y);sh.quadraticCurveTo(x+sw,y,x+sw,y+rr);sh.lineTo(x+sw,y+sd-rr);sh.quadraticCurveTo(x+sw,y+sd,x+sw-rr,y+sd);sh.lineTo(x+rr,y+sd);sh.quadraticCurveTo(x,y+sd,x,y+sd-rr);sh.lineTo(x,y+rr);sh.quadraticCurveTo(x,y,x+rr,y);
 const g=new T.ExtrudeGeometry(sh,{depth:Math.max(.001,h-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:3});g.rotateX(-PI/2);g.translate(0,-(h-2*b)/2,0);g.computeVertexNormals();RBOX[k]=g;return g;}
function solid(W,w,h,d,m,x,z,y0=0,opts={}){const o=mesh(rboxGeo(w,h,d),m,x,y0+h/2,z,opts.parent||W.scene);
 if(opts.collide!==false)W.boxes.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,top:y0+h});if(opts.fade)W.fade.push(o);return o;}
function pillar(W,r,top,x,z){W.circles.push({x,z,r,top});}
function groundAt(W,x,z,y,r=.3){let g=0;for(const b of W.boxes){if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.top<=y+.38&&b.top>g)g=b.top;}
 for(const c of W.circles){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz<(c.r+r*.5)*(c.r+r*.5)&&c.top<=y+.38&&c.top>g)g=c.top;}return g;}
function collide(W,p,r){for(let it=0;it<2;it++){
 for(const b of W.boxes){if(b.top<=p.y+.38||b.y0>=p.y+1.3)continue;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);let dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
  if(d2<r*r){if(d2>1e-9){const d=Math.sqrt(d2),k=(r-d)/d;p.x+=dx*k;p.z+=dz*k;}else{const l=p.x-b.x0,rr=b.x1-p.x,f=p.z-b.z0,bk=b.z1-p.z,m=Math.min(l,rr,f,bk);if(m===l)p.x=b.x0-r;else if(m===rr)p.x=b.x1+r;else if(m===f)p.z=b.z0-r;else p.z=b.z1+r;}}}
 for(const c of W.circles){if(c.top<=p.y+.38)continue;const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m){if(d<1e-6){p.x+=m;}else{p.x=c.x+dx/d*m;p.z=c.z+dz/d*m;}}}}
 if(W.bound){const b=W.bound;if(b.r){const d=Math.hypot(p.x-b.x,p.z-b.z);if(d>b.r){p.x=b.x+(p.x-b.x)/d*b.r;p.z=b.z+(p.z-b.z)/d*b.r;}}}}

/* ---------- merge fixed scenery (fewer draw calls on phones) ---------- */
// Every mesh placed straight into a world's scene that never moves, never fades and isn't see-through is baked
// into one mesh per material. Anything the game moves or recolours later is marked userData.dyn and left alone.
function mergeStatic(W){const s=W.scene;s.updateMatrixWorld(true);const fade=new Set(W.fade),groups=new Map();let before=0;
 for(const o of s.children){if(!o.isMesh||o.isInstancedMesh||o.userData.dyn||fade.has(o)||o.material.transparent||o.renderOrder||Array.isArray(o.material))continue;before++;
  const m=o.material;if(!groups.has(m))groups.set(m,[]);groups.get(m).push(o);}
 let after=0;for(const [m,list] of groups){if(list.length<2){after++;continue;}const uv=!!m.map;let n=0;const gs=list.map(o=>{const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());g.applyMatrix4(o.matrixWorld);n+=g.attributes.position.count;return g;});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uvs=uv?new Float32Array(n*2):null;let k=0;
  for(const g of gs){const c=g.attributes.position.count;pos.set(g.attributes.position.array,k*3);if(g.attributes.normal)nor.set(g.attributes.normal.array,k*3);if(uv&&g.attributes.uv)uvs.set(g.attributes.uv.array,k*2);k+=c;g.dispose();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));if(uv)geo.setAttribute('uv',new T.BufferAttribute(uvs,2));geo.computeBoundingSphere();
  list.forEach(o=>s.remove(o));const mm=new T.Mesh(geo,m);mm.userData.merged=list.length;s.add(mm);after++;}
 W.mergeInfo={before,after};}
const DYN=o=>{o.userData.dyn=true;return o;};

/* ---------- characters ---------- */
const OUTLINE_M=new T.MeshBasicMaterial({color:0x1d1442,side:T.BackSide});
function mergeGeoList(gs0){const gs=gs0.map(g=>g.index?g.toNonIndexed():g);let n=0;gs.forEach(g=>n+=g.attributes.position.count);const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let k=0;
 for(const g of gs){const c=g.attributes.position.count;pos.set(g.attributes.position.array,k*3);nor.set(g.attributes.normal.array,k*3);k+=c;}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));geo.computeBoundingSphere();return geo;}
// bake a group's fixed parts into one vertex-coloured mesh (one draw call); moving or textured parts are left as they are
let BAKE_M=null;
function bake(container,keep=[]){container.updateMatrixWorld(true);const inv=new T.Matrix4().copy(container.matrixWorld).invert(),keepSet=new Set(keep),parts=[];
 const skip=o=>{for(let e=o;e&&e!==container;e=e.parent)if(keepSet.has(e))return true;return false;};
 container.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||skip(o))return;const m=o.material;if(Array.isArray(m)||m.transparent||m.map||m===OUTLINE_M||!m.color)return;parts.push(o);});
 if(parts.length<2)return null;const gs=[],cols=[];
 for(const o of parts){const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));gs.push(g);cols.push(o.material.color);}
 const geo=mergeGeoList(gs),n=geo.attributes.position.count,col=new Float32Array(n*3);let k=0;gs.forEach((g,i)=>{const c=cols[i],cnt=g.attributes.position.count;for(let j=0;j<cnt;j++){col[(k+j)*3]=c.r;col[(k+j)*3+1]=c.g;col[(k+j)*3+2]=c.b;}k+=cnt;});
 geo.setAttribute('color',new T.BufferAttribute(col,3));parts.forEach(o=>o.parent.remove(o));if(!BAKE_M)BAKE_M=TM({vertexColors:true});const mm=new T.Mesh(geo,BAKE_M);container.add(mm);return mm;}
function outline(meshes,w){for(const m of meshes){const g=m.geometry.clone(),p=g.attributes.position.array,n=g.attributes.normal.array;for(let i=0;i<p.length;i++)p[i]+=n[i]*w;g.attributes.position.needsUpdate=true;g.computeBoundingSphere();const o=new T.Mesh(g,OUTLINE_M);m.add(o);}}
function makeCaptain(){const g=new T.Group(),body=new T.Group();g.add(body);
 const suit=mat(0xa98bff),light=mat(0xe6daff),dark=mat(0x6b4fd0);
 const torso=mesh(new T.SphereGeometry(.6,28,20),suit,0,.78,0,body);torso.scale.set(1,.95,.94);
 mesh(new T.SphereGeometry(.44,22,16),light,0,.68,.4,body).scale.set(1,.92,.42);
 const e1=eye(.085);e1.position.set(-.2,.98,.53);body.add(e1);const e2=eye(.085);e2.position.set(.2,.98,.53);body.add(e2);
 mesh(new T.SphereGeometry(.07,10,8),mat(0xff9ed2),-.33,.86,.47,body).scale.set(1,.6,.4);mesh(new T.SphereGeometry(.07,10,8),mat(0xff9ed2),.33,.86,.47,body).scale.set(1,.6,.4);
 const band=mesh(new T.TorusGeometry(.5,.06,8,30),mat(0xffd76a),0,1.12,0,body);band.rotation.x=PI/2;band.scale.set(1,1.02,1);
 mesh(new T.CylinderGeometry(.025,.025,.38,6),mat(0xe6daff),0,1.52,0,body);
 const tip=mesh(new T.SphereGeometry(.08,12,10),new T.MeshBasicMaterial({color:0x7dffd2}),0,1.73,0,body);const tg=glow(0x7dffd2,.55,.8);tg.position.copy(tip.position);body.add(tg);
 const pack=mesh(new T.BoxGeometry(.62,.55,.28),dark,0,.85,-.56,body);pack.geometry.translate(0,0,0);
 const thr=[];for(const sx of[-.18,.18]){mesh(new T.CylinderGeometry(.07,.09,.16,10),mat(0x3a2a8a),sx,.52,-.62,body);const f=glow(0xffb05a,.5,0);f.position.set(sx,.38,-.62);body.add(f);thr.push(f);}
 const feet=[],arms=[];for(const sx of[-.24,.24]){const f=mesh(new T.SphereGeometry(.17,14,10),dark,sx,.12,.04,g);f.scale.set(1,.62,1.3);feet.push(f);}
 for(const sx of[-.62,.62]){const a=mesh(new T.SphereGeometry(.14,12,10),suit,sx,.74,.05,body);a.scale.set(.8,1.15,.8);arms.push(a);}
 const bodyMesh=bake(body,[...arms,tip]);outline([bodyMesh,...feet,...arms],.035);
 const sh=blob(.55);return {g,body,feet,arms,thr,shadow:sh,tip};}
function makeMochi(){const g=new T.Group(),b=new T.Group();g.add(b);
 const m=mesh(new T.SphereGeometry(.42,24,18),mat(0xb3b0c6),0,.38,0,b);m.scale.set(1.1,.86,1);
 mesh(new T.SphereGeometry(.3,18,12),mat(0xf2f0f8),0,.32,.26,b).scale.set(1,.8,.5);
 for(const [x,y,z,r] of [[-.22,.6,.12,.07],[.25,.5,-.2,.09],[.05,.66,-.12,.06],[-.32,.36,-.2,.08]]){const c=mesh(new T.CircleGeometry(r,14),mat(0x8e8aa6,{side:T.DoubleSide}),x,y,z,b);c.lookAt(x*3,y*3-.4*2,z*3);}
 for(const sx of[-.14,.14]){const e=mesh(new T.CapsuleGeometry(.025,.08,4,8),mat(0x1a1030),sx,.47,.36,b);e.rotation.z=PI/2;}
 mesh(new T.TorusGeometry(.04,.012,6,12,PI),mat(0x1a1030),-.035,.39,.39,b).rotation.z=PI;mesh(new T.TorusGeometry(.04,.012,6,12,PI),mat(0x1a1030),.035,.39,.39,b).rotation.z=PI;
 const mb=bake(b);outline([mb],.03);
 return {g,body:b,shadow:blob(.4),name:'Moon Mochi'};}
function makeStarling(col){const g=new T.Group(),b=new T.Group();g.add(b);const c=new T.Color(col);
 const core=mesh(new T.SphereGeometry(.24,20,14),new T.MeshBasicMaterial({color:c}),0,0,0,b);
 for(let i=0;i<5;i++){const a=i/5*TAU,s=mesh(new T.ConeGeometry(.07,.2,8),new T.MeshBasicMaterial({color:c}),Math.sin(a)*.27,Math.cos(a)*.27,0,b);s.rotation.z=-a;}
 for(const sx of[-.08,.08]){const e=eye(.04);e.position.set(sx,.04,.21);b.add(e);}
 const gl=glow(c,1.4,.85);b.add(gl);return {g,body:b,shadow:blob(.25),name:'Starling',core,gl};}
