'use strict';
/* Squish Cosmos 3D world, part 6 of 10: the worlds and player at start-up, the lessons, eggs and Pet Book, settings and Save Codes.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- player, pets, worlds ---------- */
const WORLDS={outdoor:buildOutdoor(),nursery:buildNursery(),moon:buildMoon(),solar:buildSolarWalk()};
/* E4: orbit zones are built the first time the player goes there (ensureWorld), not at start-up */
const ZONE_NAMES=Object.keys(ZONES).filter(z=>CUR.stations.some(q=>q.world===z&&q.slot!=null));let zonesBuilt=0;
buildBossPod(WORLDS.solar,1,0,-16);buildMissionTerminal(WORLDS.solar,1,-5,21);zoneRefresh();
let W=WORLDS.outdoor;
/* ---------- WORLDv5 curriculum bridge: the original v7 lessons, unchanged, met at 3D stations ----------
   Text, checks and questions come only from curriculum.js, which tools/build-world-curriculum.js copies from
   tools/v7-content.json. Nothing here rewrites them. Rewards follow the original 13.3 contract (v7Award). */
const learnRec=id=>SAVE.learn[id]||(SAVE.learn[id]={});
const learnClear=id=>['tested','learned'].includes((SAVE.learn[id]||{}).s);
function learnAward(id,mode,pass){const r=learnRec(id),was=learnClear(id);let dust=0;r.last=pass?'pass':'fail';   // same rules as the original game's v7Award
 if(pass){if(mode==='test'){if(!was){r.s='tested';r.first=r.first||'t';dust=40;}}else{if(!was){r.first=r.first||'n';dust=60;}else dust=10;r.s='learned';}}
 else if(!was)r.s='needs';r.at=Date.now();return dust;}
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function learnPick(L){const g=L.testout;if(g&&g.A&&g.B)return [shuf(g.A.slice())[0],shuf(g.B.slice())[0]].map(id=>QBANK[id]).filter(Boolean);return shuf(L.qs.slice()).slice(0,2).map(id=>QBANK[id]);}
// the physical activity next to a station counts as "tried it" (free; never required to read or check)
function learnAct(kind){for(const s of CUR.stations){if(s.activity!==kind||s.world!==W.name)continue;const r=learnRec(s.lesson);if(r.act)continue;r.act=1;persist();postRefresh();
 // Solar model observations should remain readable; an automatic lesson toast would hide them after 900 ms.
 /* WORLDv18.1: the tip waits until the activity's own reaction has gone (it replaced the Drop Tower's "same moment" after 0.9 s) */
 if(W.name!=='solar'&&!kind.startsWith('bench-'))softToast(`📘 That connects to the lesson "${LES[s.lesson].title}". Its post is nearby, if you want it.`,5200);}}
// lesson posts: a small lectern with a gem that shows the state (new, tried, read, cleared)
const POSTS=[];
function buildPosts(only){for(const s of CUR.stations){if(only&&s.world!==only)continue;const Wd=WORLDS[s.world],L=LES[s.lesson];if(!Wd||!L)continue;const g=new T.Group();g.position.set(s.x,0,s.z);Wd.scene.add(g);
  mesh(new T.CylinderGeometry(.42,.5,.18,16),mat(0x3a2f7a),0,.09,0,g);mesh(new T.CylinderGeometry(.09,.11,1.05,10),mat(0xcfc3ff),0,.7,0,g);
  const book=mesh(new T.BoxGeometry(.62,.08,.46),mat(0x5aaeff),0,1.26,0,g);book.rotation.x=-.5;mesh(new T.BoxGeometry(.56,.085,.4),mat(0xffffff),0,1.3,.01,g).rotation.x=-.5;
  const gem=mesh(new T.OctahedronGeometry(.17),new T.MeshBasicMaterial({color:0x9aa0c8}),0,1.78,0,g);const lb=label('📘 '+L.title,{h:.42});lb.position.set(0,2.25,0);g.add(lb);
  Wd.circles.push({x:s.x,z:s.z,r:.5,top:9});const P0={s,g,gem,W:Wd};POSTS.push(P0);
  Wd.items.push({id:'lesson-'+s.lesson,x:s.x,z:s.z,size:.45,reach:1.15,cue:true,top:2.1,label:()=>`Open the lesson "${L.title}"`,ok:()=>true,act:()=>lxOpen(s.lesson)});}
 postRefresh();}
function postRefresh(){for(const p of POSTS){const r=SAVE.learn[p.s.lesson]||{};p.gem.material.color.setHex(learnClear(p.s.lesson)?0xffd76a:r.read?0x45d6a6:r.act?0x5aaeff:0x9aa0c8);}}
function stepPosts(t){for(const p of POSTS)if(p.W===W){p.gem.rotation.y=t*1.2;p.gem.position.y=1.78+Math.sin(t*2)*.05;}}
/* the lesson panel: home, read (slides), check (3 transfer checks), test (2 mission questions), done, about, atlas */
let LX=null;const lxOn=()=>!!LX;
/* REPAIR4 (Dec 6): an Egg Exam in progress can't be replaced by another panel (🐾, 📘, ⚙ or the B/L keys); finish it or press ✕ (the egg is refunded).
   Any other open panel is closed the normal way first, so a mission's Hydrogen is still banked. */
function examBusy(){return !!(LX&&LX.view==='exam'&&SAVE.pendEgg);}
function examBlock(){if(!examBusy())return false;toast(LX.q&&LX.q.res.length?'Finish your Egg Exam first, or press ✕ to stop now and hatch the egg with your score so far.':'Finish your Egg Exam first, or press ✕ to stop it and get your egg back.',4600);return true;}
function lxOpen(id,view){if(!LES[id])return;if(examBlock())return;if(LX)lxClose();if(cardBench)benchCardShow(null);hideCard();speakStop();LX={id,view:view||'home',i:0,atlasO:LES[id].o};$('#lx').classList.add('on');lxRender();}
function lxClose(){speakStop();artStop();
 /* GREV P-13: an Egg Exam closed after its first answer counts as finished with the score so far (the egg hatches);
    closed before any answer, the egg is refunded as before */
 // a boss already at 0 HP is beaten: closing on the last question's feedback gives the win and shows it, as the button does
 if(LX&&LX.view==='boss'&&LX.boss&&LX.boss.hp<=0){finishBossBattle();return;}
 if(LX&&LX.view==='exam'&&SAVE.pendEgg){if(LX.q&&LX.q.res.length){finishExam();return;}refundEgg();}if(LX&&(LX.view==='mission'||LX.view==='boss')){if(LX.view==='boss')LX.m=LX.boss;const h=bankMission();if(h)toast(`+${h} Hydrogen from this round was saved.`,4000);}LX=null;$("#lx").classList.remove("on");usePressed=0;useBuf=0;P.jbuf=0;postRefresh();
 // GREV P-18: focus goes back to whatever opened the panel
 const op=LXFOCUS.opener;LXFOCUS.on=false;LXFOCUS.opener=null;try{if(op&&op.isConnected&&op!==document.body&&op.focus)op.focus({preventScroll:true});}catch(e){}}
/* GREV P-18: the lesson panel keeps keyboard focus inside itself (Tab wraps) and remembers what opened it */
const LXFOCUS={on:false,opener:null};
$('#lx').addEventListener('keydown',e=>{if(e.key!=='Tab'||!LX)return;const f=[...$('#lxBox').querySelectorAll('button:not([disabled]),[href],input:not([disabled]),textarea,select,summary,[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null);
 if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&(document.activeElement===a||!$('#lxBox').contains(document.activeElement))){e.preventDefault();z.focus();}else if(!e.shiftKey&&(document.activeElement===z||!$('#lxBox').contains(document.activeElement))){e.preventDefault();a.focus();}});
function speakStop(){try{if(window.speechSynthesis)speechSynthesis.cancel();}catch(e){}}
// E5: narration as in the original game: speakClean reads formulas, units and symbols as words; speakChunks keeps each piece short
function speakParts(t){const V=window.SQC_SPEECH;return V?V.speakChunks(V.speakClean(t)):[String(t)];}
function speak(t){try{if(!window.speechSynthesis)return false;speechSynthesis.cancel();for(const p of speakParts(t)){const u=new SpeechSynthesisUtterance(p);u.lang='en-US';u.rate=1;u.pitch=1.05;speechSynthesis.speak(u);}return true;}catch(e){return false;}}
/* ---------- E5: the original lesson pictures, diagrams and 2D labs (lessons.js, generated by tools/build-world-lessons.js) ----------
   Loaded the first time a lesson is read. The slide text shown is still the world's own copy (curriculum.js); a picture is
   shown only when the original slide's caption is exactly the same text. The 3D stations stay as they are. */
let ART=null,artP=null,artFail=false; // artFail: they would not load; the slides go on without pictures until a lesson is opened again
function artLoad(){if(ART)return Promise.resolve(ART);if(artP)return artP;
 artP=new Promise((res)=>{const sc=document.createElement('script');sc.src='lessons.js';sc.onload=()=>{try{
  const st=document.createElement('style');st.textContent=window.SQC_LESSONS_CSS||'';document.head.appendChild(st);
  const ALLQ={};for(let o=1;o<=8;o++)ALLQ[o]=JSON.parse(JSON.stringify(CUR.bank.filter(q=>q.id.split('-')[0]===String(o))));
  const SFXMAP={good:'coin',bad:'fizzle',tap:'lever',win:'hatch'};
  ART=window.SQC_LESSONART({esc,shuffle:shuf,sfx:(n)=>{const k=SFXMAP[n]||n;if(SFX[k])SFX[k]();},buzz:()=>{},save:()=>persist(),learnClear1:id=>learnClear(id),
   renderLP:()=>lxRender(),ALLQ,S:{learn:SAVE.learn},scroller:'lxBox'});}catch(e){console.error('lessons',e);ART=null;artFail=true;}res(ART);};
  sc.onerror=()=>{artP=null;artFail=true;sc.remove();res(null);};document.head.appendChild(sc);});return artP;}
// the original slide behind a world slide (same lesson, same number, same words), or null
function artSlide(L,s){if(!ART||!s||s.refresher)return null;const GL=ART.LESSON[L.id],sl=GL&&GL.slides[s.n-1];return sl&&sl[2]===s.cap?sl:null;}
function artSetLP(L,s){const GL=ART.LESSON[L.id];let lp=ART.LP;if(!lp||lp.L!==GL){if(lp&&lp.simM)lp.simM.destroy();lp={L:GL,i:0,tv:{},timer:null,tok:0};ART.LP=lp;}
 if(lp.i!==s.n-1&&lp.simM){lp.simM.destroy();lp.simM=null;}lp.i=s.n-1;return lp;}
function artStop(){if(ART&&ART.LP){if(ART.LP.simM)ART.LP.simM.destroy();ART.LP=null;}}
// the original game's input handlers for lab sliders, the Try-it slider and the probe speed (same behaviour, world elements)
document.addEventListener('input',e=>{const t=e.target,LP=ART&&ART.LP;if(!t||!LP||!t.closest||!t.closest('#lxBox'))return;
 if(t.id&&t.id.startsWith('labr-')){ART.labInput(t);}
 else if(t.id==='lpRange'){LP.tv[LP.i]=+t.value;const st=$('#lpStage');if(st)st.innerHTML=ART.renderScene(LP.L.slides[LP.i][0],ART.lpParams());const al=$('#lpAlt');if(al)al.innerHTML=ART.lpAltHTML();}
 else if(t.id==='lpProbeV'&&LP.sim){LP.sim.v=+t.value;LP.sim.pred=null;LP.sim.msg='';const b=document.getElementById('lpProbeVal');if(b)b.textContent=LP.sim.v.toFixed(2);if(LP.simM){LP.simM.reset();LP.simM.setV(LP.sim.v);}
  document.querySelectorAll('[data-act="ppred"],[data-act="psetv"]').forEach(x=>{x.classList.remove('mint');x.classList.add('ghost');x.disabled=false;});const lb=document.querySelector('[data-act="plaunch"]');if(lb)lb.disabled=true;const rs=document.getElementById('lpProbeRes');if(rs)rs.innerHTML='';}});
// the picture part of a reader slide: the original stage, Try-it slider, chart text, optional math box, probe controls, lab panel
function artHTML(L,s){const sl=artSlide(L,s);if(!sl)return null;const lp=artSetLP(L,s),tr=sl[3]&&sl[3].k?sl[3]:null,lab=!!(sl[3]&&sl[3].lab),probe=sl[0]==='probe',more=sl[1]&&sl[1].more;
 const stage=probe?'<canvas class="probe-cv" id="lpProbe" aria-label="Probe launch simulation"></canvas>':lab?ART.labViewHTML():ART.renderScene(sl[0],ART.lpParams());
 return {top:`<div class="lp-stage${probe?' sim':''}${lab?' lab':''}" id="lpStage">${stage}</div>`+(tr?`<label class="lp-try"><span><b>Try it:</b> ${esc(tr.label)}</span><input type="range" id="lpRange" min="${tr.min}" max="${tr.max}" step="${tr.step}" value="${lp.tv[lp.i]!=null?lp.tv[lp.i]:tr.v}"></label>`:'')+(probe?'':`<div id="lpAlt">${ART.lpAltHTML()}</div>`),
  bottom:(more?`<details class="lp-more fact"><summary><b>${esc(more.title)}</b> <span class="small muted">(not read aloud)</span></summary><p>${esc(more.text)}</p></details>`:'')+(probe?ART.lpProbeHTML():'')+(lab?`<div class="lp-lab" id="lpLab">${ART.labPanelHTML()}</div>`:''),probe,lab};}

function lxPages(L){const r=L.refresher,txt=typeof r==='string'?r:(r&&r.text)||'',ttl=(r&&typeof r==='object'&&r.title)||'Quick refresher';return (txt?[{refresher:true,cap:txt,title:ttl}]:[]).concat(L.slides);}  // Orbits 1-3 and 5-8 store the refresher as text, Orbit 4 as {title,text}
function lxStatus(id){const r=SAVE.learn[id]||{},st=STN[id];return `<div class="lxpips">${st?`<span class="pip ${r.act?'on':''}">🧪 ${r.act?'Tried it':'Try it in the world'}</span>`:''}<span class="pip ${r.read?'on':''}">📖 ${r.read?'Read':'Not read yet'}</span><span class="pip ${learnClear(id)?'gold':''}">${r.s==='tested'?'⚡ Tested out':r.s==='learned'?'✓ Cleared':r.s==='needs'?'↻ Try the check again':'✓ Not cleared yet'}</span></div>`;}
function lxRender(){if(!LX)return;$('#gwPtr').style.display='none';if(!LXFOCUS.on){LXFOCUS.on=true;LXFOCUS.opener=document.activeElement;}const L=LES[LX.id],st=STN[LX.id],box=$('#lxBox');let h=`<button class="x" aria-label="Close" data-lx="close">✕</button>`;
 const eb=`<div class="eyebrow" style="color:${ORB_COL[L.o]}">Orbit ${L.o} · Lesson ${L.n}${st?' · 📍 '+esc(st.place):''}</div>`;
 if(LX.view==='atlas')h+=journalTabs('atlas')+lxAtlas();
 else if(LX.view==='egg')h+=eggPanel(LX.egg);
 else if(LX.view==='book')h+=bookPanel(LX.sel);
 else if(LX.view==='hatch')h+=hatchPanel();
 else if(LX.view==='bossintro')h+=bossIntroPanel();
 else if(LX.view==='bossdone')h+=bossDonePanel();
 else if(LX.view==='cards')h+=journalTabs('cards')+cardsPanel();
 else if(LX.view==='story')h+=journalTabs('story')+storyPanel();
 else if(LX.view==='chapter')h+=chapterPanel();
 else if(LX.view==='card')h+=cardView();
 else if(LX.view==='diploma')h+=diplomaPanel();
 else if(LX.view==='settings')h+=settingsPanel();
 else if(LX.view==='missionintro')h+=missionIntroPanel();
 else if(LX.view==='missiondone')h+=missionDonePanel();
 else if(LX.view==='missions')h+=journalTabs('missions')+missionsJournal();
 else if(LX.view==='elements')h+=journalTabs('elements')+elementsJournal();
 else if(LX.view==='fused')h+=fusedPanel();
 else if(LX.view==='nova')h+=novaPanel();
 else if(LX.view==='reveal')h+=revealPanel();
 else if(LX.view==='boutique')h+=boutiquePanel();
 else if(LX.view==='mods')h+=modsPanel();
 else if(LX.view==='stars')h+=starsPanel();
 else if(LX.view==='home'){h+=eb+`<h2 id="lxT">${esc(L.title)}</h2><p>${esc(L.objective)}</p>${lxStatus(LX.id)}`;
  // BEST step 3: do first. Until the station is done the first button sends you to it; once it is done the panel shows
  // what you found there (the bench's own goal results) and the first button is the quick check. Clearing is unchanged.
  const dn=lessonDone(LX.id),cl=learnClear(LX.id),BD=BDEF[LX.id],bdone=BD&&(SAVE.bench[LX.id]||0)>=BD.goals.length;
  if(bdone){const fs=BD.goals.map(g=>g.yes).filter(Boolean);h+=`<div class="found"><b>🧪 What you found at ${esc(BD.name)}:</b><ul>${fs.map(f=>`<li>${esc(f)}</li>`).join('')}</ul></div>`;}
  else if(st&&!(SAVE.learn[LX.id]||{}).act)h+=`<p class="try">Try it first: ${esc(st.try)}</p>`;else if(st)h+=`<p class="try">${esc(st.why)}</p>`;
  const bRead=`<button class="act${st&&!dn||dn&&!cl?' alt':''}" data-lx="read">▶ Read the lesson (${L.slides.length} slides)</button>`,bChk=`<button class="act${dn&&!cl?'':' alt'}" data-lx="check">✓ Quick check (3)${cl?'':' · +60 ✦'}</button>`,bExp=st&&!dn?`<button class="act" data-lx="goexp">🧪 Do the experiment</button>`:'';
  h+=`<div class="lxbtns">${bExp}${dn&&!cl?bChk+bRead:bRead+bChk}<button class="act alt" data-lx="test">⚡ Test out (2)</button><button class="act alt" data-lx="about">Sources and limits</button><button class="act alt" data-lx="atlas">📘 Learning Atlas</button></div>`;}
 else if(LX.view==='read'){const pg=lxPages(L),i=LX.i,s=pg[i];
  if(!s.refresher&&!ART&&!artFail){h+=eb+`<h2 id="lxT">${esc(L.title)}</h2><p class="lxprog">Loading the lesson pictures…</p>`;artLoad().then(()=>{if(LX&&LX.view==='read')lxRender();});}
  const A=s.refresher?null:artHTML(L,s);LX.art=A;
  h+=eb+`<h2 id="lxT">${esc(L.title)}</h2><div class="lxprog">${s.refresher?'Before you start':`Slide ${s.n} of ${L.slides.length}`}</div><div class="lessonart">${A?A.top:''}<div class="lxslide" data-n="${s.refresher?0:s.n}">${s.refresher?`<b>${esc(s.title)}</b><br>`:''}${esc(s.cap)}</div>${A?A.bottom:''}</div>`;
  if(s.scene==='lab'&&st)h+=`<p class="try">Also in the 3D world: ${esc(st.try)}</p>`;
  if(!s.refresher&&!ART&&artFail)h+=`<p class="model">The pictures for this lesson could not be loaded. The words are all here; open the lesson again when you are connected to see the pictures.</p>`;
  if(!s.refresher&&ART&&!A)h+=`<p class="model">This slide's picture could not be matched to the original lesson, so only its text is shown.</p>`;
  h+=`<div class="lxbtns"><button class="act alt" data-lx="prev" ${i===0?'disabled':''}>◀ Back</button><button class="act alt" data-lx="say">🔊 Read aloud</button>${i<pg.length-1?'<button class="act" data-lx="next">Next ▶</button>':'<button class="act" data-lx="check">✓ Quick check</button>'}</div><button class="act alt sm" data-lx="home">Lesson home</button>`;}
 else if(LX.view==='check'||LX.view==='test'||LX.view==='exam'||LX.view==='boss'||LX.view==='mission'){const Q=LX.q,q=Q.qs[Q.i],ans=Q.pick!=null,ok=ans&&Q.opts[Q.pick]===q.a,last=LX.view==='boss'?(LX.boss.hp<=0||LX.boss.sh<=0):Q.i===Q.qs.length-1;
  h+=LX.view==='mission'?`<div class="eyebrow" style="color:${ORB_COL[LX.o]}">Orbit ${LX.o} · Mission Control</div><h2 id="lxT">Orbit ${LX.o} mission</h2><div class="lxprog">Question ${Q.i+1} of ${Q.qs.length}</div>${streakHTML(LX.m)}`:LX.view==='boss'?`<div class="eyebrow" style="color:#ff4d6d">Orbit ${LX.o} boss battle</div><h2 id="lxT">${esc(LEG.bosses[LX.o].name)}</h2><div class="hpbar"><span style="width:${100*Math.max(0,LX.boss.hp)/LX.boss.max}%"></span></div><div class="lxprog">Boss HP ${Math.max(0,LX.boss.hp)}/${LX.boss.max} · Your shields ${'🛡'.repeat(Math.max(0,LX.boss.sh))}${'·'.repeat(LX.boss.maxSh-Math.max(0,LX.boss.sh))}</div>${streakHTML(LX.boss)}`:LX.view==='exam'?`<div class="eyebrow" style="color:${LEG.eggs[LX.egg].c[0]}">Orbit ${LEG.eggs[LX.egg].orbit} · Egg Exam</div><h2 id="lxT">${esc(LEG.eggs[LX.egg].name)}</h2><div class="lxprog">Question ${Q.i+1} of ${Q.qs.length} · ${Q.res.filter(Boolean).length} right so far${Q.i===0?' · a better score means better odds for a rare pet':''}</div>`:eb+`<h2 id="lxT">${LX.view==='check'?'Quick check':'Test out'}: ${esc(L.title)}</h2><div class="lxprog">Question ${Q.i+1} of ${Q.qs.length}${LX.view==='check'?' · 2 of 3 clears the lesson':' · both right to test out'}</div>`;
  h+=`<p class="lxq">${esc(q.q)}</p>${Q.hint!=null&&!ans?practiceLine(q).replace('📍','💡'):''}<div class="lxans">${Q.opts.map((t,k)=>{let c='ans';if(ans){if(t===q.a)c+=' right';else if(k===Q.pick)c+=' wrong';else c+=' dim';}else if(Q.hint&&Q.hint.includes(k))c+=' gone';
   return `<button class="${c}" data-lx="ans" data-i="${k}" ${ans||(Q.hint&&Q.hint.includes(k))?'disabled':''}><span class="key">${'ABCD'[k]}</span><span>${esc(t)}${ans&&t===q.a?'<span class="sronly"> (right answer)</span>':ans&&k===Q.pick?'<span class="sronly"> (your answer, wrong)</span>':''}</span></button>`;}).join('')}</div>${LX.view==='mission'&&!ans&&Q.hint==null&&Q.opts.length>=3?'<div class="lxbtns"><button class="act alt sm" data-lx="hint">💡 Use a hint (remove 2 answers)</button></div>':''}`;
  if(ans){const why=!ok&&q.fb&&q.fb[Q.opts[Q.pick]];const tch=(q.teaches||[])[0];
   h+=`<section class="lxfb ${ok?'ok':'no'}">${(LX.view==='mission'?LX.m:LX.view==='boss'?LX.boss:{}).ev?`<p class="event">${esc((LX.view==='mission'?LX.m:LX.boss).ev)}</p>`:''}<b>${ok?'Nice!':'Not quite.'}</b>${ok?'':`<p class="rightans">The right answer: ${esc(q.a)}</p>`}${why?`<p>Why not "${esc(Q.opts[Q.pick])}"? ${esc(why)}</p>`:''}<p>${q.t?`<b>${esc(q.t)}.</b> `:''}${esc(q.ex||'')}</p>${!ok&&(LX.view==='mission'||LX.view==='boss')?practiceLine(q):''}
   ${!ok&&tch&&LX.view==='check'?`<button class="act alt sm" data-lx="review" data-n="${tch}">Review this (slide ${tch})</button>`:''}<button class="act" data-lx="qnext">${last?(LX.view==='exam'?'Hatch the egg!':LX.view==='boss'?'See the result':'See results'):'Next question'}</button></section>`;}}
 else if(LX.view==='done'){const D=LX.done;h+=eb+`<h2 id="lxT">${D.pass?(D.mode==='test'?'Tested out!':'Lesson cleared!'):'Not cleared yet'}</h2><p>${D.good} of ${D.n} right.</p>${D.lumNew?viewCardBtn(D.lumNew):''}<p class="reward">${D.dust?`+${D.dust} ✦ stardust`:D.pass?(D.mode==='test'?'Already cleared, so no stardust this time.':''):'No stardust lost. Try again any time.'}</p>`;
  if(!D.pass)h+=`<ul>${D.miss.map(m=>`<li>${esc(m.q)} <i>${esc(m.ex||'')}</i>${m.n?` <button class="act alt sm" data-lx="review" data-n="${m.n}">Review this (slide ${m.n})</button>`:''}</li>`).join('')}</ul>`;
  h+=lxLimits(L)+`<div class="lxbtns">${D.pass?'':`<button class="act" data-lx="${D.mode==='test'?'test':'check'}">${D.mode==='test'?'Try the test-out again':'Try the checks again'}</button><button class="act alt" data-lx="read">Watch again</button>`}<button class="act alt" data-lx="home">Lesson home</button><button class="act alt" data-lx="close">Keep exploring</button></div>`;}
 else if(LX.view==='about'){h+=eb+`<h2 id="lxT">${esc(L.title)}: sources and limits</h2>`+lxLimits(L)+`<button class="act alt" data-lx="home">Lesson home</button>`;}
 box.innerHTML=h;box.scrollTop=0;if(LX&&LX.view==='read'&&LX.art&&LX.art.probe&&ART)ART.lpProbeMount();if(!(LX&&LX.view==='read'))artStop();const f=box.querySelector('.lxfb .act:last-child')||box.querySelector('[data-lx=next],[data-lx=read],[data-lx=exam],[data-lx=equip]');if(f&&!TOUCH)f.focus({preventScroll:true});else{const hd=box.querySelector('#lxT');if(hd){hd.setAttribute('tabindex','-1');hd.focus({preventScroll:true});}}}
function lxLimits(L){return `<h3>Assumptions and limits</h3><ul>${(L.limits||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h3>Sources</h3><ul class="lxsrc">${(L.sources||[]).map(s=>`<li>${s.u?`<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a>`:esc(s.t)}${s.tag?` <span class="proto">[${esc(s.tag)}]</span>`:''}${s.note?` <i>${esc(s.note)}</i>`:''}</li>`).join('')}</ul>`;}
function lxAtlas(){const lessons=CUR.lessons;let h=`<h2 id="lxT">📘 Learning Atlas</h2><p class="model">All ${lessons.length} lessons of the original curriculum. Read any of them, try the quick check or test out. ${CUR.stations.length} also have a station in the 3D world (📍); more places are coming.</p>`;
 for(let o=1;o<=8;o++){const ls=lessons.filter(l=>l.o===o),done=ls.filter(l=>learnClear(l.id)).length;
  h+=`<details ${o===LX.atlasO?'open':''} data-o="${o}"><summary><span style="color:${ORB_COL[o]}">Orbit ${o}</span> · ${esc(CUR.zones[o]||'')} <span class="proto">${done}/${ls.length} cleared</span></summary>${ls.map(l=>{const r=SAVE.learn[l.id]||{};
   return `<button class="lxrow" data-lx="lesson" data-id="${l.id}"><span>${learnClear(l.id)?'✓':r.read?'📖':'○'}</span><span>${esc(l.title)}${STN[l.id]?` <span class="here">📍 ${esc(STN[l.id].place)}</span>`:''}</span></button>`;}).join('')}</details>`;}
 return h;}
function lxStartQuiz(mode){const L=LES[LX.id],qs=mode==='check'?shuf(L.checks.slice()):learnPick(L);
 LX.view=mode;LX.q={mode,qs,i:0,res:[],pick:null,opts:shuf([qs[0].a,...qs[0].w]),shownAt:performance.now(),aid:LX.id+':'+mode+':'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};lxRender();}
function lxFinish(){const Q=LX.q;if(!Q||Q.finished)return;Q.finished=true;if(SAVE.att.includes(Q.aid))return;   // one reward per finished attempt
 const good=Q.res.filter(Boolean).length,pass=Q.mode==='test'?good===Q.qs.length:good>=Math.min(2,Q.qs.length);
 const dust=learnAward(LX.id,Q.mode,pass),lumNew=pass&&lumUnlock(LES[LX.id].lum)?LES[LX.id].lum:null;SAVE.att.push(Q.aid);SAVE.att=SAVE.att.slice(-30);SAVE.dust+=dust;$('#dust').textContent=SAVE.dust;persist();if(pass)SFX.crystal();
 LX.done={mode:Q.mode,pass,good,n:Q.qs.length,dust,lumNew,miss:Q.qs.filter((q,k)=>!Q.res[k]).map(q=>({q:q.q,ex:q.ex,n:(q.teaches||[])[0]}))};LX.view='done';lxRender();}
/* FROM2D: a chosen 2D backup file is read as text and checked like a pasted code */
let fileRequest=0;
$('#lx').addEventListener('change',async e=>{
 if(!LX||e.target.id!=='f2dFile')return;
 const f=e.target.files?.[0];if(!f)return;
 const owner=LX,request=++fileRequest;
 from2dShow({});$('#lxBox [data-lx=restore]')?.remove();
 let result;
 try{result=f.size>3e6?{err:'That file is too large to be a Squish Cosmos backup.'}:readSaveCode(await f.text());}
 catch(err){result={err:'That file could not be read.'};}
 if(request!==fileRequest||LX!==owner||LX.view!=='settings')return;
 from2dShow(result);LX.set.paste='';lxRender();
});
/* REPAIR2: whatever is typed or pasted in the Save Code box is kept when the panel redraws; changing it clears the old check */
$('#lx').addEventListener('input',e=>{if(!LX||!e.target||e.target.id!=='pasteCode')return;fileRequest++;const S2=LX.set=LX.set||{};S2.paste=e.target.value;if(S2.sum||S2.err||S2.obj){S2.sum=S2.err=S2.obj=S2.f2dLeft=null;S2.left=false;const st=$('#lxBox').scrollTop;lxRender();const ta=$('#pasteCode');if(ta){ta.focus();try{ta.setSelectionRange(ta.value.length,ta.value.length);}catch(_){}}$('#lxBox').scrollTop=st;}});
$('#lx').addEventListener('click',e=>{if(!LX)return;const ab=e.target.closest('.lessonart [data-act]');if(ab&&ART&&!ab.disabled){const a=ab.dataset.act;
  if(ART.LABK.includes(a)){ART.labAct(a,ab.dataset);return;}if(['psetv','ppred','plaunch','preset'].includes(a)){ART.lpProbeAct(a,ab.dataset);return;}}
 const b=e.target.closest('[data-lx]');if(!b||b.disabled)return;const a=b.dataset.lx,L=LES[LX.id];
 if(['chkcode','f2d','f2dpin','restore','undorestore','close'].includes(a))fileRequest++;
 if(a==='close')return lxClose();if(a!=='say')speakStop();
 if(a==='home'||a==='about'||a==='atlas'){LX.view=a;if(a==='atlas')LX.atlasO=L.o;}
 else if(a==='lesson'){LX.id=b.dataset.id;LX.view='home';}
 else if(a==='goexp'){GUIDE_PIN=LX.id;guideNow();lxClose();toast('Follow the gold arrow at the top to the station.',4200);return;}
 else if(a==='read'){artFail=false;LX.view='read';LX.i=0;}
 else if(a==='prev'){LX.i=Math.max(0,LX.i-1);}
 else if(a==='next'){LX.i=Math.min(lxPages(L).length-1,LX.i+1);if(LX.i===lxPages(L).length-1){learnRec(LX.id).read=1;persist();}}
 else if(a==='say'){const s=lxPages(L)[LX.i];speak((s.title?s.title+'. ':'')+s.cap);return;}
 else if(a==='review'){artFail=false;LX.view='read';const pg=lxPages(L),k=pg.findIndex(x=>!x.refresher&&x.n===+b.dataset.n);LX.i=k<0?0:k;}
 else if(a==='check'||a==='test')return lxStartQuiz(a);
 else if(a==='exam'){startExam(b.dataset.egg);return;}
 else if(a==='bossgo'){startBossBattle(LX.o);return;}
 else if(a==='arena'){arenaGo(LX.o);return;}
 else if(a==='missiongo'){startMission(LX.o);return;}
 else if(a==='journal'){LX.view=b.dataset.tab;if(LX.view==='atlas')LX.atlasO=LES[LX.id].o;}
 else if(a==='eggtap'){const H=LX.hatch;if(!H||H.taps>=3)return;H.taps++;SFX.crack?SFX.crack():SFX.thunk();if(H.taps===3){H.chargeAt=performance.now();H.timer=setTimeout(()=>hatchShow(),chargeMs(H.res));}}
 else if(a==='eggskip'){const H=LX.hatch;if(!H||performance.now()-H.chargeAt<500)return;hatchShow();return;}
 else if(a==='stars'){starsOpen();return;}
 else if(a==='cstar'){starTap(+b.dataset.i);lxRender();const nx=$('#lxBox .cstar.nx')||$('#lxBox [data-lx=close]');if(nx)nx.focus();return;}
 else if(a==='modbuild'){modBuild(LX.slot,b.dataset.m);}
 else if(a==='beat'){beatToggle();}
 else if(a==='fitbuy'||a==='fitwear'||a==='fitoff'){fitAct(a,b.dataset.f);}
 else if(a==='makenova'){const np=makeNova(b.dataset.k);if(np)LX.novaNew=np;}
 else if(a==='cards'||a==='diploma'){LX.view=a;}
 else if(a==='card'||a==='viewcard'){LX.view='card';LX.card=b.dataset.id;LX.cardNew=a==='viewcard'?b.dataset.id:null;}
 else if(a==='music'){musicSet(b.dataset.k);}
 else if(['plswitch','plnew','plrename','plsetpin','plrmpin'].includes(a)){if(playersAct(a))return;}
 else if(a==='mkcode'){LX.set=Object.assign(LX.set||{},{code:makeSaveCode()});}
 else if(a==='hap'){if(SAVE.hapOff)delete SAVE.hapOff;else SAVE.hapOff=1;persist();buzz('good');}
 else if(a==='devreport'){LX.set=Object.assign(LX.set||{},{rep:deviceReport()});}
 else if(a==='copyrep'){const c=(LX.set||{}).rep;if(c&&!navigator.clipboard)toast('This browser cannot copy here. Select the report and copy it by hand.',4000);else if(c)navigator.clipboard.writeText(c).then(()=>toast('Report copied. Paste it into a message.',4000),()=>toast('Select the report and copy it by hand.',4000));return;}
 else if(a==='copycode'){const c=(LX.set||{}).code;if(c&&!navigator.clipboard)toast('This browser cannot copy here. Select the code and copy it by hand.',4000);else if(c)navigator.clipboard.writeText(c).then(()=>{SAVE.bk=Date.now();persist();toast('Save Code copied. Paste it somewhere safe.',4000);if(LX&&LX.view==='settings')lxRender();},()=>toast('Select the code and copy it by hand.',4000));return;}
 else if(a==='savefile'){const c=(LX.set||{}).code;if(!c)return;try{const u=URL.createObjectURL(new Blob([c+'\n'],{type:'text/plain'})),ln=document.createElement('a');
  ln.href=u;ln.download='squish-cosmos-backup-'+today()+'.txt';document.body.appendChild(ln);ln.click();ln.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  toast('Download requested. Check that the file is saved and opens before relying on it.',6500);}catch(e){toast('This browser would not save a file. Use Copy instead.',4000);}return;}
 else if(a==='chkcode'){const t=$('#pasteCode').value,r=readSaveCode(t);LX.set=Object.assign(LX.set||{},{paste:t,err:r.err||null,sum:r.sum||null,obj:r.clean||null,left:!!r.left,f2dLeft:r.from2d||null,f2dPin:null});}
 else if(a==='f2d'){from2dShow(from2dPick(b.dataset.id));}
 else if(a==='f2dpin'){from2dShow(from2dPick(b.dataset.id,($('#f2dPin')||{}).value||''));}
 else if(a==='restore'){const o=(LX.set||{}).obj;if(o)restoreSave(o);return;}
 else if(a==='undorestore'){undoRestore();return;}
 else if(a==='book'){LX.view='book';LX.sel=null;}
 else if(a==='pet'){LX.view='book';LX.sel=b.dataset.id;}
 else if(a==='equip'){const mine=SAVE.pets.filter(p=>p.id===b.dataset.id),one=b.dataset.u?mine.find(p=>p.u===+b.dataset.u):mine[mine.length-1];if(one){SAVE.active=one.u;persist();petsRefresh();toast(`${CRE[b.dataset.id].name} is following you now!`,4000);}LX.view='book';LX.sel=b.dataset.id;}
 else if(a==='unequip'){SAVE.active=null;persist();petsRefresh();LX.view='book';}
 else if(a==='ans'){const Q=LX.q;if(Q.pick!=null||performance.now()-Q.shownAt<400)return;Q.pick=+b.dataset.i;const q=Q.qs[Q.i],ok=Q.opts[Q.pick]===q.a;Q.res[Q.i]=ok;
  if(Q.mode==='check'){SAVE.xq[q.id]={ok,at:Date.now()};persist();}if(Q.mode==='exam'&&SAVE.pendEgg){SAVE.pendEgg.n=Q.res.filter(x=>x!=null).length;SAVE.pendEgg.ok=Q.res.filter(Boolean).length;persist();}if(Q.mode==='boss'){bossAnswer(ok);questionAnswered(LX.boss,q,ok);}if(Q.mode==='mission')questionAnswered(LX.m,q,ok,Q.hint!=null);(ok?SFX.coin:SFX.fizzle)();}
 else if(a==='hint'){const Q=LX.q;if(Q.mode!=='mission'||Q.pick!=null||Q.hint!=null||Q.opts.length<3)return;const q=Q.qs[Q.i],wr=shuf(Q.opts.map((o,k)=>o===q.a?-1:k).filter(k=>k>=0));Q.hint=wr.slice(0,Math.min(2,wr.length-1));SFX.lever();}
 else if(a==='qnext'){const Q=LX.q;if(Q.pick==null)return;if(Q.mode==='boss'&&(LX.boss.hp<=0||LX.boss.sh<=0))return finishBossBattle();if(Q.mode==='mission'&&Q.i===Q.qs.length-1)return finishMission();if(Q.mode==='boss'&&Q.i===Q.qs.length-1){Q.qs=shuf(Q.qs.slice());Q.i=-1;}if(Q.mode!=='boss'&&Q.mode!=='mission'&&Q.i===Q.qs.length-1)return Q.mode==='exam'?finishExam():lxFinish();Q.i++;Q.pick=null;Q.hint=null;Q.opts=shuf([Q.qs[Q.i].a,...Q.qs[Q.i].w]);Q.shownAt=performance.now();}
 lxRender();});

/* ---------- WORLDv6 D1: the original eggs, Egg Exam, hatching, Pet Book and pets (data from legacy.js) ----------
   Odds, rarity tiers, shiny odds, egg prices and creatures are the original game's own values. A better exam score only
   improves the odds; it never takes anything away. An exam left before its first answer is refunded; after that, leaving it hatches the egg
   with the score so far (GREV P-13). */
function rollHatch(egg,score){const row=LEG.odds[Math.max(0,Math.min(5,score))];let r=Math.random()*100,rar=LEG.tiers[0];
 for(let i=0;i<LEG.tiers.length;i++){if((r-=row[i])<0){rar=LEG.tiers[i];break;}}
 const pool=rar==='cosmic'?LEG.creatures.filter(c=>c.egg==='any'):LEG.creatures.filter(c=>c.egg===egg&&c.rar===rar);const c=pool[Math.floor(Math.random()*pool.length)];
 const shiny=Math.random()<1/shinyOdds();return {c,shiny,isNew:!(SAVE.cr[c.id]||{}).n};}
function examQs(o){const pool=CUR.bank.filter(q=>q.id.split('-')[0]===String(o));return shuf(pool.slice()).slice(0,5);}
function startExam(egg){const E=LEG.eggs[egg];if(!E||SAVE.pendEgg)return false;if(!orbitOpen(E.orbit)){toast(`The ${E.name} opens after you beat the Orbit ${E.orbit-1} boss.`,5600);return false;}const free=(SAVE.free[egg]||0)>0;
 if(free)SAVE.free[egg]--;else{if(SAVE.dust<E.cost){toast(`The ${E.name} costs ${E.cost} ✦. You have ${SAVE.dust} ✦: try the experiment benches and lessons for more.`,5600);return false;}SAVE.dust-=E.cost;$('#dust').textContent=SAVE.dust;}
 SAVE.pendEgg={egg,free};persist();const qs=examQs(E.orbit);
 LX={id:CUR.lessons.find(l=>l.o===E.orbit).id,view:'exam',i:0,egg,q:{mode:'exam',qs,i:0,res:[],pick:null,opts:shuf([qs[0].a,...qs[0].w]),shownAt:performance.now(),aid:'egg:'+egg+':'+Date.now().toString(36)}};
 hideCard();$('#lx').classList.add('on');lxRender();return true;}
function hatchEgg(egg,score){const res=rollHatch(egg,score);const r=SAVE.cr[res.c.id]||{n:0,s:0};r.n++;if(res.shiny)r.s++;SAVE.cr[res.c.id]=r;
 const pet={u:SAVE.nu++,id:res.c.id,sh:res.shiny?1:0,at:Date.now(),age:0,xp:0,nova:0,needs:[]};SAVE.pets.push(pet);if(SAVE.active==null)SAVE.active=pet.u;delete SAVE.pendEgg;persist();petsRefresh();return {res,pet};}
function finishExam(){const Q=LX.q;if(!Q||Q.finished)return;Q.finished=true;const score=Q.res.filter(Boolean).length,egg=LX.egg;
 const {res,pet}=hatchEgg(egg,score);
 LX.view='reveal';LX.hatch={res,score,pet,taps:0};lxRender();}
function shinyOdds(){return (LEG.shinyOdds||500)/(SAVE.mods.includes('beacon')?2:1);}   /* original: 1 in 500, 1 in 250 with the Rainbow Beacon */
function refundEgg(){const pe=SAVE.pendEgg;if(!pe)return;
 /* GREV P-13: an exam left part-way after at least one answer (tab closed or reloaded) hatches with the score so far */
 if(pe.n>0&&LEG.eggs[pe.egg]){const sc=Math.min(pe.ok||0,pe.n),{res}=hatchEgg(pe.egg,sc);
  setTimeout(()=>toast(`Your ${LEG.eggs[pe.egg].name} exam was left part-way, so it hatched with your score so far (${sc} right): ${CRE[res.c.id]?CRE[res.c.id].name:'a new pet'} joined your pets!`,6500),1200);return;}const E=LEG.eggs[pe.egg];if(E){if(pe.free)addStock(SAVE.free,pe.egg,1);else SAVE.dust+=E.cost;}delete SAVE.pendEgg;persist();
 setTimeout(()=>toast(`Your ${E?E.name:'egg'} exam was left part-way, so the egg was refunded.`,5600),1200);}
const rarCol=k=>(LEG.rar[k]||{}).col||'#ffffff',rarLbl=k=>(LEG.rar[k]||{}).label||k;
function eggPanel(egg){const E=LEG.eggs[egg],free=(SAVE.free[egg]||0)>0,row5=LEG.odds[5],row0=LEG.odds[0];
 const owned=LEG.creatures.filter(c=>c.egg===egg),have=owned.filter(c=>(SAVE.cr[c.id]||{}).n).length;
 return `<div class="eyebrow" style="color:${E.c[0]}">Orbit ${E.orbit} egg · ${have}/${owned.length} found</div><h2 id="lxT">${esc(E.name)}</h2><div class="eggart">${E.svg}</div>
 <p>${free?'<b>This one is free!</b> ':''}Hatch it by taking its <b>Egg Exam</b>: 5 questions from Orbit ${E.orbit}. A better score gives better odds for a rare pet. Every score hatches a pet. Once you answer the first question, closing the exam hatches the egg with your score so far.</p>
 <table class="odds"><tr><th>Score</th>${LEG.tiers.map(t=>`<th style="color:${rarCol(t)}">${esc(rarLbl(t))}</th>`).join('')}</tr>${[0,3,5].map(s=>`<tr><td>${s}/5</td>${LEG.odds[s].map(p=>`<td>${p}%</td>`).join('')}</tr>`).join('')}</table>
 ${orbitOpen(E.orbit)?'':`<p class="try">Opens after you beat the Orbit ${E.orbit-1} boss (in the Orbit ${E.orbit-1} zone).</p>`}<div class="lxbtns"><button class="act" data-lx="exam" data-egg="${egg}" ${(!free&&SAVE.dust<E.cost)||!orbitOpen(E.orbit)?'disabled':''}>🥚 ${free?'Take the Egg Exam (free)':`Take the Egg Exam (${E.cost} ✦)`}</button><button class="act alt" data-lx="book">🐾 Pet Book</button></div>${!free&&SAVE.dust<E.cost?`<p class="model">You have ${SAVE.dust} ✦. Solve experiment-bench goals (+5 each) and clear lessons (+60) to earn more.</p>`:''}`;}
function bookPanel(sel){let h=`<h2 id="lxT">🐾 Pet Book</h2><p class="model">${Object.keys(SAVE.cr).length} of ${LEG.creatures.length} creatures found. Tap one you own to see it, or make it your follower.</p>`;
 if(sel&&CRE[sel]){const c=CRE[sel],r=SAVE.cr[sel]||{},mine=SAVE.pets.filter(p=>p.id===sel),act=SAVE.pets.find(p=>p.u===SAVE.active);
  h=`<div class="eyebrow" style="color:${rarCol(c.rar)}">${esc(rarLbl(c.rar))}${r.s?' · ✨ shiny':''}</div><h2 id="lxT">${esc(c.name)}</h2><div class="eggart">${c.svg}</div><p>${esc(c.fact||'')}</p>${c.about?`<p class="model">${esc(c.about)}</p>`:''}<p>You have ${mine.length}.</p>${mine.map(p=>`<p class="model">${esc(petLabel(p))}: ${esc(AGES[p.age||0]||'')}${(p.age||0)<5?` (growth ${p.xp||0}/${AGE_AT[(p.age||0)+1]})`:''}${p.needs&&p.needs.length?` · needs: ${p.needs.map(n=>esc(NEEDS[n].label)+' → '+esc(NEED_PLACE[n].where)).join('; ')}`:''}${p.u===SAVE.active?' · following you':mine.length>1?` <button class="act alt sm" data-lx="equip" data-id="${sel}" data-u="${p.u}">Follow me<span class="sronly">: ${esc(petLabel(p))}, ${esc(AGES[p.age||0]||'')}</span></button>`:''}</p>`).join('')}
   <div class="lxbtns">${act&&act.id===sel?'<button class="act alt" data-lx="unequip">Send it home</button>':`<button class="act" data-lx="equip" data-id="${sel}">Make it my follower</button>`}<button class="act alt" data-lx="book">Back to the book</button></div>`;return h;}
 for(const k of EGG_KEYS.concat(['any'])){const list=LEG.creatures.filter(c=>c.egg===k);if(!list.length)continue;
  h+=`<h3>${k==='any'?'Rarest of all':esc(LEG.eggs[k].name)}</h3><div class="book">${list.map(c=>{const r=SAVE.cr[c.id];return r&&r.n?`<button class="bk" data-lx="pet" data-id="${c.id}" style="--rc:${rarCol(c.rar)}">${c.svg}<span>${esc(c.name)}${r.n>1?` ×${r.n}`:''}</span></button>`:`<div class="bk sil" aria-label="not found yet">${c.svg}<span>???</span></div>`;}).join('')}</div>`;}
 return h+`<div class="lxbtns"><button class="act alt" data-lx="cards">🃏 Scientist cards (${SAVE.lum.length}/${LEG.lums.length})</button>${SAVE.grad?'<button class="act" data-lx="diploma">🎓 Diploma</button>':''}</div>`;}
function hatchPanel(){const H=LX.hatch,c=H.res.c,big=['ultra','legendary','cosmic'].includes(c.rar)||H.res.shiny;
 return `<div class="eyebrow">Egg Exam: ${H.score}/5 right</div><h2 id="lxT" style="color:${rarCol(c.rar)}">${H.res.isNew?'New! ':''}${esc(c.name)}</h2><div class="eggart hatch${big?' big':''}">${c.svg}</div>
 <p><b style="color:${rarCol(c.rar)}">${esc(rarLbl(c.rar))}</b>${H.res.shiny?' · ✨ Shiny!':''}</p><p>${esc(c.fact||'')}</p>
 <div class="lxbtns"><button class="act" data-lx="equip" data-id="${c.id}">Make it my follower</button><button class="act alt" data-lx="book">🐾 Pet Book</button><button class="act alt" data-lx="close">Keep exploring</button></div>`;}
// a 3D squish built from the creature's own description (shape, colours, eyes, features)
function makeCreature3D(c){const g=new T.Group(),sh={round:[1,1,1],wide:[1.25,.85,1.1],small:[.75,.8,.75],big:[1.3,1.2,1.25]}[c.shape]||[1,1,1];
 const col=Array.isArray(c.body)?c.body:['#ffb84d','#fff1c2'],bodyM=TM({color:new T.Color(col[0])}),bellyM=TM({color:new T.Color(col[1])});
 const body=mesh(new T.SphereGeometry(.42,22,16),bodyM,0,.42*sh[1],0,g);body.scale.set(sh[0],sh[1],sh[2]);
 mesh(new T.SphereGeometry(.3,18,12),bellyM,0,.36*sh[1],.16*sh[2],g).scale.set(sh[0]*.9,sh[1]*.85,.7);
 const eyeM=new T.MeshBasicMaterial({color:0x1a1030}),wM=new T.MeshBasicMaterial({color:0xffffff});
 for(const sx of [-1,1]){mesh(new T.SphereGeometry(c.eyes==='star'?.075:.065,10,8),eyeM,sx*.14*sh[0],.5*sh[1],.36*sh[2],g);mesh(new T.SphereGeometry(.022,6,6),wM,sx*.14*sh[0]+.02,.53*sh[1],.42*sh[2],g);}
 const F=c.f||[],acc=new T.Color(c.ring||c.stripe||c.spot||c.ray||c.glow||col[1]);
 if(F.includes('rings')||F.includes('vring')){const r=mesh(new T.TorusGeometry(.62*sh[0],.04,8,32),TM({color:acc}),0,.42*sh[1],0,g);r.rotation.x=F.includes('vring')?0.2:PI/2.3;}
 if(F.includes('stripes')){for(const y of [.32,.52])mesh(new T.TorusGeometry(.41*sh[0],.03,6,28),TM({color:new T.Color(c.stripe||col[1])}),0,y*sh[1],0,g).rotation.x=PI/2;}
 if(F.includes('halo')||F.includes('rays')||c.glow){const gl=glow(new T.Color(c.glow||c.ray||col[1]).getHex(),1.8,.5);gl.position.y=.42*sh[1];g.add(gl);}
 if(F.includes('spots')||F.includes('craters')||F.includes('redspot')){const sm=TM({color:new T.Color(c.spot||(F.includes('redspot')?'#c0442a':'#000000')).lerp(new T.Color(col[0]),c.spot?0:.6)});for(const [x,y,z] of [[.25,.62,.18],[-.28,.3,.22],[.3,.25,.2]])mesh(new T.SphereGeometry(.06,8,6),sm,x*sh[0],y*sh[1],z*sh[2],g);}
 if(F.includes('flame')||F.includes('foxtail')){const t=mesh(new T.ConeGeometry(.14,.5,10),TM({color:new T.Color(F.includes('foxtail')?col[0]:'#8fd9ff')}),0,.35*sh[1],-.48*sh[2],g);t.rotation.x=-PI/2.4;}
 if(F.includes('foxears')||F.includes('ears')){for(const sx of [-1,1])mesh(new T.ConeGeometry(.08,.2,8),bodyM,sx*.2*sh[0],.82*sh[1],0,g);}
 if(F.includes('antenna')){mesh(new T.CylinderGeometry(.015,.015,.25,6),mat(0xcfc3ff),0,.92*sh[1],0,g);mesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0xff4d6d}),0,1.06*sh[1],0,g);}
 if(F.includes('panels')){for(const sx of [-1,1])mesh(new T.BoxGeometry(.32,.03,.18),mat(0x3a5fbf),sx*.62*sh[0],.45*sh[1],0,g);}
 if(F.includes('sparkle')){const sp=glow(0xffffff,.5,.9);sp.position.set(.32,.86*sh[1],0);g.add(sp);}
 const shadow=new T.Mesh(new T.CircleGeometry(.4*sh[0],20),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.25,depthWrite:false}));shadow.rotation.x=-PI/2;
 return {g,shadow,body,name:c.name,sh};}
let petFollower=null;
function petsRefresh(){const act=SAVE.pets.find(p=>p.u===SAVE.active),want=act?act.id:null;
 if(petFollower&&petFollower.cid===want&&petFollower.u===(act&&act.u))return;
 if(petFollower){if(RIDE===petFollower)rideOff();const i=pets.indexOf(petFollower);if(i>=0)pets.splice(i,1);W.scene.remove(petFollower.o.g,petFollower.o.shadow);petFollower.hearts.forEach(heartGone);petFollower.hearts=[];petFollower=null;}
 if(!want||!CRE[want])return;const o=makeCreature3D(CRE[want]);if(act.sh){o.g.traverse(m=>{if(m.material&&m.material.emissive){m.material=m.material.clone();m.material.emissive=new T.Color(0xffe680);m.material.emissiveIntensity=.25;}});}
 if(act.fit)o.g.add(fitAccessory(act.fit,o.sh));o.g.scale.setScalar(.8+.08*(act.age||0));if(act.nova){o.g.traverse(m=>{if(m.material&&m.material.emissive){m.material=m.material.clone();m.material.emissive=new T.Color(act.nova===2?0xff7ad9:0x7af0ff);m.material.emissiveIntensity=.35;}});const gl=glow(act.nova===2?0xff7ad9:0x7af0ff,2.2,.45);gl.position.y=.4;o.g.add(gl);}
 const pt={o,cid:want,x:P.x+.6,z:P.z+2.2,y:0,f:P.f,hop:0,side:0,dist:2.6,cheer:1,hearts:[],follow:true};pt.u=act.u;pets.push(pt);W.scene.add(o.g,o.shadow);petFollower=pt;needChip();}

/* ---------- WORLDv6 D3: settings: the original music, Save Codes (with a backup), offline ---------- */
// the original public-domain tracks (legacy.js), played by a small scheduler; off unless the player picks one
const MUS={key:null,timer:0,t0:0,next:0,gain:null};
function musicNote(ev,at){const [t,f,d,w,v,a]=ev,o=AC.createOscillator(),g=AC.createGain();o.type=w||'sine';o.frequency.setValueAtTime(f,at);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime((v||.4)*.5,at+(a||.02));g.gain.exponentialRampToValueAtTime(.0005,at+Math.max(.05,d));o.connect(g);g.connect(MUS.gain);o.start(at);o.stop(at+d+.05);}
function musicTick(){const tr=LEG.music&&LEG.music[MUS.key];if(!tr||!AC||!tr.ev.length||!(tr.len>0))return;const now=AC.currentTime,until=now+1.2;
 while(MUS.t0+tr.len<now){MUS.t0+=tr.len;MUS.next=0;} // after a pause, rejoin the loop instead of playing a backlog
 for(let k=0;k<4000;k++){if(MUS.next>=tr.ev.length){MUS.next=0;MUS.t0+=tr.len;}const ev=tr.ev[MUS.next],at=MUS.t0+ev[0];if(at>until)break;if(at>=now-.02)musicNote(ev,at);MUS.next++;}}
function musicStop(){clearInterval(MUS.timer);MUS.timer=0;if(MUS.gain){try{MUS.gain.disconnect();}catch(e){}}MUS.gain=null;MUS.key=null;}
function musicPlay(key){musicStop();beatStop();if(!key||!LEG.music||!LEG.music[key]||!AC||!SAVE.sound)return;MUS.key=key;MUS.gain=AC.createGain();MUS.gain.gain.value=.16;MUS.gain.connect(AC.destination);MUS.t0=AC.currentTime+.15;MUS.next=0;musicTick();MUS.timer=setInterval(musicTick,400);}
function musicSet(key){SAVE.music=key||null;persist();audio();musicPlay(SAVE.music);musUI();}
document.addEventListener('visibilitychange',()=>{if(document.hidden){musicStop();beatStop();}else if(SAVE.music&&AC&&SAVE.sound)musicPlay(SAVE.music);});
// Save Codes: the whole world save as text, to move between browsers (Safari and the Home Screen app keep separate storage)
const SC_PREFIX='SQW1:';
function makeSaveCode(){const j=JSON.stringify(SAVE);return SC_PREFIX+btoa(unescape(encodeURIComponent(j)));}
function readSaveCode(t){if(PARTS_MISSING)return {err:PARTS_TEXT};t=String(t||'').replace(/\s+/g,'');if(!t.startsWith(SC_PREFIX)){const s2=window.SQC_FROM2D&&SQC_FROM2D.decodeCode(t,atob);if(s2)return from2dCheck(s2);return {err:'That is not a Squish Cosmos world Save Code (it should start with SQW1:).'};}if(t.length>3e6)return {err:'That code is too long.'};
 let o;try{o=JSON.parse(decodeURIComponent(escape(atob(t.slice(SC_PREFIX.length)))));}catch(e){return {err:'That code is damaged or incomplete. Copy the whole code and try again.'};}
 if(!o||typeof o!=='object'||Array.isArray(o)||!('dust' in o))return {err:'That code does not hold a world save.'};
 /* REPAIR2 (Dec 6): a code is cleaned by the same rules as a stored save before anything is shown or restored; the summary counts only what will really be kept */
 const c=cleanSave(o);if(cleanErr)return {err:'That code holds values this game can\'t use, so it can\'t be restored. Nothing was changed.'};
 const lostStock=['free','el'].some(k=>Object.entries(o[k]||{}).some(([id,v])=>c[k][id]!==v));
 const n=(v)=>Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:0,left=lostStock||n(o.pets)>c.pets.length||n(o.learn)>n(c.learn)||n(o.beaten)>c.beaten.length||n(o.cr)>n(c.cr);
 return {o,clean:c,left,sum:`${c.dust} ✦, ${c.pets.length} pets, ${n(c.learn)} lessons started, ${c.beaten.length} bosses beaten`};}
/* FROM2D (Dec 11, 2026; the 3D world becomes the main game): a player's progress from the 2D game, checked by the same cleaning
   rules before anything is shown or restored. The 2D game's sqc2.* saves are only read, never written (from2d.js). */
function from2dCheck(state){if(PARTS_MISSING)return {err:PARTS_TEXT};const F=window.SQC_FROM2D;if(!F)return {err:'The copy-over tool did not load. Reload the page and try again.'};
 const w=F.toWorld(state,Date.now());if(!w)return {err:'That save has no 2D game progress in it.'};const c=cleanSave(w);if(cleanErr)return {err:'That 2D save holds values this world can\'t use, so it can\'t be brought over. Nothing was changed.'};
 const n=(v)=>Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length:0,left=n(w.pets)>c.pets.length||n(w.learn)>n(c.learn)||n(w.cr)>n(c.cr);
 return {o:w,clean:c,left,from2d:F.leftBehind(state),sum:`${c.dust} ✦, ${c.pets.length} pets, ${n(c.learn)} lessons started, ${c.beaten.length} bosses beaten (from the 2D game)`};}
function from2dPlayers(){try{return window.SQC_FROM2D?SQC_FROM2D.listPlayers(localStorage):[];}catch(e){return [];}}
const F2D_TRIES={n:0,until:0};
function from2dPanel(S2){const ps=from2dPlayers();let h=`<h3>Bring your progress from the 2D game</h3>`;
 if(SAVE.from2d)h+=`<p class="model">2D game progress was brought into this world on ${esc(new Date(SAVE.from2d).toLocaleDateString())}.</p>`;
 h+=`<p class="model">The 3D world is becoming the main Squish Cosmos game. Your pets, stardust, lessons, bosses and cards from the 2D game can come with you. The 2D game keeps its own copy, untouched.</p>`;
 if(ps.length)h+=`<div class="lxbtns">${ps.map(p=>`<button class="act alt" data-lx="f2d" data-id="${esc(p.id)}">Bring over ${esc(p.name)}${p.hasPin?' 🔒':''}</button>`).join('')}</div>`;
 else h+=`<p class="model">There is no 2D game progress in this browser. In the 2D game, open Settings and download a backup or copy a Save Code, then paste it in the Save Code box below or choose the backup file here.</p>`;
 if(S2.f2dPin){const p=ps.find(x=>x.id===S2.f2dPin);if(p)h+=`<p>Type ${esc(p.name)}'s 4-number PIN from the 2D game:</p><input id="f2dPin" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="PIN"><div class="lxbtns"><button class="act" data-lx="f2dpin" data-id="${esc(p.id)}">Check the PIN</button></div>`;}
 h+=`<div class="lxbtns"><label class="act alt filepick">Choose a 2D backup file<input type="file" id="f2dFile" class="sronly" accept=".txt,text/plain"></label></div>`;
 return h;}
function from2dPick(id,pin){const p=from2dPlayers().find(x=>x.id===id);if(!p)return {err:'That player is no longer saved in this browser.'};
 if(p.hasPin){const now=Date.now();if(now<F2D_TRIES.until)return {err:'Too many wrong PINs. Wait a minute and try again.',pin:id};if(pin==null)return {pin:id};
  if(!SQC_FROM2D.pinOk(p,pin)){if(++F2D_TRIES.n>=5){F2D_TRIES.n=0;F2D_TRIES.until=now+60000;}return {err:'That PIN doesn\'t match.',pin:id};}F2D_TRIES.n=0;}
 return from2dCheck(p.state);}
function from2dShow(r){LX.set=Object.assign(LX.set||{},{f2dPin:r.pin||null,err:r.err||null,sum:r.sum||null,obj:r.clean||null,left:!!r.left,f2dLeft:r.from2d||null});}
const BAK=SKEY+'.bak';
function replacePlayerSave(nextText, undo=false) {
  if (GATE || saveReloadPending || PARTS_MISSING) return false;
  let current, previousBackup, wroteBackup = false;
  try {
    current = localStorage.getItem(SKEY);
    if (!saveMatches(current, true)) return false;
    previousBackup = localStorage.getItem(BAK);
    if (undo) nextText = previousBackup;
    if (!nextText || !saveMatches(localStorage.getItem(SKEY), true)) return false;
    if (current) {
      localStorage.setItem(BAK, current);
      wroteBackup = true;
    }
    if (!saveMatches(localStorage.getItem(SKEY), true)) return false;
    localStorage.setItem(SKEY, nextText);
    saveReloadPending = true;
  } catch (e) {
    try {
      if (wroteBackup && localStorage.getItem(SKEY) === current && localStorage.getItem(BAK) === current) {
        if (previousBackup === null) localStorage.removeItem(BAK);
        else localStorage.setItem(BAK, previousBackup);
      }
    } catch (err) { /* keep the recovery copy if another write is unavailable */ }
    toast('This browser would not save. Make a Save Code to keep this tab’s progress.', 5000);
    return false;
  }
  setTimeout(() => location.reload(), 150);
  return true;
}
function restoreSave(o) { return replacePlayerSave(JSON.stringify(o)); }
function undoRestore() { return replacePlayerSave(null, true); }
/* WORLDv18: the Player section of Settings (its buttons are handled in 09-players.js) */
function playersPanel(){const me=playerMe(),many=PL.list.length;
 return `<h3>Player</h3><p class="model">Playing as <b>${esc(me.name)}</b>${me.pin?' 🔒':''}${many>1?` · ${many} players on this device`:''}. Each player has their own pets, stardust and progress.</p>
 <div class="lxbtns"><button class="act" data-lx="plswitch">👥 ${many>1?'Switch player':'Players'}</button>${many<PMAX?'<button class="act alt" data-lx="plnew">＋ New player</button>':''}</div>
 <p class="model">Your name:</p><div class="lxbtns"><input class="nm" id="plRename" maxlength="20" autocomplete="off" value="${esc(me.name)}" aria-label="Your player name"><button class="act alt" data-lx="plrename">Save the name</button></div>
 <h3>PIN lock</h3><p class="model">${me.pin?'🔒 This player opens with a 4-number PIN. It keeps others out casually; it does not encrypt your progress.':"Add a 4-number PIN so other players can't open your progress by accident. It does not encrypt anything. If you forget it, it can't be recovered."}</p>
 <div class="lxbtns"><input class="pin" id="plSetPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="${me.pin?'New PIN':'4 numbers'}" aria-label="${me.pin?'New PIN':'PIN'}"><button class="act ${me.pin?'alt':''}" data-lx="plsetpin">${me.pin?'Change PIN':'Set PIN'}</button>${me.pin?'<button class="act alt" data-lx="plrmpin">Remove PIN</button>':''}</div>`;}
function settingsPanel(){const S2=LX.set||{};let bak=false;try{bak=!!localStorage.getItem(BAK);}catch(e){}
 return `<h2 id="lxT">⚙ Settings</h2>${playersPanel()}<h3>Music</h3><p class="model">Public-domain classics from the original game, played by your device.${SAVE.sound?'':' Sound is off (🔇): turn it on to hear music.'}</p>
 <div class="lxbtns">${[['','Off']].concat(Object.entries(LEG.music||{}).map(([k,t])=>[k,`${t.name} · ${t.by}`])).map(([k,n])=>`<button class="act ${(SAVE.music||'')===k?'':'alt'}" data-lx="music" data-k="${k}" aria-pressed="${(SAVE.music||'')===k}">${esc(n)}</button>`).join('')}</div>
 <h3>Vibration</h3><p class="model">A light tap when you squish a pet, solve a goal or hatch an egg (Android phones; on iPhone, iOS 18 or newer gives one light tap).</p><div class="lxbtns"><button class="act ${SAVE.hapOff?'alt':''}" data-lx="hap" aria-pressed="${!SAVE.hapOff}">📳 Vibration: ${SAVE.hapOff?'off':'on'}</button></div>
 ${from2dPanel(S2)}
 <h3>Save Code</h3>${saveOff||saveFailN?`<p class="no">⚠ Saving isn't working in this browser right now${loadNote==='damaged-kept'?' (your earlier save is being kept exactly as it was)':''}. Make a Save Code below to keep a copy of your progress.</p>`:''}${loadNote==='damaged'?'<p class="model">Your earlier world save couldn\'t be read, so an untouched copy of it was kept on this device.</p>':''}<p class="model"><b>Last backup:</b> ${SAVE.bk?bkAgo(SAVE.bk):'never'}. Your world progress lives in this browser. Make a Save Code to keep a copy or to move it to another browser (on iPhone, Safari and the Home Screen app keep separate progress).</p>
 <div class="lxbtns"><button class="act" data-lx="mkcode">Make a Save Code</button></div>${S2.code?`<textarea class="code" readonly aria-label="Your Save Code">${esc(S2.code)}</textarea><div class="lxbtns"><button class="act" data-lx="copycode">Copy</button><button class="act alt" data-lx="savefile">Save backup file</button></div>`:''}
 <p class="model">To restore, paste a Save Code here:</p><textarea class="code" id="pasteCode" aria-label="Paste a Save Code">${esc(S2.paste||'')}</textarea><div class="lxbtns"><button class="act alt" data-lx="chkcode">Check the code</button></div>
 ${S2.err?`<p class="no">${esc(S2.err)}</p>`:''}${S2.sum?`<p>This code holds: <b>${esc(S2.sum)}</b>.${S2.left?' A few parts this game doesn\'t recognise will be left out.':''}${S2.f2dLeft?' Staying behind in the 2D game: '+esc(S2.f2dLeft.join(', '))+'.':''} Restoring replaces the progress in this browser; your current progress is kept as a backup.</p><div class="lxbtns"><button class="act" data-lx="restore">Yes, restore it</button></div>`:''}
 ${bak?'<div class="lxbtns"><button class="act alt" data-lx="undorestore">Undo the last restore</button></div>':''}
 <h3>Play full screen on iPhone</h3><p class="model">In Safari tap Share (the square with the arrow), then <b>Add to Home Screen</b>. Open Squish World from its icon: no address bar, and it works offline. The Home Screen app keeps its own progress, so make a Save Code here first and restore it there.${isStandalone()?' <b>You are playing the Home Screen app now.</b>':''}</p>
 <h3>Having a problem?</h3><p class="model">Make a device report and send it to the person helping you. It lists this device, how smoothly the game runs and any errors. It has no name and none of your answers.</p>
 <div class="lxbtns"><button class="act alt" data-lx="devreport">📋 Make a device report</button></div>${S2.rep?`<textarea class="code" readonly aria-label="Device report">${esc(S2.rep)}</textarea><div class="lxbtns"><button class="act" data-lx="copyrep">Copy</button></div>`:''}
 <h3>For grown-ups: privacy</h3><p class="model">Player names, pets and progress are stored only in this browser on this device. The game has no accounts, ads, trackers or analytics, and it sends nothing about the player anywhere: it only downloads its own files from this website. The Sources links in a lesson open other websites only when tapped. Clearing this website's data (or the browser removing it) erases the progress, so make a Save Code and keep it somewhere safe.</p>`;}
// BEST1: a plain-text report for a real phone or computer that misbehaves (no name, no answers; nothing is sent)
function deviceReport(){let gpu='?',maxTex='?';try{const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');gpu=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE);}catch(e){}
 const m=renderer.info.memory,r=renderer.info.render,mem=performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576)+' MB':'n/a';let sz=0;try{sz=(localStorage.getItem(SKEY)||'').length;}catch(e){}
 return [`Squish Cosmos 3D world · ${BUILD} · ${new Date().toISOString().slice(0,16)}`,
  `Device: ${navigator.userAgent}`,`Screen: ${innerWidth}×${innerHeight} css px · pixel ratio ${window.devicePixelRatio||1} · touch ${TOUCH?'yes':'no'} · home-screen app ${matchMedia('(display-mode: standalone)').matches||navigator.standalone?'yes':'no'}`,
  `Graphics: ${gpu} · max texture ${maxTex} · context lost ${ctxLosses}×`,
  `Speed: ${PF.fps.toFixed(0)} frames/s (average ${PF.avg.toFixed(1)} ms) · render size ×${renderer.getPixelRatio().toFixed(2)} (quality ${quality.toFixed(2)})`,
  `Scene: ${W.name} · ${r.calls} draw calls · ${Math.round(r.triangles/1000)}k triangles · ${m.geometries} shapes · ${m.textures} textures · worlds built ${Object.keys(WORLDS).length} · memory ${mem}`,
  `Camera: ${cam.mode} · sound ${SAVE.sound?'on':'off'} · music ${SAVE.music||'off'}`,
  `Players on this device: ${PL.list.length}${playerMe().pin?' · this one has a PIN':''}`,
  `Progress: ${SAVE.dust} stardust · ${SAVE.pets.length} pets · ${CUR.lessons.filter(l=>learnClear(l.id)).length}/55 lessons · bosses ${SAVE.beaten.join(',')||'none'} · save ${sz} bytes`,
  `Saving: ${saveOff?'off ('+(loadNote||'blocked')+')':saveFailN?'failing ('+saveFailN+' tries)':'working'}${loadNote==='damaged'?' · an unreadable earlier save was kept':''}`,`Errors: ${ERRS.length?ERRS.join(' | '):'none'}`].join('\n');}
// offline: a service worker, on https or this computer only (never in the test modes unless asked)
if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname))&&(!/wtest/.test(location.hash)||/wtest-sw/.test(location.hash))){navigator.serviceWorker.register('sw.js').catch(()=>{});}

$('#bSet').addEventListener('click',()=>{audio();if(LX&&LX.view==='settings')return lxClose();lxOpen(CUR.lessons[0].id,'settings');});
$('#needChip').addEventListener('click',()=>{audio();const p=activePet();if(p){if(examBlock())return;if(LX)lxClose();LX={id:CUR.lessons[0].id,view:'book',i:0,sel:p.id};hideCard();$('#lx').classList.add('on');lxRender();}});
$('#bPets').addEventListener('click',()=>{audio();if(LX&&LX.view==='book')return lxClose();lxOpen(CUR.lessons[0].id,'book');});
$('#bAtlas').addEventListener('click',()=>{audio();if(LX&&LX.view==='atlas')return lxClose();lxOpen((STN['o1-gravity']?'o1-gravity':CUR.lessons[0].id),'atlas');});
buildPosts();

const cap=makeCaptain(),mochi=makeMochi();let starling=null;
const P={x:W.spawn.x,y:0,z:W.spawn.z,vx:0,vz:0,vy:0,f:W.spawn.f,ground:true,coy:0,jbuf:0,cut:false,walk:0,land:0,r:.45};
const pets=[{o:mochi,x:P.x+1.2,z:P.z+1.4,y:0,f:P.f,hop:0,side:1,dist:1.7,cheer:0,hearts:[]}];
function attach(){W.scene.add(cap.g,cap.shadow);for(const p of pets)W.scene.add(p.o.g,p.o.shadow);}
attach();
function hatchStarling(F,Wd){SFX.hatch();const col=SAVE.starlingColor||'#ffe08a';starling=makeStarling(col);const e=F.egg.position;
 const pt={o:starling,x:e.x,z:e.z,y:.6,f:0,hop:0,side:-1,dist:1.9,cheer:1.5,hearts:[],fly:true};pets.push(pt);Wd.scene.add(starling.g,starling.shadow);
 const bur=glow(new T.Color(col),5,1);bur.position.set(e.x,1,e.z);Wd.scene.add(bur);let k=1;const fade=()=>{k-=.05;bur.material.opacity=k;bur.scale.setScalar(5+(1-k)*4);if(k>0)requestAnimationFrame(fade);else Wd.scene.remove(bur);};fade();
 toast('The egg hatched! A Starling joined you. It glows the colour of the star that warmed it.',5200);}
if(SAVE.hatched){starling=makeStarling(SAVE.starlingColor||'#ffe08a');pets.push({o:starling,x:P.x-1.2,z:P.z+1.4,y:.6,f:P.f,hop:0,side:-1,dist:1.9,cheer:0,hearts:[],fly:true});W.scene.add(starling.g,starling.shadow);}
petsRefresh();refundEgg();if(!SAVE.pets.length&&(SAVE.free.solar||0)>0&&!SAVE.eggTip)softToast('Follow the gold arrow at the top: it always shows your next step. Tap it for a hint.',6000,()=>{SAVE.eggTip=1;persist();});
// pets can be petted
Object.values(WORLDS).forEach(world=>world.items.push(petItem()));
Object.values(WORLDS).forEach(cueRings);Object.values(WORLDS).forEach(buildWorldDetails);Object.values(WORLDS).forEach(mergeStatic);
// E4: an orbit zone is built once, on the first visit, with everything the start-up build used to give it
// (benches, 📘 posts, boss pod, Mission Control, Fusion Core and Nova Lab in Orbit 2, petting, cue rings, merged scenery)

/* ---------- needed while the world starts up, so defined here rather than with their own part ---------- */
/* (from 07-home.js) */
function hasMod(id){return SAVE.mods.includes(id);}
/* (from 07-home.js) */
function modsPanel(){const i=LX.slot,m=MODK[SAVE.mods[i]],built=SAVE.mods.filter(Boolean).length;
 if(m)return `<h2 id="lxT">${MOD_LOOK[m.id][0]} ${esc(m.name)}</h2><span class="modicon big">${m.svg||''}</span><p>${esc(m.perk)}</p>${MOD_NOTE[m.id]?`<p class="model">${esc(MOD_NOTE[m.id])}</p>`:''}${m.id==='studio'?`<div class="lxbtns"><button class="act" data-lx="beat">${BEAT_T?'⏹ Stop beat':'▶ Play beat'}</button></div>`:''}<p class="model">Station modules: ${built} / 9 built.</p>`;
 return `<h2 id="lxT">🛠 Build a module</h2><p class="model">Slot ${i+1} of 9 · ${built} / 9 built · You have ${SAVE.dust} ✦.</p><div class="modlist">${MODS.filter(x=>!hasMod(x.id)).map(x=>`<div class="modrow"><span class="modicon">${x.svg||''}</span><span><b>${esc(x.name)}</b><br><span class="model">${esc(x.perk)}${MOD_NOTE[x.id]?` (${esc(MOD_NOTE[x.id])})`:""}</span></span><button class="act" data-lx="modbuild" data-m="${x.id}" ${SAVE.dust<x.cost?'disabled':''}>${x.cost} ✦</button></div>`).join('')}</div>`;}
/* (from 07-home.js) */
function buildScope(W,x,z){const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);mesh(new T.CylinderGeometry(.55,.62,.16,20),mat(0x4a3a9e),0,.08,0,g);
 for(let k=0;k<3;k++){const a=k/3*TAU,l=mesh(new T.CylinderGeometry(.05,.06,1.4,6),mat(0xbfb3e8),Math.sin(a)*.22,.8,Math.cos(a)*.22,g);l.rotation.set(Math.cos(a)*.22,0,-Math.sin(a)*.22);}
 const tube=mesh(new T.CylinderGeometry(.15,.22,1.3,16),mat(0x82c9ff),0,1.65,0,g);tube.rotation.x=-.9;mesh(new T.CylinderGeometry(.17,.17,.2,16),mat(0xffd76a),0,1.65+Math.cos(.9)*.62,-Math.sin(.9)*.62,g).rotation.x=-.9;
 const lb=label('🔭 Stargazing',{h:.5,border:'#82c9ff'});lb.position.set(0,2.9,0);g.add(lb);W.circles.push({x,z,r:.7,top:9});
 W.items.push({id:'scope',x,z,size:.7,reach:1.3,cue:true,top:2.4,label:()=>'Stargaze: connect a constellation',ok:()=>true,act:()=>starsOpen()});}
/* (from 07-home.js) */
function starsOpen(){const c=CONSTS[Math.floor(Math.random()*CONSTS.length)];if(!c)return;LX={id:CUR.lessons[0].id,view:'stars',i:0,cg:{c,next:0,bg:Array.from({length:40},()=>[Math.random()*100,Math.random()*100,Math.random()*.5+.2])}};hideCard();$('#lx').classList.add('on');lxRender();}
/* (from 07-home.js) */
function starsPanel(){const {c,next,bg,res}=LX.cg,n=c.stars.length,done=next>=n,S=c.stars;
 const lines=c.edges.filter(([a,b])=>a<next&&b<next).map(([a,b])=>`<line x1="${S[a][0]}" y1="${S[a][1]}" x2="${S[b][0]}" y2="${S[b][1]}" stroke="#78f0c6" stroke-width="1" stroke-linecap="round"/>`).join('');
 const dots=bg.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".45"/>`).join('');
 const btns=S.map(([x,y],i)=>`<button class="cstar${i<next?' on':''}${i===next?' nx':''}" data-lx="cstar" data-i="${i}" style="left:${x}%;top:${y}%" aria-label="Star ${i+1}${i<next?', connected':''}"><i></i>${done?'':`<span>${i+1}</span>`}</button>`).join('');
 return `<div class="eyebrow">🔭 Stargazing</div><h2 id="lxT">${done?esc(c.name)+'!':'Connect the stars'}</h2>${done?'':`<p class="model">Tap the stars in order, 1 to ${n}, to draw a constellation.</p>`}<div class="csky"><svg viewBox="0 0 100 100" aria-hidden="true">${dots}${lines}</svg>${btns}</div>
 ${done?`<div class="fact"><b>Star fact:</b> ${esc(c.fact)}</div><p class="reward">${esc(res||'')}</p><div class="lxbtns"><button class="act" data-lx="close">Done</button><button class="act alt" data-lx="stars">🔭 Another one</button></div>`:''}`;}
/* (from 07-home.js) */
function rideUI(){$('#bRide').setAttribute('aria-pressed',RIDE?'true':'false');$('#rideLbl').textContent=RIDE?'Hop off':'Ride';}
/* (from 07-home.js) */
function rideOff(){if(!RIDE)return;RIDE.o.g.scale.setScalar(RIDE.base||1);RIDE.follow=false;RIDE=null;RIDE_Y=0;rideUI();}
/* (from 07-home.js) */
function squishPet(p){p.cheer=1.2;p.squish=.45;heart(p);}
/* (from 07-home.js) */
function petItem(){return {id:'pet',dyn:true,get x(){return pets[0].x;},get z(){return pets[0].z;},size:.4,reach:.85,r:1.25,label:()=>`Pet ${mochi.name}`+(starling?' and Starling':''),ok:()=>true,act:()=>{for(const p of pets)squishPet(p);SFX.pet();}};}
/* (from 07-home.js) */
function heart(p){if(!HEART0){const s0=label('♥',{bg:'rgba(255,127,191,.95)',border:'#ffffff',h:.42});LABELS.splice(LABELS.indexOf(s0),1);HEART0={map:s0.material.map,x:s0.scale.x,y:s0.scale.y};s0.material.dispose();}
 const h=new T.Sprite(new T.SpriteMaterial({map:HEART0.map,transparent:true,depthWrite:false}));h.scale.set(HEART0.x,HEART0.y,1);h.renderOrder=5;h.position.set(p.x,p.y+1.3,p.z);W.scene.add(h);p.hearts.push({h,t:0});}
/* (from 07-home.js) */
function heartGone(h){if(h.h.parent)h.h.parent.remove(h.h);h.h.material.dispose();}
/* (from 07-home.js) */
function goWorld(name){if(busy||!(WORLDS[name]||ZONE_NAMES.includes(name)||name==='home'))return;busy=true;SFX.door();obsHide();
 if(WORLDS[name])return fadeSwitch(name);$('#fade').classList.add('on');setTimeout(()=>{ensureWorld(name);fadeSwitch(name);},40); /* first visit: build behind the fade */}
/* (from 07-home.js) */
function fadeSwitch(name,after){const to=WORLDS[name];if(cardBench)benchCardShow(null);if(HELD)releaseHeld(true);useBuf=0;usePressed=0; /* a Use press never carries over to the next place */$('#fade').classList.add('on');
 setTimeout(()=>{for(const p of pets){W.scene.remove(p.o.g,p.o.shadow);p.hearts.forEach(heartGone);p.hearts=[];}W.scene.remove(cap.g,cap.shadow);
  const from=W.name;W=to;if(W.name==='home'){homeRefresh(W);modsRefresh(W);}const sp=(W.entries&&W.entries[from])||W.spawn;P.x=sp.x;P.z=sp.z;P.f=sp.f;P.vx=P.vz=P.vy=0;P.y=groundAt(W,P.x,P.z,0);P.ground=true;P.jbuf=0;
  pets.forEach((p,i)=>{p.x=P.x-Math.sin(sp.f)*1.4+Math.cos(sp.f)*(i?-1:1)*1.1;p.z=P.z-Math.cos(sp.f)*1.4-Math.sin(sp.f)*(i?-1:1)*1.1;p.y=groundAt(W,p.x,p.z,0);});if(RIDE){RIDE.x=P.x;RIDE.z=P.z;RIDE.y=P.y;}attach();
  cap.g.visible=cap.shadow.visible=true;pets.forEach(p=>{p.o.g.visible=p.o.shadow.visible=true;});
  cam.yaw=P.f+PI;cam.tx=P.x;cam.ty=P.y+1;cam.tz=P.z;cam.focusT=0;hideCard();$('#prompt').style.display='none';setLoc();gwPtrTick();if(after)after();
  setTimeout(()=>{$('#fade').classList.remove('on');busy=false;useBuf=0;usePressed=0;},60);
  if(name==='nursery'&&!visited.nursery){visited.nursery=1;setTimeout(()=>toast('A cold gas cloud! Feed it gas at the taps, then pull the Gravity lever.',6000),300);}
  storyEnter(name);
  if(name==='moon'&&!visited.moon){visited.moon=1;setTimeout(()=>toast('Moon Base! Everything feels lighter here. Try a big jump.',5500),300);}},230);}
/* (from 07-home.js) */
function travel(name){if(busy||!WORLDS[name]||!W.rocket)return;rideOff();if(HELD)releaseHeld(true);busy=true;useBuf=0;obsHide();usePressed=0;const R=W.rocket;
 cap.g.visible=cap.shadow.visible=false;pets.forEach(p=>{p.o.g.visible=p.o.shadow.visible=false;p.hearts.forEach(heartGone);p.hearts=[];});
 hideCard();SFX.launch();launch={R,t:0,y0:R.position.y,to:name,switched:false};}
/* (from 07-home.js) */
function setLoc(){const el=$('#loc');if(!el)return;const f=inField();el.textContent=f?`🌀 Gravity field: ${GP_MODES[W.gp.mode].name}${W.gp.mode===2?' (game only)':''}`:W.name==='moon'?`🌙 Moon Base · gravity ⅙ · ◆ ${SAVE.moon.got.length}/3`:'📍 '+LOCN[W.name];}
/* (from 07-home.js) */
function inField(){const gp=W&&W.gp;return !!(gp&&Math.hypot(P.x-gp.cx,P.z-gp.cz)<gp.r);}
/* (from 08-loop.js) */
function bkAgo(t){const d=Math.floor((Date.now()-t)/864e5);return d<=0?'today':d===1?'yesterday':d+' days ago';}
/* (from 08-loop.js) */
function isStandalone(){try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;}catch(e){return false;}}
