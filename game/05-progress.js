'use strict';
/* Squish Cosmos 3D world, part 5 of 10: bosses and orbit progress, missions, the Fusion Core, the Nova Lab, pet needs, outfits, the boss arena.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- WORLDv6 D2: bosses, orbit progression, scientist cards and graduation (the original game's rules) ----------
   Orbit N's egg and boss open when Orbit N−1's boss is beaten (Orbit 1 is open from the start). A boss also needs about
   60% of its orbit's lessons done: a bench fully solved, a lesson cleared, or a station tried (exploration counts).
   Battles use the orbit's original mission questions; HP = 7 + orbit, 4 shields. Losing costs nothing. First wins pay
   the original rewards: +300 ✦, the next orbit's egg free (after Orbit 8: 2 PhD Eggs and the Cuddle Fox), and a
   scientist card where the original gives one. Clearing a lesson unlocks its scientist card, as in the original. */
const LUMC=Object.fromEntries((LEG.lums||[]).map(l=>[l.id,l])),LUM_BOSS=LEG.lumBoss||{};
const orbitOpen=o=>o===1||SAVE.beaten.includes(o-1);
function lessonDone(id){const D=BDEF[id];if(D&&(SAVE.bench[id]||0)>=D.goals.length)return true;return learnClear(id)||(!D&&!!(SAVE.learn[id]||{}).act);}
function orbitProgress(o){const ls=CUR.lessons.filter(l=>l.o===o);return {done:ls.filter(l=>lessonDone(l.id)).length,n:ls.length,need:Math.ceil(ls.length*.6)};}
function bossOpen(o){return orbitOpen(o)&&orbitProgress(o).done>=orbitProgress(o).need;}
function lumUnlock(id){if(!id||!LUMC[id]||SAVE.lum.includes(id))return false;SAVE.lum.push(id);persist();return true;}
const BOSS3D={};
function buildBossPod(W,o,x,z){const Bd=LEG.bosses[o];if(!Bd)return;const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);
 const col={smog:0x8a7a6a,gray:0x9a9aa8,both:0x7a6a8a,junk:0xb08850,fog:0xb8c0cc,static:0x6a7aff,eraser:0xff9ac5,mecha:0x5a5a7a}[Bd.kind]||0x8a8a9a;
 mesh(new T.CylinderGeometry(1.6,1.8,.3,24),mat(0x3a2f6a),0,.15,0,g);const bot=new T.Group();bot.position.y=.3;g.add(bot);
 const bodyM=TM({color:col}),body=mesh(rboxGeo(1.5,1.4,1.1),bodyM,0,1.2,0,bot);mesh(rboxGeo(1.1,.8,.9),bodyM,0,2.35,0,bot);
 for(const sx of [-1,1]){mesh(new T.SphereGeometry(.13,10,8),new T.MeshBasicMaterial({color:0xff4d6d}),sx*.25,2.4,.46,bot);mesh(new T.CylinderGeometry(.12,.12,1,8),bodyM,sx*.95,1.3,0,bot).rotation.z=sx*.4;mesh(new T.CylinderGeometry(.15,.15,.6,8),mat(0x3a3050),sx*.4,.3,0,bot);}
 mesh(new T.CylinderGeometry(.03,.03,.4,6),mat(0xcfc3ff),0,2.95,0,bot);const tip=mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:0xffd76a}),0,3.17,0,bot);
 const puffs=[0,1,2].map(i=>{const p=glow(Bd.kind==='static'?0x7de0ff:0x888888,1.1,.4);p.position.set(-.5+i*.5,3.3,0);bot.add(p);return p;});
 const lb=label(`Orbit ${o} boss: ${Bd.name}`,{h:.5,border:'#ff4d6d'});lb.position.set(0,4.6,0);g.add(lb);W.circles.push({x,z,r:1.6,top:9});
 const st={g,bot,bodyM,puffs,lb,o,col,hit:0,x,z};BOSS3D[o]=st;bossLook(o);
 W.anim.push(t=>{bot.position.y=.3+Math.sin(t*2+o)*.06;bot.rotation.y=Math.sin(t*.5)*.25;if(st.hit>0){st.hit-=.016;bot.position.x=Math.sin(t*60)*.08*st.hit;}else bot.position.x=0;puffs.forEach((p,i)=>{p.position.y=3.3+((t*.4+i/3)%1)*.8;p.material.opacity=SAVE.beaten.includes(o)?0:.4*(1-((t*.4+i/3)%1));});tip.material.color.setHex(SAVE.beaten.includes(o)?0x45d6a6:0xffd76a);});
 W.items.push({id:'boss-'+o,x,z,size:1.6,reach:1.4,cue:true,top:4,label:()=>{if(SAVE.beaten.includes(o))return `${Bd.name} (beaten ✓): battle again for practice`;if(!orbitOpen(o))return `${Bd.name}: opens after you beat the Orbit ${o-1} boss`;const p=orbitProgress(o);return bossOpen(o)?`Challenge ${Bd.name}!`:`${Bd.name}: finish ${p.need-p.done} more of this orbit's experiments or lessons first (${p.done}/${p.need})`;},
  ok:()=>true,act:()=>{LX={id:CUR.lessons.find(l=>l.o===o).id,view:'bossintro',i:0,o};hideCard();$('#lx').classList.add('on');lxRender();}});}
function bossLook(o){const st=BOSS3D[o];if(!st)return;const won=SAVE.beaten.includes(o);st.bodyM.color.setHex(won?0xbfe8ff:st.col);st.bodyM.emissive=new T.Color(won?0x45d6a6:0);st.bodyM.emissiveIntensity=won?.25:0;}
function bossIntroPanel(){const o=LX.o,Bd=LEG.bosses[o],p=orbitProgress(o),open=bossOpen(o),won=SAVE.beaten.includes(o);
 return `<div class="eyebrow" style="color:#ff4d6d">Orbit ${o} boss · ${esc(Bd.corp)}</div><h2 id="lxT">${esc(Bd.name)}</h2><p>“${esc(Bd.intro)}”</p>
 <p class="model">Battle with Orbit ${o}'s mission questions. Each right answer is a hit (it has ${7+o} HP); each miss costs a shield (you have 4). Losing costs nothing: train and come back.</p>
 ${won?'<p class="reward">Beaten! Battle again any time for practice.</p>':''}${!orbitOpen(o)?`<p class="try">Opens after you beat the Orbit ${o-1} boss.</p>`:!open?`<p class="try">Finish ${p.need-p.done} more of this orbit's experiments or lessons first (${p.done} of ${p.need} needed).</p>`:''}
 <div class="lxbtns">${window.SQC_ARENA?`<button class="act" data-lx="arena" ${open||won?'':'disabled'}>⚔ Battle in 3D!<span class="sronly"> (you move around by sight; the Classic battle has the same questions and works with a screen reader)</span></button>`:''}<button class="act ${window.SQC_ARENA?'alt':''}" data-lx="bossgo" ${open||won?'':'disabled'}>${window.SQC_ARENA?'Classic battle':'⚔ Battle!'}</button><button class="act alt" data-lx="atlas">📘 This orbit's lessons</button></div>`;}
function startBossBattle(o){const qs=shuf(CUR.bank.filter(q=>q.id.split('-')[0]===String(o)).slice());LX.view='boss';LX.o=o;LX.boss={hp:7+o,max:7+o,sh:4,maxSh:4,hq:0,hBonus:0,streak:0,best:0,correct:0,learnedNow:0,msg:'',paid:false};
 LX.q={mode:'boss',qs,i:0,res:[],pick:null,opts:shuf([qs[0].a,...qs[0].w]),shownAt:performance.now()};lxRender();}
function bossAnswer(ok){const Bt=LX.boss;if(ok){Bt.hp--;const st=BOSS3D[LX.o];if(st)st.hit=1;}else Bt.sh--;}
function finishBossBattle(){const o=LX.o,Bt=LX.boss,Bd=LEG.bosses[o],win=Bt.hp<=0,first=win&&!SAVE.beaten.includes(o),res={win,first,rewards:[]};LX.m=Bt;const hb=bankMission(true);if(hb)res.rewards.push(`⚛ +${hb} Hydrogen`);if(win&&!first){const d=today(),rm=SAVE.rematch||(SAVE.rematch={});if(rm[o]!==d){rm[o]=d;SAVE.dust+=150;$('#dust').textContent=SAVE.dust;res.rewards.push('+150 ✦ rematch bonus (once a day for each boss)');}persist();}
 if(first){buzz('win');SAVE.beaten.push(o);SAVE.dust+=300;res.rewards.push('+300 ✦ victory bonus');const nx=EGG_KEYS.find(k=>LEG.eggs[k].orbit===o+1);
  if(nx){addStock(SAVE.free,nx,1);res.rewards.push(`Orbit ${o+1} is open, and you got a free ${LEG.eggs[nx].name}!`);}
  else{addStock(SAVE.free,'phd',2);res.rewards.push('2 free PhD Eggs!');}
  if(Bd.prize&&CRE[Bd.prize]){const r=SAVE.cr[Bd.prize]||{n:0,s:0};r.n++;SAVE.cr[Bd.prize]=r;SAVE.pets.push({u:SAVE.nu++,id:Bd.prize,sh:0,at:Date.now(),age:0,xp:0,nova:0,needs:[]});res.rewards.push(`The ${CRE[Bd.prize].name} joined your pets!`);}
  const lid=LUM_BOSS[o];if(lumUnlock(lid)){res.rewards.push(`New scientist card: ${LUMC[lid].name}`);res.lumNew=lid;}
  if(SAVE.beaten.length>=8&&!SAVE.grad){SAVE.grad=Date.now();res.grad=true;}
  $('#dust').textContent=SAVE.dust;persist();SFX.crystal();zoneRefresh();}
 bossLook(o);LX.view='bossdone';LX.bres=res;lxRender();}
function bossDonePanel(){const o=LX.o,Bd=LEG.bosses[o],r=LX.bres;
 return `<div class="eyebrow" style="color:${r.win?'#45d6a6':'#ff9cc5'}">Orbit ${o} boss</div><h2 id="lxT">${r.win?'Victory!':'Not this time'}</h2><p>“${esc(r.win?Bd.win:Bd.lose)}”</p>
 ${r.rewards.length?`<ul class="reward">${r.rewards.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:r.win?'<p class="model">Already beaten before: this was practice.</p>':'<p class="model">Nothing lost. Every miss shows the right answer to learn from.</p>'}
 ${r.first?`<p class="model">📖 ${o<8?`Chapter ${o+1} of the story is open: “${esc(STORY[o+1].t)}”.`:'You finished the story! Read the ending in 📖 Story.'}</p>`:''}${r.lumNew?viewCardBtn(r.lumNew):''}<div class="lxbtns">${r.grad?'<button class="act" data-lx="diploma">🎓 See your diploma</button>':''}${r.win?'':'<button class="act" data-lx="bossgo">⚔ Try again</button>'}<button class="act alt" data-lx="close">Keep exploring</button></div>`;}
// WORLDv10 NAVv2: scientist cards are a collection of their own (a journal tab), and each one opens as a collectible card.
// The emblem art, names, dates, biography, facts and quotes are the original game's (legacy.js); nothing is invented.
function lumSvg(l,locked){return String((locked?l.svgLocked:l.svg)||'').replace(/\bls(\d+)/g,'lc$1');}
function lumHowW(id){const L=CUR.lessons.find(x=>x.lum===id);if(L)return `Clear the lesson “${L.title}” (Orbit ${L.o}) in the Learning Atlas.`;const b=Object.keys(LUM_BOSS).find(k=>LUM_BOSS[k]===id);return b?`Beat the Orbit ${b} boss.`:'Keep exploring.';}
function lumWhere(id){const L=CUR.lessons.find(x=>x.lum===id);if(L)return `Orbit ${L.o} lesson`;const b=Object.keys(LUM_BOSS).find(k=>LUM_BOSS[k]===id);return b?`Orbit ${b} boss`:'';}
const STORY=[
 {t:'The Gloom Alliance',a:'Two gloomy companies want a sky that nobody looks at. Smogtron Industries fills space with smog and junk, and Grayout Corp. paints everything the same dull gray. If nobody can see the sky, nobody can learn about it. Your mission, Captain: learn the cosmos and light it back up, one orbit at a time.'},
 {t:'Smog Over the Moon',a:'Smogtron is puffing smog over our own corner of space, all the way to the Moon. Walk the Solar Walk, learn how the Sun, planets and moons move, then send Baron Von Smog packing.'},
 {t:'Every Star Its Own Color',a:"Grayout Corp. wants every star painted the same gray. But a star's color tells you how hot it is and how it lives. Learn how stars are born, shine and die, then show Director Drab that every color belongs."},
 {t:'Clear the Telescopes',a:'Smogtron and Grayout have teamed up as the Gloom Alliance to block every telescope. Light carries almost everything we know about space, in far more kinds than our eyes can see. Learn to read it.'},
 {t:'Junk in Every Orbit',a:'Admiral Scrapheap is filling the orbits with broken rockets and old satellites. Learn how gravity and orbits really work, so everything can fly safely again.'},
 {t:'Lift the Gray Fog',a:'The Gray Fog is hiding the galaxies so nobody can see how different they are. Spiral, elliptical or irregular: learn what galaxies are made of, then blow the fog away.'},
 {t:'The Oldest Light',a:'King Static is drowning the oldest light in the universe in noise. That faint glow, the cosmic microwave background, tells us how everything began. Learn the story of the whole universe and tune it back in.'},
 {t:'Save the Formulas',a:"The Great Eraser is rubbing out every formula, because Grayout says math is too hard for kids. Prove them wrong: work real astrophysics math, one step at a time."},
 {t:'The Mega-Mech',a:"Smogtron and Grayout have built one giant robot to take over the whole galaxy. Everything you've learned comes together here, future Dr. Captain. Light up the last of the sky."},
 {t:'Every Light Restored',a:'The sky is clear, colorful and full of light again, and telescopes everywhere are pointed up. The Gloom Alliance is gone, but the cosmos never runs out of questions. Keep exploring, Captain.'}];
const STORYX={auto:!TEST},ORBS=[1,2,3,4,5,6,7,8];
function zoneOrbit(name){return name==='solar'?1:ZONES[name]?ZONES[name].o:0;}
function storyCard(o){if(!STORY[o])return;if(cardBench)benchCardShow(null);hideCard();LX={id:CUR.lessons[0].id,view:'chapter',i:0,o};$('#lx').classList.add('on');lxRender();}
/* first visit to an orbit's place shows its chapter once (SAVE.story); never over another panel */
function storyEnter(name){const o=zoneOrbit(name);if(!o||SAVE.story.includes(o))return;SAVE.story.push(o);SAVE.story.sort();persist();if(STORYX.auto)setTimeout(()=>{if(!LX&&W.name===name&&!document.body.classList.contains('in-arena'))storyCard(o);},450);}
function chapterPanel(){const o=LX.o,S=STORY[o],B=LEG.bosses[o],Or=(LEG.orbits||[]).find(x=>x.id===o)||{};
 return `<div class="eyebrow" style="color:#ffd76a">📖 Chapter ${o} · Orbit ${o}: ${esc(Or.name||'')}</div><h2 id="lxT">${esc(S.t)}</h2>${o===1?`<p class="model"><b>${esc(STORY[0].t)}.</b> ${esc(STORY[0].a)}</p>`:''}<p>${esc(S.a)}</p>
 <p class="model">${SAVE.beaten.includes(o)?`★ You already beat ${esc(B.name)} here.`:`Waiting at this orbit's boss pod: <b>${esc(B.name)}</b> (${esc(B.corp)}).`}</p>
 <div class="lxbtns"><button class="act" data-lx="close">Let's go!</button><button class="act alt" data-lx="journal" data-tab="story">📖 The story so far</button></div>`;}
function storyPanel(){const n=SAVE.beaten.length,sec=(h,p,c)=>`<section class="story${c?' '+c:''}"><h3>${h}</h3>${p}</section>`;
 return `<h2 id="lxT">📖 The Story So Far</h2><p class="model">Lights restored: <b>${n} of 8</b> <span class="lights" aria-hidden="true">${ORBS.map(o=>`<i class="${SAVE.beaten.includes(o)?'on':''}">★</i>`).join('')}</span></p>
 ${sec(esc(STORY[0].t),`<p>${esc(STORY[0].a)}</p>`)}
 ${ORBS.map(o=>{const B=LEG.bosses[o];if(!orbitOpen(o))return sec(`Chapter ${o}: ???`,`<p class="try">Beat the Orbit ${o-1} boss to open this chapter.</p>`,'locked');
  return sec(`Chapter ${o}: ${esc(STORY[o].t)}`,`<p>${esc(STORY[o].a)}</p>${SAVE.beaten.includes(o)?`<p class="won">★ ${esc(B.win)}</p>`:`<p class="try">Still to do: beat ${esc(B.name)} at the Orbit ${o} boss pod.</p>`}`);}).join('')}
 ${SAVE.grad?sec(esc(STORY[9].t),`<p>${esc(STORY[9].a)}</p>`,'end'):''}
 <div class="lxbtns"><button class="act" data-lx="close">Keep exploring</button></div>`;}
function cardsPanel(){const n=SAVE.lum.length;
 return `<h2 id="lxT">🃏 Scientist cards</h2><p class="model">Real astronomers and space scientists who changed what we know. Quotes are their real words. <b>${n} of ${LEG.lums.length}</b> collected. Tap a card to look at it.</p>
 <div class="lumgrid">${LEG.lums.map(l=>{const got=SAVE.lum.includes(l.id);return `<button class="lumtile${got?'':' locked'}" data-lx="card" data-id="${l.id}" aria-label="${got?esc(l.name)+', '+esc(l.years):'Locked card. '+esc(lumHowW(l.id))}"><span class="lumart">${lumSvg(l,!got)}</span><span class="lumnm">${got?esc(l.name):'???'}</span>${got?'':`<span class="lumhow">${esc(lumWhere(l.id))}</span>`}</button>`;}).join('')}</div>
 <div class="lxbtns"><button class="act" data-lx="close">Keep exploring</button></div>`;}
function cardView(){const l=LUMC[LX.card];if(!l)return cardsPanel();const has=SAVE.lum.includes(l.id),isNew=has&&LX.cardNew===l.id;
 return `<div class="lumcard${has?'':' locked'}" style="--h:${+l.h||0}">${isNew?'<div class="lumnew">NEW SCIENTIST CARD!</div>':'<div class="eyebrow">Scientist card</div>'}<div class="lumbig">${lumSvg(l,!has)}</div><h2 id="lxT">${has?esc(l.name):'Locked card'}</h2>
 ${has?`<p class="lumwho">${esc(l.years||'')} · ${esc(l.who||'')}</p>${(l.facts||[]).map(f=>`<div class="lumfact">${esc(f)}</div>`).join('')}${l.quote?`<blockquote class="lq">“${esc(l.quote)}”<cite>${esc(l.name)}${l.src?', '+esc(l.src):''}</cite></blockquote>`:''}`:`<p class="lumwho">${esc(lumHowW(l.id))}</p>`}</div>
 <div class="lxbtns"><button class="act alt" data-lx="cards">◀ All cards</button><button class="act" data-lx="close">Keep exploring</button></div>`;}
function viewCardBtn(id){const l=LUMC[id];return l?`<button class="viewcard" data-lx="viewcard" data-id="${id}"><span class="lumart">${lumSvg(l,false)}</span><span>🃏 VIEW YOUR NEW CARD<small>${esc(l.name)}</small></span></button>`:'';}
function diplomaPanel(){const benches=Object.keys(BDEF).filter(id=>(SAVE.bench[id]||0)>=BDEF[id].goals.length).length,cleared=CUR.lessons.filter(l=>learnClear(l.id)).length;
 return `<div class="diploma"><div class="eyebrow">Squish Cosmos Space Academy</div><h2 id="lxT">🎓 Diploma</h2><p>All eight orbit bosses beaten, from the Solar System to the research frontier.</p>
 <p>${new Date(SAVE.grad).toLocaleDateString()}</p><ul><li>${cleared} of 55 lessons cleared</li><li>${benches} of ${Object.keys(BDEF).length} experiment benches solved</li><li>${Object.keys(SAVE.cr).length} of ${LEG.creatures.length} creatures found</li><li>${SAVE.lum.length} of ${LEG.lums.length} scientist cards</li></ul>
 <p class="model">Still to collect: ${55-cleared} lessons, ${LEG.creatures.length-Object.keys(SAVE.cr).length} creatures, ${LEG.lums.length-SAVE.lum.length} cards.</p></div><button class="act alt" data-lx="close">Keep exploring</button>`;}

/* ---------- WORLDv7 E1: missions, spaced repetition, Hydrogen, the Fusion Core, the Nova Lab, pet care and ages ----------
   All numbers are the original game's (legacy.js): question weights by box 0–5 (6, 3, 1.6, 0.8, 0.4, 0.25), a right answer
   moves a question up one box and earns 1 Hydrogen, a miss sends it back to box 0; streak tiers Spark 1, Hot streak 3 (+1 H),
   Blazing 5 (+2 H), Supernova 8 (+3 H), then +3 H every 4 more; the 7 fusion recipes; Nova from 4 Full Grown pets of one kind;
   pet needs at their places pay 25 ✦ and 1 growth point, with ages at 0/2/5/9/14/20 points. */
const ELS=LEG.elements||[],ELK=Object.fromEntries(ELS.map(e=>[e.k,e])),RECIPES=LEG.recipes||[],NEEDS=LEG.needs||{},AGES=LEG.ages||[],AGE_AT=LEG.ageAt||[0,2,5,9,14,20];
const STK=LEG.stk||[],STK_AGAIN=LEG.stkAgain||4;
const QW=[6,3,1.6,.8,.4,.25],qWeight=q=>{const r=SAVE.q[q.id];return r?QW[Math.min(5,r.b)]:3;};
function pickQs(o,n){const pool=CUR.bank.filter(q=>q.id.split('-')[0]===String(o)),out=[];while(out.length<n&&pool.length){let tot=0;const ws=pool.map(q=>{const w=qWeight(q);tot+=w;return w;});let r=Math.random()*tot,k=pool.length-1;for(let i=0;i<pool.length;i++){r-=ws[i];if(r<0){k=i;break;}}out.push(pool[k]);pool.splice(k,1);}return out;}
function stkReward(n){const i=STK.findIndex(x=>x.at===n&&x.bonus);if(i>=0)return {t:i,b:STK[i].bonus};const top=STK[STK.length-1];if(top&&n>top.at&&(n-top.at)%STK_AGAIN===0)return {t:STK.length-1,b:top.bonus,again:true};return null;}
const stkName=n=>{let t=STK[0];for(const s of STK)if(n>=s.at)t=s;return t?t.name:'Streak';};
// a question's box moves exactly as in the original (right: +1 up to 5; wrong: back to 0)
function qRecord(id,ok){const r=SAVE.q[id]||{b:0,r:0,w:0},before=r.b;if(ok){r.b=Math.min(5,r.b+1);r.r++;}else{r.b=0;r.w++;}SAVE.q[id]=r;return before<2&&r.b>=2;}
const QOWNER={};for(const l of CUR.lessons)for(const q of l.qs)QOWNER[q]=l.id;
function orbitMastery(o){const ids=CUR.bank.filter(q=>q.id.split('-')[0]===String(o)).map(q=>q.id);let learned=0,mastered=0,due=0;for(const id of ids){const r=SAVE.q[id];if(r&&r.b>=2)learned++;if(r&&r.b>=3)mastered++;if(r&&r.b<2)due++;}return {n:ids.length,learned,mastered,due};}
// ---- Mission Control: a terminal in every orbit zone ----
function buildMissionTerminal(W,o,x,z){const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);mesh(rboxGeo(1.4,1.1,.8),mat(0x2a1f66),0,.55,0,g);
 const scr=mesh(new T.PlaneGeometry(1.2,.75),new T.MeshBasicMaterial({color:0x45d6a6}),0,1.55,.1,g);scr.rotation.x=-.35;mesh(rboxGeo(1.3,.9,.12),mat(0x3a2f7a),0,1.5,0,g).rotation.x=-.35;
 const lb=label(`🚀 Mission Control · Orbit ${o}`,{h:.4,border:'#45d6a6'});lb.position.set(0,2.6,0);g.add(lb);W.circles.push({x,z,r:.85,top:9});
 W.anim.push(t=>{scr.material.color.setHSL(.45,.7,.45+.08*Math.sin(t*2));});
 W.items.push({id:'mission-'+o,x,z,size:.8,reach:1.2,cue:true,top:2.2,label:()=>orbitOpen(o)?`Mission Control: a 10-question Orbit ${o} mission (Hydrogen for each right answer)`:`Mission Control: Orbit ${o} missions open after the Orbit ${o-1} boss`,ok:()=>true,act:()=>{LX={id:CUR.lessons.find(l=>l.o===o).id,view:'missionintro',i:0,o};hideCard();$('#lx').classList.add('on');lxRender();}});}
function missionIntroPanel(){const o=LX.o,m=orbitMastery(o),open=orbitOpen(o);
 return `<div class="eyebrow" style="color:${ORB_COL[o]}">Orbit ${o} · Mission Control</div><h2 id="lxT">Orbit ${o} mission</h2><p>10 questions from Orbit ${o}. Each right answer earns 1 Hydrogen (fuel for the Fusion Core); streaks earn bonus Hydrogen. Questions you miss come back more often until you know them.</p>
 <div class="lxpips"><span class="pip on">Learned ${m.learned}/${m.n}</span><span class="pip gold">Mastered ${m.mastered}/${m.n}</span>${m.due?`<span class="pip">${m.due} to review</span>`:''}<span class="pip">⚛ ${SAVE.el.H||0} Hydrogen</span></div>
 ${open?'':`<p class="try">Opens after you beat the Orbit ${o-1} boss.</p>`}<div class="lxbtns"><button class="act" data-lx="missiongo" ${open?'':'disabled'}>🚀 Start the mission</button><button class="act alt" data-lx="journal" data-tab="missions">📘 Mission journal</button></div>`;}
function startMission(o){if(!orbitOpen(o))return false;const qs=pickQs(o,10);LX.view='mission';LX.o=o;LX.m={hq:0,hBonus:0,streak:0,best:0,correct:0,learnedNow:0,msg:'',paid:false};
 LX.q={mode:'mission',qs,i:0,res:[],pick:null,opts:shuf([qs[0].a,...qs[0].w]),shownAt:performance.now()};lxRender();return true;}
// every answered question (missions and boss battles) updates its box, Hydrogen and the streak, like the original answer()
const LUCK={on:!TEST}; /* lucky events are random: off by themselves under #wtest so exact-total tests hold */
function rollEvent(M,o){const m=hasMod('radio')?1.5:1,r=Math.random(),egg=EGG_KEYS.find(k=>LEG.eggs[k].orbit===o);
 if(r<.03*m&&egg){addStock(SAVE.free,egg,1);SFX.hatch();buzz('good');return `☄️ Meteor Shower! A free ${LEG.eggs[egg].name} landed in your cargo bay.`;}
 if(r<.06*m&&!M.dbl){M.dbl=true;SFX.crystal();return '💥 Supernova bonus! Double Hydrogen for the rest of this round.';}
 if(r<.10*m){M.hBonus+=3;SFX.crystal();return '🌠 Comet fly-by! +3 bonus Hydrogen.';}return null;}
function questionAnswered(M,q,ok,hinted){SAVE.stats.answered=(SAVE.stats.answered||0)+1;M.msg='';M.ev=null;
 /* WORLDv15 hint: right after a hint counts as right, but no Hydrogen, the streak holds and the review box stays, so the question comes back */
 if(ok&&hinted){M.correct++;M.msg='Right, with a hint: no Hydrogen for this one, and your streak holds.';needDone('curious');return;}
 const learned=qRecord(q.id,ok);if(learned)M.learnedNow++;
 if(ok){M.correct++;M.streak++;M.hq+=M.dbl?2:1;if(LUCK.on&&LX&&(LX.view==='mission'||LX.view==='boss'))M.ev=rollEvent(M,LX.o);SAVE.stats.correct=(SAVE.stats.correct||0)+1;const pb=SAVE.stats.bestStreak||0;SAVE.stats.bestStreak=Math.max(pb,M.streak);M.best=Math.max(M.best,M.streak);
  const t=stkReward(M.streak);if(t){M.hBonus+=t.b;M.msg=`${STK[t.t].name}${t.again?' again':''}! ${M.streak} in a row: +${t.b} bonus Hydrogen`;}needDone('curious');}
 else M.streak=0;persist();}
function streakHTML(M){const tiers=STK.filter(s=>s.at>0);return `<div class="stk"><b>🔥 ${esc(stkName(M.streak))} ${M.streak}</b>${tiers.map(s=>`<span class="${M.streak>=s.at?'on':''}">${esc(s.name)}</span>`).join('')}<span class="h">⚛ +${M.hq+M.hBonus} H</span></div>${M.msg?`<p class="reward">${esc(M.msg)}</p>`:''}`;}
function practiceLine(q){const lid=QOWNER[q.id],st=lid&&STN[lid];return lid?`<p class="try">📍 This is from "${esc(LES[lid].title)}"${st?`: practise it at ${esc(st.place)}`:''}.</p>`:'';}
function bankMission(fin){const M=LX&&LX.m;if(!M||M.paid)return 0;M.paid=true;let h=M.hq+M.hBonus;if(h>0||fin){if(hasMod('solar'))h+=2;if(hasMod('reactor'))h*=2;} /* original hydrogenGain; leaving early pays only when something was earned */if(h>0){h=addStock(SAVE.el,'H',h);SAVE.elSeen.H=1;}persist();return h;}
function finishMission(){const M=LX.m,h=bankMission(true);SAVE.stats.rounds=(SAVE.stats.rounds||0)+1;persist();SFX.coin();LX.view='missiondone';LX.mres={h,correct:M.correct,n:LX.q.qs.length,learnedNow:M.learnedNow,best:M.best};lxRender();}
function missionDonePanel(){const r=LX.mres,o=LX.o,m=orbitMastery(o);
 return `<div class="eyebrow" style="color:${ORB_COL[o]}">Orbit ${o} mission complete</div><h2 id="lxT">${r.correct} of ${r.n} right</h2><p class="reward">⚛ +${r.h} Hydrogen (you have ${SAVE.el.H||0})</p>
 <ul><li>Best streak this mission: ${r.best}</li><li>Newly learned questions: ${r.learnedNow}</li><li>Orbit ${o}: ${m.learned}/${m.n} learned, ${m.mastered} mastered</li></ul>
 <p class="model">Spend Hydrogen at the Fusion Core in the Orbit 2 Stellar Garden. Missed questions will come back more often.</p>
 <div class="lxbtns"><button class="act" data-lx="missiongo">🚀 Another mission</button><button class="act alt" data-lx="close">Keep exploring</button></div>`;}
// ---- the journal tabs: lessons (Atlas), missions, elements ----
function journalTabs(cur){return `<div class="tabs" role="tablist">${[['atlas','📘 Lessons'],['missions','🚀 Missions'],['elements','⚛ Elements'],['cards',`🃏 Scientist Cards (${SAVE.lum.length})`],['story','📖 Story']].map(([k,n])=>`<button role="tab" aria-selected="${cur===k}" class="${cur===k?'on':''}" data-lx="journal" data-tab="${k}">${n}</button>`).join('')}</div>`;}
function missionsJournal(){let h=`<h2 id="lxT">🚀 Mission journal</h2><p class="model">Each orbit zone has a Mission Control terminal near its entrance. ⚛ ${SAVE.el.H||0} Hydrogen · ${SAVE.stats.rounds||0} missions flown · best streak ${SAVE.stats.bestStreak||0}.</p>`;
 for(let o=1;o<=8;o++){const m=orbitMastery(o),open=orbitOpen(o);h+=`<div class="mrow"><b style="color:${ORB_COL[o]}">Orbit ${o}</b> ${open?`<span>${m.learned}/${m.n} learned · ${m.mastered} mastered${m.due?` · ${m.due} to review`:''}</span>`:'<span class="model">opens after the previous boss</span>'}<div class="bar"><span style="width:${100*m.learned/m.n}%"></span></div></div>`;}
 return h;}
function elementsJournal(){let h=`<h2 id="lxT">⚛ Elements</h2><p class="model">Hydrogen comes from missions and boss battles. Fuse it at the Fusion Core (Orbit 2 Stellar Garden) to discover heavier elements, the way stars do.</p><div class="book">`;
 for(const e of ELS){const n=SAVE.el[e.k]||0,seen=SAVE.elSeen[e.k];h+=seen?`<div class="bk" style="--rc:${rarCol(e.rar)}">${e.svg}<span>${esc(e.name)} (${esc(e.k)}) ×${n}</span></div>`:`<div class="bk sil">${e.svg}<span>???</span></div>`;}
 h+=`</div><h3>Recipes found</h3><ul>${RECIPES.map((r,i)=>SAVE.recipes.includes(i)?`<li><b>${esc(r.title)}:</b> ${Object.entries(r.from).map(([k,n])=>`${n} ${esc(ELK[k].name)}`).join(' + ')} → ${esc(ELK[r.to].name)}</li>`:`<li class="model">??? → ${SAVE.elSeen[r.to]?esc(ELK[r.to].name):'???'}</li>`).join('')}</ul>`;
 return h;}
// ---- the Fusion Core (a physical machine in the Stellar Garden) ----
const FC={chamber:{},sel:0,orbs:[],W:null,x:0,z:0,core:null,glowS:null,flash:0};
function buildFusionCore(W,x,z){FC.W=W;FC.x=x;FC.z=z;const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);
 mesh(new T.CylinderGeometry(2.15,2.3,.28,28),mat(0x4a3f80),0,.14,0,g);W.circles.push({x,z,r:2.3,top:9});
 for(const a of [0,2.1,4.2]){const c=mesh(new T.CylinderGeometry(.09,.09,2.6,8),mat(0xcfc3ff),Math.cos(a)*1.25,1.5,Math.sin(a)*1.25,g);}
 const glass=mesh(new T.SphereGeometry(1.1,24,16),new T.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:.18,depthWrite:false}),0,1.9,0,g);
 FC.core=g;FC.glowS=glow(0xffd76a,2.4,.15);FC.glowS.position.set(0,1.9,0);g.add(FC.glowS);
 FC.orbs=Array.from({length:12},()=>{const m=mesh(new T.SphereGeometry(.13,10,8),TM({color:0xffffff,emissive:0xffffff,emissiveIntensity:.3}),0,1.9,0,g);m.visible=false;return m;});
 const hd=label('⚛ Fusion Core',{h:.5,border:'#ffd76a'});hd.position.set(0,4.2,0);g.add(hd);
 const ctl=[['Element',()=>`Element to load: ${ELS[FC.sel].name} (${ELS[FC.sel].k}) · you have ${fcHave(ELS[FC.sel].k)} (USE to change)`,()=>{FC.sel=(FC.sel+1)%ELS.length;SFX.lever();}],
  ['Load',()=>`Load 1 ${ELS[FC.sel].name} into the chamber (have ${fcHave(ELS[FC.sel].k)})`,()=>fcLoad()],
  ['Empty',()=>`Empty the chamber (${fcCount()} inside go back to you)`,()=>fcEmpty(true)],
  ['FUSE',()=>`FUSE! (chamber: ${fcText()||'empty'})`,()=>fcFuse()]];
 ctl.forEach(([n,lab,act],i)=>{const ox=(i-1.5)*1.3;mesh(new T.CylinderGeometry(.12,.18,1.35,10),mat(0x2a1f66),ox,.68,2.75,g);
  mesh(n==='FUSE'?new T.CylinderGeometry(.3,.26,.2,18):new T.SphereGeometry(.24,14,10),TM({color:n==='FUSE'?0xff4d6d:0xffd76a,emissive:n==='FUSE'?0xff2040:0xffaa33,emissiveIntensity:.4}),ox,1.48,2.75,g);
  const l=label(n,{h:.27,border:n==='FUSE'?'#ff4d6d':'#ffd76a'});l.position.set(ox,2.05,2.75);g.add(l);
  W.items.push({id:'fusion-'+n.toLowerCase(),x:x+ox,z:z+2.75,size:.3,reach:1.1,cue:true,top:2.1,label:lab,ok:()=>true,act});});
 W.anim.push(t=>{let k=0;for(const [el,n] of Object.entries(FC.chamber))for(let j=0;j<n&&k<12;j++,k++){const o=FC.orbs[k],a=t*(1.5+k*.1)+k*2.1,r=.25+.45*((k*.37)%1);o.visible=true;o.position.set(Math.cos(a)*r,1.9+Math.sin(a*1.3)*.3,Math.sin(a)*r);}
  for(;k<12;k++)FC.orbs[k].visible=false;if(FC.flash>0){FC.flash-=.016;FC.glowS.material.opacity=.15+FC.flash*1.2;FC.glowS.scale.setScalar(2.4+FC.flash*6);}else{FC.glowS.material.opacity=.15;FC.glowS.scale.setScalar(2.4);}});}
const fcCount=()=>Object.values(FC.chamber).reduce((a,b)=>a+b,0);
/* GREV P-05: nuclei in the chamber are only set aside, not spent: SAVE.el keeps them until FUSE succeeds, so closing the
   tab, reloading or switching player never loses them. fcHave is what is left to load. */
const fcHave=k=>Math.max(0,(SAVE.el[k]||0)-(FC.chamber[k]||0));
const fcText=()=>Object.entries(FC.chamber).filter(([k,n])=>n).map(([k,n])=>`${n} ${ELK[k].name}`).join(' + ');
function fcPaint(){if(!FC.orbs)return;let k=0;for(const [el,n] of Object.entries(FC.chamber)){const c=new T.Color(ELK[el].body[0]);for(let j=0;j<n&&k<12;j++,k++){FC.orbs[k].material=FC.orbs[k].material.clone();FC.orbs[k].material.color.copy(c);FC.orbs[k].material.emissive.copy(c);}}}
function fcLoad(){const e=ELS[FC.sel];if(fcHave(e.k)<1){toast(`You have no ${e.name}. ${e.k==='H'?'Fly a mission at any Mission Control to earn Hydrogen.':'Fuse lighter elements to make it.'}`,5200);SFX.fizzle();return;}
 if(fcCount()>=12){toast('The chamber is full.',3000);return;}FC.chamber[e.k]=(FC.chamber[e.k]||0)+1;fcPaint();SFX.gas();}
function fcEmpty(say){const n=fcCount();FC.chamber={};fcPaint();if(say&&n)toast(`${n} nuclei went back to your elements.`,3000);}
function fcFuse(){const ch=Object.fromEntries(Object.entries(FC.chamber).filter(([k,n])=>n));const key=o=>Object.entries(o).sort().map(([k,n])=>k+n).join(',');
 const ri=RECIPES.findIndex(r=>key(r.from)===key(ch));
 if(ri<0){const n=fcCount();fcEmpty(false);SFX.fizzle();toast(n?`Nothing fused, so everything went back to you. ${fcHint(ch)}`:'Load some nuclei first: pick an element, then Load.',6500);return false;}
 if(Object.entries(ch).some(([k,n])=>(SAVE.el[k]||0)<n)){fcEmpty(false);SFX.fizzle();toast('Your elements changed, so the chamber was emptied. Load it again.',5000);return false;}
 for(const [k,n] of Object.entries(ch))SAVE.el[k]=(SAVE.el[k]||0)-n;
 const r=RECIPES[ri],isNew=!SAVE.elSeen[r.to],first=!SAVE.recipes.includes(ri);FC.chamber={};fcPaint();addStock(SAVE.el,r.to,1);SAVE.elSeen[r.to]=1;if(first)SAVE.recipes.push(ri);SAVE.stats.fusions=(SAVE.stats.fusions||0)+1;persist();
 FC.flash=1;SFX.ignite();if(r.to==='NS'||r.to==='Au')SFX.hatch();LX={id:CUR.lessons.find(l=>l.id==='o2-shine').id,view:'fused',i:0,fused:{ri,isNew,first}};hideCard();$('#lx').classList.add('on');lxRender();return true;}
function fcHint(ch){const ks=Object.keys(ch);if(ks.length===1){const k=ks[0],r=RECIPES.find(x=>Object.keys(x.from).length===1&&x.from[k]);if(r)return `Stars fuse ${ELK[k].name} in exact groups: try a different number.`;const r2=RECIPES.find(x=>x.from[k]);return r2?`${ELK[k].name} needs a partner nucleus.`:`${ELK[k].name} doesn't fuse into anything here.`;}
 return 'Real fusion steps join one or two kinds of nuclei in exact numbers. Try one kind at a time.';}
function fusedPanel(){const F=LX.fused,r=RECIPES[F.ri],e=ELK[r.to];return `<div class="eyebrow" style="color:${rarCol(e.rar)}">${F.first?'Recipe discovered!':'Fusion'}</div><h2 id="lxT">${esc(r.title)}</h2><div class="eggart hatch${['NS','Au'].includes(r.to)?' big':''}">${e.svg}</div>
 <p><b>${Object.entries(r.from).map(([k,n])=>`${n} ${esc(ELK[k].name)}`).join(' + ')} → ${esc(e.name)} (${esc(e.k)})</b>${F.isNew?' · New element!':''}</p><p>${esc(r.note)}</p><p class="model">${esc(e.fact||'')}</p>
 <div class="lxbtns"><button class="act" data-lx="journal" data-tab="elements">⚛ Elements</button><button class="act alt" data-lx="close">Keep fusing</button></div>`;}
// ---- the Nova Lab: four Full Grown pets of one kind become one Nova (and four Novas one Mega Nova) ----
const petLabel=p=>(p.nova===2?'Mega Nova ':p.nova===1?'Nova ':'')+(CRE[p.id]?CRE[p.id].name:p.id);
function novaGroups(){const g={};for(const p of SAVE.pets){if(p.age!==5||p.nova>1)continue;const k=p.id+'|'+p.nova;(g[k]=g[k]||[]).push(p);}return g;}
function makeNova(k){const [id,l]=k.split('|'),lvl=+l,grp=SAVE.pets.filter(p=>p.id===id&&p.nova===lvl&&p.age===5);if(grp.length<4||lvl>1)return null;
 const use=grp.sort((a,b)=>((a.u===SAVE.active)-(b.u===SAVE.active))||((a.sh?1:0)-(b.sh?1:0))).slice(0,4),ids=new Set(use.map(p=>p.u)),allSh=use.every(p=>p.sh),wasActive=ids.has(SAVE.active);
 SAVE.pets=SAVE.pets.filter(p=>!ids.has(p.u));const np={u:SAVE.nu++,id,sh:allSh?1:0,at:Date.now(),age:0,xp:0,nova:lvl+1,needs:[]};SAVE.pets.push(np);if(wasActive||SAVE.active==null||!SAVE.pets.some(p=>p.u===SAVE.active))SAVE.active=np.u;
 persist();petsRefresh();NL.show=np;NL.t=4;SFX.hatch();return np;}
const NL={show:null,t:0,obj:null,W:null,x:0,z:0};
function buildNovaLab(W,x,z){NL.W=W;NL.x=x;NL.z=z;const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);mesh(new T.CylinderGeometry(2,2.2,.25,28),mat(0x3a2f7a),0,.12,0,g);W.circles.push({x,z,r:2.2,top:9});
 for(let i=0;i<4;i++){const a=i*PI/2+PI/4;mesh(new T.CylinderGeometry(.42,.45,.3,18),TM({color:0x7af0ff,emissive:0x2aa8ff,emissiveIntensity:.4}),Math.cos(a)*1.3,.4,Math.sin(a)*1.3,g);}
 const ring=mesh(new T.TorusGeometry(.7,.06,8,32),TM({color:0xff7ad9,emissive:0xff7ad9,emissiveIntensity:.6}),0,2.2,0,g);ring.rotation.x=PI/2;const hd=label('🌟 Nova Lab',{h:.5,border:'#7af0ff'});hd.position.set(0,4,0);g.add(hd);
 W.anim.push(t=>{ring.rotation.z=t;ring.position.y=2.2+Math.sin(t*1.5)*.1;});
 W.items.push({id:'nova-lab',x,z,size:2.2,reach:1.3,cue:true,top:3,label:()=>{const ready=Object.values(novaGroups()).filter(v=>v.length>=4).length;return ready?`Nova Lab: ${ready} group${ready>1?'s':''} of 4 Full Grown pets ready!`:'Nova Lab: four Full Grown pets of one kind make a Nova';},ok:()=>true,act:()=>{LX={id:CUR.lessons[0].id,view:'nova',i:0};hideCard();$('#lx').classList.add('on');lxRender();}});}
function novaPanel(){const G=novaGroups(),keys=Object.keys(G);let h=`<h2 id="lxT">🌟 Nova Lab</h2><p>Raise four pets of the same kind to <b>Full Grown</b> (care for their needs), then combine them into one glowing <b>Nova</b>. Four Full Grown Novas make a <b>Mega Nova</b>.</p>`;
 if(LX.novaNew)h+=`<p class="reward">✨ ${esc(petLabel(LX.novaNew))} is born! It starts as a Newborn.</p>`;
 if(!keys.length)h+='<p class="model">No Full Grown pets yet. Pets grow by having their needs met around the world (see 🐾).</p>';
 else h+=keys.map(k=>{const [id,l]=k.split('|'),n=G[k].length,c=CRE[id];return `<div class="mrow"><b>${esc((+l?'Nova ':'')+(c?c.name:id))}</b> <span>${Math.min(n,4)}/4 Full Grown</span>${n>=4?` <button class="act" data-lx="makenova" data-k="${k}">Combine 4 → ${+l?'Mega Nova':'Nova'}</button>`:''}</div>`;}).join('');
 return h+'<div class="lxbtns"><button class="act alt" data-lx="book">🐾 Pet Book</button></div>';}
// ---- pet needs: the active pet sometimes needs something; walking it to the right place meets the need ----
const NEED_PLACE={hungry:{w:'solar',x:0,z:4,r:5,where:'the Sun in the Solar Walk'},thirsty:{w:'solar',x:12,z:-4,r:4.5,where:'the Small Worlds comet model (Solar Walk)'},
 sleepy:{w:'moon',x:0,z:13.5,r:7,where:'the Moon Base'},dirty:{w:'nursery',x:0,z:-1,r:4.5,where:'the gas cloud in the Star Nursery'},bored:{w:'solar',x:12,z:12,r:4.5,where:"the Giant Planets model's rings (Solar Walk)"},
 sick:{w:'research',x:0,z:20,r:6,where:'the Research Station (Orbit 8)'},stargaze:{w:'stars',x:12,z:-6,r:4.5,where:'the Night Sky Dome bench (Orbit 2)'},curious:{w:null,where:'answer a mission question right, at any Mission Control'}};
const activePet=()=>SAVE.pets.find(p=>p.u===SAVE.active);
let needClock=0;
function stepNeeds(dt){const p=activePet();if(!p)return;needClock+=dt;if(p.needs.length<2&&needClock>(p.needs.length?180:90)){needClock=0;const opts=Object.keys(NEEDS).filter(n=>!p.needs.includes(n)&&(NEED_PLACE[n].w===null||WORLDS[NEED_PLACE[n].w]||ZONE_NAMES.includes(NEED_PLACE[n].w)));const n=opts[Math.floor(Math.random()*opts.length)];if(n){p.needs.push(n);needChip();   /* Dec 24: not saved by itself: a window left open must not become the newest save while the game is played in another one; it goes in with the next real save */
  softToast(`🐾 ${petLabel(p)}: ${NEEDS[n].label}! Go to ${NEED_PLACE[n].where}.`,6000);}}
 for(const n of p.needs){const pl=NEED_PLACE[n];if(pl.w&&pl.w===W.name&&Math.hypot(P.x-pl.x,P.z-pl.z)<pl.r){needDone(n);break;}}}
function needDone(n,bonus=0){const p=activePet();if(!p||!p.needs.includes(n))return false;p.needs=p.needs.filter(x=>x!==n);p.xp=(p.xp||0)+1;const g=Math.round((25+bonus)*dustMult());SAVE.dust+=g;$('#dust').textContent=SAVE.dust;SAVE.stats.tasks=(SAVE.stats.tasks||0)+1;
 let na=p.age||0;while(na<5&&p.xp>=AGE_AT[na+1])na++;const aged=na>(p.age||0);p.age=na;persist();needChip();if(petFollower)petFollower.o.g.scale.setScalar(.8+.08*p.age);SFX.coin();
 const lf=placeFact(n);toast(`🐾 ${petLabel(p)}: ${NEEDS[n].doing||'Feeling great'}! +${g} ✦${aged?` · Now ${AGES[na]}!`:''}${lf?` · Did you know? ${lf}`:''}`,lf?8000:5200);return true;}
/* WORLDv16: the original galaxy place (LOCS) behind each need gives one of its real space facts */
function placeFact(n){const L=LEG.locs&&NEEDS[n]&&LEG.locs[NEEDS[n].loc];return L&&L.facts.length?L.facts[Math.floor(Math.random()*L.facts.length)]:'';}
function needChip(){const el=$('#needChip'),p=activePet();if(!el)return;if(!p||!p.needs.length){el.style.display='none';return;}el.style.display='';el.textContent=`🐾 ${NEEDS[p.needs[0]].label}${p.needs.length>1?` (+${p.needs.length-1})`:''}`;el.title=`Go to ${NEED_PLACE[p.needs[0]].where}`;el.setAttribute('aria-label',p.needs.map(n=>`${NEEDS[n].label}. Go to ${NEED_PLACE[n].where}`).join('. '));}

/* ---------- WORLDv7 E2: the original outfits (Boutique) and the three-phase egg reveal ----------
   Outfits are the original 12 (legacy.js `fits`, with the original art on a Moon Mochi preview): each is bought once with
   stardust, then any pet can wear it (head, face and neck slots), exactly as in the original. The 3D follower wears a 3D
   version. Hatching uses the original reveal: two taps (the second glows in the hidden pet's rarity colour), a charge
   (0.9 s, 1.8 s for ultra/legendary/shiny, 2.6 s for the Cuddle Fox; tap to skip), then the reveal. */
const FITS=LEG.fits||[],FITK=Object.fromEntries(FITS.map(f=>[f.id,f])),FIT_SLOTS=['head','face','neck'];
function fitAccessory(fit,sh){const g=new T.Group();if(!fit)return g;const top=.84*sh[1],ey=.5*sh[1],ez=.36*sh[2],M=c=>TM({color:c});
 const put=(geo,c,x,y,z,rx=0,rz=0)=>{const m=mesh(geo,M(c),x,y,z,g);m.rotation.x=rx;m.rotation.z=rz;return m;};
 switch(fit.head){case 'sweatband':put(new T.TorusGeometry(.36*sh[0],.05,8,24),0xff2fd0,0,top-.12,0,PI/2);break;
  case 'clips':put(new T.SphereGeometry(.06,8,6),0x9ad7ff,-.2,top-.05,.15);put(new T.SphereGeometry(.06,8,6),0xffb3e6,.18,top-.03,.15);break;
  case 'bucket':put(new T.CylinderGeometry(.25,.32,.2,16),0xb7f5c9,0,top+.05,0);put(new T.CylinderGeometry(.45,.45,.03,20),0x7ad79a,0,top-.04,0);break;
  case 'bunny':for(const k of [-1,1])put(new T.CapsuleGeometry?new T.CapsuleGeometry(.06,.3,4,8):new T.CylinderGeometry(.06,.06,.35,8),0xffe6f4,k*.14,top+.2,0,0,-k*.25);break;
  case 'bow':put(new T.ConeGeometry(.1,.2,8),0xff8fc8,.12,top,.05,0,PI/2);put(new T.ConeGeometry(.1,.2,8),0xff8fc8,.34,top,.05,0,-PI/2);break;
  case 'flowers':for(let i=0;i<7;i++){const a=-PI*.45+i*PI*.15;put(new T.SphereGeometry(.05,8,6),[0xffd76a,0xff8fc8,0xffffff,0xb58cff][i%4],Math.sin(a)*.34*sh[0],top-.04+Math.cos(a)*.05,Math.cos(a)*.12);}break;
  case 'antenna':for(const k of [-1,1]){put(new T.CylinderGeometry(.012,.012,.3,6),0xc9c2ff,k*.15,top+.12,0,0,-k*.3);put(new T.SphereGeometry(.05,8,6),0xff7ad9,k*.2,top+.27,0);}break;
  case 'beanie':put(new T.SphereGeometry(.33*sh[0],16,8,0,TAU,0,PI/2),0x5b8cff,0,top-.15,0);put(new T.SphereGeometry(.06,8,6),0xffffff,0,top+.18,0);break;
  case 'tiara':put(new T.ConeGeometry(.16,.18,5,1,true),0xffd76a,0,top+.04,.05);put(new T.SphereGeometry(.04,8,6),0xff4d6d,0,top+.06,.18);break;}
 if(fit.face==='shades')for(const k of [-1,1])put(new T.BoxGeometry(.13,.08,.02),0x221133,k*.14*sh[0],ey,ez+.06);
 if(fit.face==='hearts')for(const k of [-1,1])put(new T.SphereGeometry(.07,8,6),0xff5aaa,k*.14*sh[0],ey,ez+.05);
 if(fit.neck==='scarf')put(new T.TorusGeometry(.33*sh[0],.06,8,24),0xff6b8a,0,.2*sh[1],0,PI/2);
 return g;}
function boutiquePanel(){const p=activePet(),fit=(p&&p.fit)||{};let h=`<h2 id="lxT">👗 Boutique</h2><p class="model">Buy an outfit once and any pet can wear it. ${p?`Dressing: <b>${esc(petLabel(p))}</b>.`:'Hatch a pet and make it your follower to dress it.'} You have ${SAVE.dust} ✦.</p><div class="fitgrid">`;
 for(const f of FITS){const own=!!SAVE.fits[f.id],on=fit[f.slot]===f.id;h+=`<div class="fitcard${on?' on':''}"><span class="fprev">${f.svg||''}</span><b>${esc(f.name)}</b><span class="model">${esc(f.style)} · ${esc(f.slot)}</span>
  ${!p?'':on?`<button class="act alt" data-lx="fitoff" data-f="${f.id}">Take off</button>`:own?`<button class="act" data-lx="fitwear" data-f="${f.id}">Wear</button>`:`<button class="act" data-lx="fitbuy" data-f="${f.id}" ${SAVE.dust<f.cost?'disabled':''}>${f.cost} ✦</button>`}</div>`;}
 return h+'</div>';}
function fitAct(a,fid){const p=activePet(),f=FITK[fid];if(!p||!f)return;p.fit=p.fit||{};
 if(a==='fitbuy'){if(SAVE.fits[fid]||SAVE.dust<f.cost)return;SAVE.dust-=f.cost;$('#dust').textContent=SAVE.dust;SAVE.fits[fid]=1;p.fit[f.slot]=fid;SFX.coin();toast(`${f.name} unlocked! Any pet can wear it now.`,4000);}
 else if(a==='fitwear'){if(!SAVE.fits[fid])return;p.fit[f.slot]=fid;}
 else if(a==='fitoff'){if(p.fit[f.slot]===fid)delete p.fit[f.slot];}
 persist();if(petFollower){petFollower.u=-1;}petsRefresh();}
function buildBoutique(W,x,z){const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);mesh(rboxGeo(2.6,1.1,1.2),mat(0xff8fc8),0,.55,0,g);
 const roof=mesh(new T.ConeGeometry(1.9,1,4),TM({color:0xffd76a}),0,2.6,0,g);roof.rotation.y=PI/4;for(const sx of [-1.1,1.1])mesh(new T.CylinderGeometry(.08,.08,1.6,8),mat(0xffffff),sx,1.9,.45,g);
 const lb=label('👗 Boutique',{h:.5,border:'#ff8fc8'});lb.position.set(0,3.6,0);g.add(lb);W.circles.push({x,z,r:1.5,top:9});
 W.items.push({id:'boutique',x,z,size:1.4,reach:1.3,cue:true,top:3,label:()=>'Boutique: outfits for your pet',ok:()=>true,act:()=>{LX={id:CUR.lessons[0].id,view:'boutique',i:0};hideCard();$('#lx').classList.add('on');lxRender();}});}
// the original three-phase reveal
const hatchBig=res=>['ultra','legendary','cosmic'].includes(res.c.rar)||res.shiny;
function revealPanel(){const H=LX.hatch,E=LEG.eggs[LX.egg],res=H.res,gc=rarCol(res.c.rar),big=hatchBig(res);
 if(H.taps<3){const head=['Tap the egg!','Something is moving...',big?'Whoa, it is glowing like crazy!':'It is about to hatch!'][H.taps];
  return `<div class="eyebrow">${esc(E.name)}</div><h2 id="lxT">${head}</h2><button class="eggstage hl${H.taps}${H.taps===2&&res.shiny?' rainbow':''}" data-lx="eggtap" aria-label="Tap the egg to crack it" style="--gc:${H.taps===1?'#ffffff':gc}">${(E.svgs&&E.svgs[H.taps])||E.svg}</button><p class="model">${3-H.taps} more tap${3-H.taps===1?'':'s'}</p>`;}
 return `<div class="eyebrow">${esc(E.name)}</div><h2 id="lxT">${big?'Here it comes!':'Hatching!'}</h2><button class="eggstage charge" data-lx="eggskip" aria-label="Skip" style="--gc:${gc}">${(E.svgs&&E.svgs[2])||E.svg}<span class="rays"></span></button><p class="model">Tap to skip</p>`;}
function hatchShow(){const H=LX&&LX.hatch;if(!H||LX.view!=='reveal')return;clearTimeout(H.timer);LX.view='hatch';lxRender();SFX.hatch();if(hatchBig(H.res)){const f=$('#flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}}
function chargeMs(res){return res.c.id==='cuddlefox'?2600:hatchBig(res)?1800:900;}

/* ---------- WORLDv8 E3: the original first-person 3D boss arena (arena.js, copied from the game by tools/build-world-arena.js) ----------
   The arena draws with its own renderer in its own full-screen layer; while it is open the world neither updates nor draws
   (one 3D scene at a time on a phone), and leaving it disposes the arena's renderer, geometry and textures. Questions come
   from the original bank of the boss's orbit; answers move the question boxes like missions; the end of the fight goes
   through finishBossBattle, so first-win rewards, Hydrogen and the rematch bonus stay the original ones. The question-panel
   battle stays available as the Classic battle (also used when WebGL is missing). */
let ARX=null,arenaO=0;const ARSET={ar:{},diff:'normal'};
const arenaOn=()=>document.body.classList.contains('in-arena');
function arenaHost(){if(ARX||!window.SQC_ARENA)return ARX;
 const st=document.createElement('style');st.textContent=window.SQC_ARENA_CSS||'';document.head.appendChild(st);ARSET.ar=Object.assign({},SAVE.arSet||{});
 /* GREV Z.ai H1: with the device's Reduce Motion on, the arena's Calm camera starts on until the player picks it in the
    arena menu; that automatic 'on' is not written to the save, so turning Reduce Motion off later is honoured. */
 const autoCalm=typeof ARSET.ar.calm!=='boolean'&&DETAIL_MOTION.matches;if(autoCalm)ARSET.ar.calm=true;
 const ALLQ={};for(let o=1;o<=8;o++)ALLQ[o]=CUR.bank.filter(q=>q.id.split('-')[0]===String(o));
 const SFXMAP={good:'coin',bad:'fizzle',boing:'jump',orb:'crystal',rare:'hatch',tap:'lever',whoosh:'launch'};
 ARX=window.SQC_ARENA({toast,esc,rnd:a=>a[Math.floor(Math.random()*a.length)],shuffle:shuf,sfx:(n)=>{const k=SFXMAP[n]||n;if(SFX[k])SFX[k]();},buzz:()=>{},musicDuck:()=>{},
  showQ:()=>{LX={id:CUR.lessons.find(l=>l.o===arenaO).id,view:'bossintro',i:0,o:arenaO};$('#lx').classList.add('on');startBossBattle(arenaO);},
  go:()=>{lxClose&&LX&&lxClose();},
  finishBoss:(win)=>{const r=ARX.R||{},o=arenaO;LX={id:CUR.lessons.find(l=>l.o===o).id,view:'boss',i:0,o,boss:{hp:win?0:1,max:7+o,sh:r.shields||0,maxSh:r.maxSh||4,hq:r.hq||0,hBonus:r.hBonus||0,streak:0,best:r.streak||0,correct:r.correct||0,learnedNow:r.learnedNow||0,msg:'',paid:false}};hideCard();$('#lx').classList.add('on');finishBossBattle();},
  recordQ:(q,ok)=>{const M={learnedNow:0,correct:0,streak:0,hq:0,hBonus:0,best:0,msg:''};questionAnswered(M,q,ok);},
  learnClear1:id=>learnClear(id),qBox:id=>(SAVE.q[id]||{}).b||0,wPick:arr=>{let tot=0;const ws=arr.map(q=>{const w=qWeight(q);tot+=w;return w;});let r=Math.random()*tot;for(let i=0;i<arr.length;i++){r-=ws[i];if(r<0)return arr[i];}return arr[arr.length-1];},
  crewName:()=>'',captainSpec:()=>null,HUMANS:{},save:()=>{const a=Object.assign({},ARSET.ar);if(autoCalm&&a.calm===true&&typeof (SAVE.arSet||{}).calm!=='boolean')delete a.calm;SAVE.arSet=a;persist();},
  S:{set:ARSET,name:'Captain',get q(){return SAVE.q;},get stats(){return SAVE.stats;}},ALLQ,Q2C:QOWNER,LESSON:LES,BOSSES:LEG.bosses});
 return ARX;}
function arenaGo(o){const A=arenaHost();if(!A)return false;rideOff();if(LX)lxClose();hideCard();arenaO=o;keys.clear();A.arenaStart(o);return true;}
// the date and the vibration, here because closing a finished boss battle needs them (moved from part 08, unchanged)
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
/* GREV r3 (Vibe C7): which way to vibrate is decided once, and the hidden switch is made once and reused */
let BUZ_V=null,BUZ_SW=null;
function buzz(k){if(SAVE.hapOff)return;const p=(LEG.hap||{})[k];if(!p)return;if(TEST)(window.__bz=window.__bz||[]).push(k);
 if(BUZ_V===null)BUZ_V=typeof navigator.vibrate==='function';
 try{if(BUZ_V){navigator.vibrate(p);return;}}catch(e){}
 try{if(!BUZ_SW||!BUZ_SW.isConnected){const l=document.createElement('label'),i=document.createElement('input');l.style.display='none';l.setAttribute('aria-hidden','true');i.type='checkbox';i.tabIndex=-1;i.setAttribute('switch','');l.appendChild(i);document.head.appendChild(l);BUZ_SW=l;}BUZ_SW.click();}catch(e){}}
