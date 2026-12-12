'use strict';
/* Squish Cosmos 3D world, part 7 of 9: Home, station modules, stargazing, comets, riding and squishing your pet.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- BEST step 2: Home. The creatures you have hatched live here (up to 16, rarest in the middle). ----------
   Walk up and USE (or tap) one to squish it and hear its fact. The room is built on the first visit and re-filled whenever
   the collection has changed. Names, rarities and facts are the original game's (legacy.js). */
const HOME_MAX=16,homeMax=()=>HOME_MAX+(hasMod('habitat')?6:0);
function buildHome(){const W=newWorld('home'),s=W.scene;sky(W,0x241440,0x3a2466,34,90);
 s.add(new T.HemisphereLight(0xffeaf6,0x4a3070,2));const sun=new T.DirectionalLight(0xfff0d8,1.1);sun.position.set(6,18,8);s.add(sun);
 const fl=mesh(new T.CircleGeometry(11,48),mat(0x6b4fa8),0,0,0,s);fl.rotation.x=-PI/2;
 const rug=mesh(new T.CircleGeometry(7.8,48),mat(0xff9ec8),0,.012,0,s);rug.rotation.x=-PI/2;const r2=mesh(new T.RingGeometry(4,4.35,48),mat(0xffe08a),0,.016,0,s);r2.rotation.x=-PI/2;
 mesh(new T.CylinderGeometry(11,11,3.4,48,1,true),TM({color:0xe6daff,side:T.BackSide}),0,1.7,0,s);   // round wall, seen from inside only
 for(let k=0;k<8;k++){const a=k/8*TAU+.39,w=mesh(new T.CircleGeometry(.7,20),new T.MeshBasicMaterial({color:0xffe6a8}),Math.sin(a)*10.9,2.1,Math.cos(a)*10.9,s);w.lookAt(0,2.1,0);}
 W.bound={x:0,z:0,r:10.1};W.spawn={x:0,z:7.4,f:PI};W.entries={outdoor:W.spawn};W.camIn=.72;
 mesh(new T.CylinderGeometry(1.2,1.2,.16,24),mat(0x6a59b8),0,.08,9.2,s);const pl=label('↩ Main map',{h:.5,border:'#45d6a6'});pl.position.set(0,2.2,9.2);s.add(pl);
 W.items.push({id:'home-exit',x:0,z:9.2,size:1.1,reach:1.4,cue:true,top:2.4,label:()=>'Back to the main map',ok:()=>true,act:()=>goWorld('outdoor')});
 const tl=label('🏠 Home',{h:.7,border:'#ff8fc8'});tl.position.set(0,5.2,-9.5);s.add(tl);
 mesh(rboxGeo(1.1,1,.7),mat(0x2a1f66),-8.2,.5,3.4,s);const bk=label('🐾 Pet Book',{h:.4,border:'#ffd76a'});bk.position.set(-8.2,1.9,3.4);s.add(bk);W.circles.push({x:-8.2,z:3.4,r:.8,top:9});
 W.items.push({id:'home-book',x:-8.2,z:3.4,size:.7,reach:1.4,cue:true,top:1.7,label:()=>'Open the Pet Book',ok:()=>true,act:()=>$('#bPets').click()});
 W.homePets=[];W.homeSig=null;W.homeG=null;return W;}
function homeList(){const rank=k=>LEG.tiers.indexOf(k);return Object.keys(SAVE.cr).filter(id=>CRE[id]&&(SAVE.cr[id].n||0)>0).sort((a,b)=>rank(CRE[b].rar)-rank(CRE[a].rar)||CRE[a].name.localeCompare(CRE[b].name)).slice(0,homeMax());}
function homeRefresh(W){const ids=homeList(),sig=ids.map(id=>id+(SAVE.cr[id].s?'*':'')).join();if(sig===W.homeSig)return;W.homeSig=sig;
 if(W.homeG){W.scene.remove(W.homeG);freeObj(W.homeG);W.homeG.traverse(o=>{const k=LABELS.indexOf(o);if(k>=0){LABELS.splice(k,1);if(o.material.map)o.material.map.dispose();}});}
 W.homePets.forEach(h=>h.hearts.forEach(heartGone));W.homePets=[];W.items=W.items.filter(i=>!/^homepet-/.test(i.id));W.circles=W.circles.filter(c=>!c.home);
 const g=W.homeG=new T.Group();W.scene.add(g);
 if(!ids.length){const e=label('No creatures yet. Hatch an egg and it will live here!',{h:.5,border:'#ffd76a'});e.position.set(0,2.4,0);g.add(e);return;}
 const n=ids.length,inner=Math.min(n,5),outer=n-inner;
 ids.forEach((id,i)=>{const c=CRE[id],own=SAVE.cr[id],mid=i<inner,k=mid?i:i-inner,cnt=mid?inner:outer,a=(k/cnt)*TAU+(mid?0:.3),R=mid?(inner===1?0:2.4):6.2,x=Math.sin(a)*R,z=-Math.cos(a)*R-(mid?.4:0);
  const col=new T.Color(rarCol(c.rar));mesh(new T.CylinderGeometry(.78,.86,.22,24),TM({color:col}),x,.11,z,g);
  const o=makeCreature3D(c);if(own.s){const sp=glow(0xfff2a8,1.5,.55);sp.position.y=.5;o.g.add(sp);}g.add(o.g);
  const lb=label(c.name+(own.s?' ✨':''),{h:.32,border:rarCol(c.rar)});lb.position.set(x,2+(c.shape==='big'?.3:0),z);g.add(lb);
  const e={o,id,x,z,y:.22,f:0,hop:i*1.7,cheer:0,squish:0,hearts:[]};W.homePets.push(e);W.circles.push({x,z,r:.8,top:9,home:1});
  W.items.push({id:'homepet-'+id,x,z,size:.75,reach:1.25,top:2.3,label:()=>`Squish ${c.name}`,ok:()=>true,act:()=>{squishPet(e);SFX.squish();toast(`${c.name} · ${rarLbl(c.rar)}${own.n>1?` · you have ${own.n}`:''}. ${c.fact||''}`,6500);}});});}
function homeStep(dt,t){for(const e of W.homePets){e.cheer=Math.max(0,e.cheer-dt);const bob=Math.sin(t*1.6+e.hop)*.03+(e.cheer>0?Math.abs(Math.sin(e.cheer*9))*.35:0);
  e.f+=angDiff(e.f,Math.atan2(P.x-e.x,P.z-e.z))*Math.min(1,dt*3);e.o.g.position.set(e.x,e.y+bob,e.z);e.o.g.rotation.y=e.f;petScale(e,1+Math.sin(t*2.2+e.hop)*.025,dt);heartsStep(e,dt,e.y+bob);}}
/* ---- station modules: the original MODS (names, prices, perks, icons from legacy.js) on 9 build pads around the Home room ---- */
const MODS=LEG.mods||[],MODK=Object.fromEntries(MODS.map(m=>[m.id,m]));
function dustMult(){return 1+(hasMod('telescope')?.05:0)+(hasMod('greenhouse')?.10:0)+(hasMod('observatory')?.15:0);}   /* original: pet care and stargazing */
function shinyOdds(){return (LEG.shinyOdds||500)/(hasMod('beacon')?2:1);}   /* original: 1 in 500, 1 in 250 with the Rainbow Beacon */
const MOD_LOOK={telescope:['🔭',0x82c9ff],habitat:['🏡',0x78f0c6],solar:['☀️',0x3f6fd8],studio:['🎵',0xff8fc8],greenhouse:['🌱',0x4cc77a],radio:['📡',0xdfe6f5],beacon:['🌈',0xffd76a],observatory:['🏛️',0xe6e0ff],reactor:['⚛️',0xffb347]};
const MOD_NOTE={habitat:'In the 3D world: 22 creatures live in your Home instead of 16.'};
const modPos=i=>{const a=(40+i*26.5)*PI/180;return {x:Math.sin(a)*8.6,z:Math.cos(a)*8.6};};   /* the back three quarters of the room: clear of the exit and the Pet Book */
function modsRefresh(W){if(!W||W.name!=='home'||!MODS.length)return;const sig=SAVE.mods.join();if(sig===W.modSig)return;W.modSig=sig;
 if(W.modG){W.scene.remove(W.modG);freeObj(W.modG);W.modG.traverse(o=>{const k=LABELS.indexOf(o);if(k>=0){LABELS.splice(k,1);if(o.material.map)o.material.map.dispose();}});}
 W.items=W.items.filter(i=>!/^mod-/.test(i.id));W.circles=W.circles.filter(c=>!c.mod);const g=W.modG=new T.Group();W.scene.add(g);
 for(let i=0;i<9;i++){const {x,z}=modPos(i),m=MODK[SAVE.mods[i]],L=m&&MOD_LOOK[m.id];mesh(new T.CylinderGeometry(.72,.8,.2,24),mat(m?0x4a3a9e:0x3a2c78),x,.1,z,g);
  if(m)mesh(new T.SphereGeometry(.55,20,10,0,TAU,0,PI/2),mat(L[1]),x,.2,z,g);
  const lb=label(m?L[0]+' '+m.name:'＋ Build',{h:m?.36:.32,border:m?'#45d6a6':'#ffd76a'});lb.position.set(x,m?1.35:1.05,z);g.add(lb);W.circles.push({x,z,r:.75,top:9,mod:1});
  W.items.push({id:'mod-'+i,x,z,size:.75,reach:1.3,top:m?1.1:.8,label:()=>m?m.name+': '+m.perk:'Build a station module',ok:()=>true,act:()=>modsOpen(i)});}}
function modsOpen(i){LX={id:CUR.lessons[0].id,view:'mods',i:0,slot:i};hideCard();$('#lx').classList.add('on');lxRender();}
function modBuild(i,id){const m=MODK[id];if(!m||!(i>=0&&i<9)||hasMod(id)||SAVE.mods[i]||SAVE.dust<m.cost)return;SAVE.dust-=m.cost;SAVE.mods[i]=id;$('#dust').textContent=SAVE.dust;persist();
 SFX.coin();buzz('good');toast(`${m.name} built! ${m.perk}.`,4500);const Wh=WORLDS.home;modsRefresh(Wh);if(id==='habitat'&&Wh)homeRefresh(Wh);}
/* the original Music Studio beat (92 bpm, 16 steps): kick, snare and hat noise, bass, and a melody every other bar */
const BEAT_MEL=[392,0,0,466,0,523,0,0,587,0,523,0,466,0,392,0];
function beatNoise(t,dur,hp,vol){const len=Math.floor(AC.sampleRate*dur),b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
 const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='highpass';f.frequency.value=hp;g.gain.value=vol;s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t);}
function beatKick(t){const o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+.32);}
function beatStop(){if(BEAT_T){clearInterval(BEAT_T);BEAT_T=0;}}
function beatToggle(){if(BEAT_T){beatStop();if(SAVE.music&&SAVE.sound)musicPlay(SAVE.music);return;}audio();if(!AC||!SAVE.sound){toast('Turn the sound on (🔊) to play the beat.');return;}
 musicStop();BEAT_S=0;BEAT_T=setInterval(()=>{if(!AC||!SAVE.sound){beatStop();return;}const t=AC.currentTime+.02,s=BEAT_S%16;
  if(s===0||s===7||s===8||s===10)beatKick(t);if(s===4||s===12)beatNoise(t,.16,1200,.35);if(s%2===0||s===15)beatNoise(t,.04,7000,.12);
  const m=BEAT_MEL[s];if(m&&Math.floor(BEAT_S/16)%2===1)tone(m,.22,'triangle',.06,0,.02);if(s===0)tone(98,.5,'sine',.18,0,.02);if(s===8)tone(116.5,.5,'sine',.16,0,.02);BEAT_S++;},60/92/4*1000);}
/* ---- stargazing (the original CONST game): a telescope on the main map; tap the stars in order to draw one of the 5 original constellations ---- */
const CONSTS=LEG.consts||[];
function starTap(i){const G=LX&&LX.cg;if(!G||G.next>=G.c.stars.length||i!==G.next){if(G&&i>G.next&&G.next<G.c.stars.length)SFX.fizzle();return;}G.next++;if(G.next<G.c.stars.length){SFX.lever();return;}
 /* finished: the original pays +10 ✦ (times the module bonus), or instead meets a pet's stargaze need with a +15 bonus */
 SFX.crystal();buzz('good');const p=activePet();if(p&&p.needs.includes('stargaze')){const d=SAVE.dust;needDone('stargaze',15);G.res=`+${SAVE.dust-d} ✦ · ${petLabel(p)} loved stargazing!`;}
 else{const g=Math.round(10*dustMult());SAVE.dust+=g;$('#dust').textContent=SAVE.dust;persist();G.res=`+${g} ✦ for stargazing`;}}
/* ---- comets (the original galaxy: one streaks across the sky every 5-10 s for 3.4 s with a sparkly tail); outdoor skies only, never indoors or with reduced motion ---- */
const COMET={g:null,t:6,life:0,p:null,v:null,on:!TEST};
function cometSpawn(){const C=COMET;if(!C.g){C.g=new T.Group();for(let i=0;i<7;i++){const g=glow(i?0x9fd8ff:0xffffff,i?3.6-i*.3:5.5,i?.75-i*.09:1);g.material.fog=false;g.material.depthTest=false;g.renderOrder=9;C.g.add(g);}C.p=new T.Vector3();C.v=new T.Vector3();}
 /* the path is picked on screen (upper part, edge to edge) at 60 m, so it shows whatever way the camera looks */
 const s=Math.random()<.5?1:-1,y0=.7+Math.random()*.2,at=(x,y)=>{const d=new T.Vector3(x,y,.5).unproject(camera).sub(camera.position).normalize();return camera.position.clone().addScaledVector(d,60);};
 C.p.copy(at(-1.3*s,y0));C.v.copy(at(1.3*s,y0-.25)).sub(C.p).divideScalar(3.4);
 if(C.g.parent)C.g.parent.remove(C.g);W.scene.add(C.g);C.g.visible=true;C.life=3.4;cometStep(0);}
function cometStep(dt){const C=COMET;if(C.life>0){C.life-=dt;C.p.addScaledVector(C.v,dt);C.g.children.forEach((s,i)=>s.position.copy(C.p).addScaledVector(C.v,-i*.085));
  if(C.life<=0||C.g.parent!==W.scene){C.life=0;C.g.visible=false;}return;}
 if(!C.on||W.camIn||DETAIL_MOTION.matches)return;C.t-=dt;if(C.t<=0){C.t=5+Math.random()*5;cometSpawn();}}
function ensureWorld(name){if(WORLDS[name])return WORLDS[name];
 if(name==='home'){const Wh=buildHome();WORLDS.home=Wh;Wh.items.push(petItem());cueRings(Wh);mergeStatic(Wh);return Wh;}   // built on the first visit, like the zones
 if(!ZONE_NAMES.includes(name))return null;
 const Wz=buildZone(name);WORLDS[name]=Wz;zonesBuilt++;buildPosts(name);postRefresh();Wz.items.push(petItem());cueRings(Wz);buildWorldDetails(Wz);mergeStatic(Wz);zoneRefresh();if(FC.W===Wz)fcPaint();return Wz;}
/* ---------- BEST step 2: ride your pet, squish your pet ----------
   Riding: your follower (or Moon Mochi) grows, carries the captain and moves 1.75 times faster. R or the Ride button.
   Squish: tap or click any pet (or USE next to it): it squashes, bounces back and sends up a heart. */
let RIDE=null,RIDE_Y=0;const RIDE_SPD=1.75,RIDE_SCALE=1.9;
SFX.step=()=>tone(150+Math.random()*50,.045,'triangle',.022,.55);SFX.hop=()=>tone(118,.09,'sine',.045,1.5);
SFX.squish=()=>{tone(640,.08,'sine',.08,.55);tone(360,.13,'sine',.07,1.6,.07);};SFX.mount=()=>{tone(392,.08,'triangle',.06);tone(523,.1,'triangle',.06,0,.07);tone(659,.14,'triangle',.06,0,.14);};
const petNameOf=p=>p.o.name||'your pet';
function rideToggle(){if(busy||LX||arenaOn())return;if(RIDE){rideOff();SFX.thunk();return;}
 const p=petFollower||pets[0];if(!p)return;p.base=p.o.g.scale.x;RIDE=p;SFX.mount();rideUI();
 if(!SAVE.rideTip){SAVE.rideTip=1;persist();toast(`You are riding ${petNameOf(p)}! Riding is faster. ${TOUCH?'Tap the button':'Press R'} again to hop off.`,5200);}}
function rideStep(p,dt){const spd=Math.hypot(P.vx,P.vz),k=clamp(spd/6,0,1),s=lerp(p.o.g.scale.x,(p.base||1)*RIDE_SCALE,1-Math.exp(-dt*10));
 p.x=P.x;p.z=P.z;p.y=P.y;p.f=P.f;p.hop+=dt*spd*1.5;p.cheer=Math.max(0,p.cheer-dt);const hop=P.ground?Math.abs(Math.sin(p.hop))*.16*k:0;
 p.o.g.scale.setScalar(s);p.o.g.position.set(P.x,P.y+hop,P.z);p.o.g.rotation.y=P.f;petScale(p,1+Math.sin(p.hop*2)*.07*k,dt);
 const gnd=groundAt(W,P.x,P.z,P.y,.1);p.o.shadow.position.set(P.x,gnd+.025,P.z);p.o.shadow.scale.setScalar(s*clamp(1-(P.y-gnd)*.2,.4,1));
 RIDE_Y=(p.o.sh?.78*p.o.sh[1]:.62)*s+hop;heartsStep(p,dt,P.y+RIDE_Y+.6);}
function petScale(p,sq,dt){let y=sq,xz=1/Math.sqrt(sq);if(p.squish>0){p.squish-=dt;const k=Math.sin(clamp(1-p.squish/.45,0,1)*PI);y*=1-.45*k;xz*=1+.32*k;}p.o.body.scale.set(xz,y,xz);}
function heartsStep(p,dt,fy){for(const h of p.hearts.slice()){h.t+=dt;h.h.position.set(p.x,fy+1.1+h.t*1.2,p.z);h.h.material.opacity=clamp(1.4-h.t,0,1);if(h.t>1.4){heartGone(h);p.hearts.splice(p.hearts.indexOf(h),1);}}}
// a tap or click on a pet squishes it
const tapRay=new T.Raycaster(),tapV=new T.Vector2();
function tapWorld(x,y){if(LX||busy||arenaOn())return false;tapV.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);tapRay.setFromCamera(tapV,camera);
 const cands=pets.concat(W.homePets||[],W.crit||[]),hit=tapRay.intersectObjects(cands.map(q=>q.o.g),true)[0];if(!hit)return false;
 const p=cands.find(q=>{let o=hit.object;while(o){if(o===q.o.g)return true;o=o.parent;}return false;});if(!p)return false;squishPet(p);SFX.squish();chatTap(p);return true;}
// BEST1: every heart used to make its own canvas texture and stay in the sign list for ever; now all hearts share one texture
let HEART0=null;
function petCheer(){for(const p of pets){p.cheer=1.4;heart(p);}}
// one switch for doors and rockets: the captain and every pet move together; each pet group lives in exactly one scene
// rockets: board, lift off (captain and pets ride inside), fade, and land at the other pad
let launch=null,landing=null;
function stepRockets(dt){
 if(launch){const L=launch;L.t+=dt;L.R.position.y=L.y0+Math.max(0,L.t-.15)**2*10;const f=L.R.userData.flame;f.material.opacity=Math.min(1,L.t*4);const fs=2+Math.random()*.6;f.scale.set(fs,fs*1.6,1);
  if(L.t>.75&&!L.switched){L.switched=true;fadeSwitch(L.to,()=>{L.R.position.y=L.y0;f.material.opacity=0;launch=null;const R2=W.rocket;if(R2){landing={R:R2,t:0,y0:R2.position.y};SFX.land();puff(W,R2.position.x,.4,R2.position.z,0xffe6c2);}});}}
 if(landing){const L=landing;L.t+=dt;const k=clamp(L.t/.8,0,1);L.R.position.y=L.y0+(1-k)*(1-k)*1.2;L.R.userData.flame.material.opacity=1-k;if(k>=1){L.R.position.y=L.y0;L.R.userData.flame.material.opacity=0;landing=null;}}}
const LOCN={home:'Home',outdoor:'Neighbourhood',nursery:'Star Nursery',moon:'Moon Base',solar:'Solar Walk',...Object.fromEntries(Object.entries(ZONES).map(([k,z])=>[k,`Orbit ${z.o} · ${z.name}`]))};
let wasInField=false,camBench=null;
const visited={};let busy=false;
