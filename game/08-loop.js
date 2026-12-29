'use strict';
/* Squish Cosmos 3D world, part 8 of 10: camera, the next-step guide, input, simulation, the main loop, the test hook, critters, Daily Star.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- camera ---------- */
const MODES={adv:{d:9.5,pitch:.46,la:.9,turn:1.25},high:{d:13,pitch:.86,la:0,turn:0},close:{d:5,pitch:.3,la:.36,turn:2.2}};
const cam={mode:CAM0,yaw:0,zoom:1,pitchAdj:0,d:MODES[CAM0].d,pitch:MODES[CAM0].pitch,tx:P.x,ty:1,tz:P.z,lastDrag:-9,dragging:false,focusYaw:0,focusT:0,watchT:0,watchY:0};
cam.yaw=P.f+PI;
/* ---------- BEST step 2: one "next step" at all times ----------
   A single chip under the place name says what to do next, worked out from the save (nothing new is stored):
   hatch the free egg -> the next station of the next orbit -> that orbit's boss (once 60% is done) -> the next orbit.
   Its arrow points to the next waypoint: the thing itself if it is in this place, otherwise the way out or the entrance. */
function guideStep(){
 if(GUIDE_PIN){   // a station the player chose in its lesson panel comes first, until it is done
  if(STN[GUIDE_PIN]&&!lessonDone(GUIDE_PIN)){const Lp=LES[GUIDE_PIN],sp=STN[GUIDE_PIN];return {k:'stn',t:`Try “${Lp.title}”`,w:sp.world,id:GUIDE_PIN,o:Lp.o,tip:`You chose “${Lp.title}” at ${sp.place}.`};}GUIDE_PIN=null;}
 if(!SAVE.pets.length&&(SAVE.free.solar||0)>0)return {k:'egg',t:'Hatch your free Solar Egg',w:'outdoor',item:'egg-solar',tip:'Your first pet is inside the Solar Egg, beside the Orbit 1 entrance. Walk up to it and press USE. A better Egg Exam score gives better odds for a rare pet.'};
 const o=nextOrbit();if(!o){const left=LEG.creatures.length-Object.keys(SAVE.cr).length;return {k:'done',t:left?`All 8 bosses beaten · ${left} creatures to find`:'Everything found. You did it!',w:null,tip:'You have beaten every boss. Keep hatching eggs to finish the Pet Book and the scientist cards.'};}
 const zone=ZONE_OF_ORBIT[o],zn=o===1?'Solar Walk':ZONES[zone].name,pr=orbitProgress(o);
 if(bossOpen(o))return {k:'boss',t:`Battle the Orbit ${o} boss`,w:zone,o,tip:`The Orbit ${o} boss is ready in the ${zn}. Win to open Orbit ${o+1<=8?o+1:8} and earn a free egg.`};
 const cands=CUR.lessons.filter(l=>l.o===o&&!lessonDone(l.id)&&STN[l.id]),L=cands.find(l=>STN[l.id].world===zone)||cands[0];   // this orbit's own place first
 if(L){const st=STN[L.id];return {k:'stn',t:`Try “${L.title}”`,w:st.world,id:L.id,o,tip:`Next: “${L.title}” at ${st.place}. ${pr.done} of the ${pr.need} stations needed before the Orbit ${o} boss are done.`};}
 return {k:'boss',t:`Battle the Orbit ${o} boss`,w:zone,o,tip:`The Orbit ${o} boss waits in the ${zn}.`};}
// where that step is, inside its own world
function guideSpot(g){
 if(g.k==='egg'){const it=WORLDS.outdoor.items.find(i=>i.id===g.item);return it&&{x:it.x,z:it.z};}
 if(g.k==='boss'){const b=BOSS3D[g.o];return b?{x:b.x,z:b.z}:{x:0,z:g.o===1?-16:-27};}
 if(g.k==='stn'){const st=STN[g.id];if(BDEF[g.id]&&st.slot!=null){const [bx,bz]=SLOTS[st.slot];return {x:bx,z:bz};}const knob=W.items.find(i=>i.id===st.activity);return knob?{x:knob.x,z:knob.z,control:knob.id}:{x:st.x,z:st.z};}
 return null;}
// the next waypoint from where the captain stands now
function guideWaypoint(g){if(!g.w)return null;if(W.name===g.w)return guideSpot(g);
 if(W.name!=='outdoor'){const ex=W.items.find(i=>i.id==='zone-home'||i.id==='solar-home'||i.id==='rocket'||i.id==='home-exit');return ex?{x:ex.x,z:ex.z,via:'the way back to the main map'}:W.name==='nursery'?{x:0,z:7.2,via:'the Nursery door'}:null;}
 if(g.w==='nursery'){const t=W.triggers.find(t=>t.go==='nursery');return t&&{x:(t.x0+t.x1)/2,z:(t.z0+t.z1)/2,via:'the Star Nursery'};}if(g.w==='moon'){const r=W.items.find(i=>i.id==='rocket');return r&&{x:r.x,z:r.z,via:'the Moon rocket'};}
 const a=ARCH.find(q=>ZONE_OF_ORBIT[q.o]===g.w);return a?{x:a.x,z:a.z,via:`the Orbit ${a.o} entrance`}:null;}
let GUIDE=null,guideN=0,gwLast='',guideKey=null,GUIDE_PIN=null;
function gwPtrTick(){
 const el=$('#gwPtr');if(LX||busy||cardBench||arenaOn()){if(gwLast!=='hide'){el.style.display='none';gwLast='hide';}return;}
 if(!GUIDE||guideN++%20===0){GUIDE=guideStep();const k=GUIDE.k+':'+(GUIDE.id||GUIDE.o||'');if(guideKey!==null&&k!==guideKey&&GUIDE.w)softToast(`✓ Step done! Next: ${GUIDE.t}`,4200);guideKey=k;}
 const g=GUIDE,wp=guideWaypoint(g);let dist='',ang=0;
 if(wp){const dx=wp.x-P.x,dz=wp.z-P.z,fx=cam.tx-camera.position.x,fz=cam.tz-camera.position.z,fl=Math.hypot(fx,fz)||1,ux=fx/fl,uz=fz/fl;
  ang=Math.atan2(dx*(-uz)+dz*ux,dx*ux+dz*uz)*180/PI;const m=Math.round(Math.hypot(dx,dz));dist=(wp.control?near?.id!==wp.control:m>3)||wp.via?`· ${m} m`:'· here!';}
 const key=g.t+'|'+dist+'|'+!!wp;
 if(wp)$('#gwArrow').style.transform=`rotate(${ang.toFixed(0)}deg)`;
 if(key!==gwLast||el.style.display==='none'){el.style.display='';$('#gwArrow').style.visibility=wp?'visible':'hidden';$('#gwTarget').textContent=g.t;$('#gwDist').textContent=dist;
  el.setAttribute('aria-label',`Next step: ${g.t}${wp?`. ${wp.via?'Go through '+wp.via+', ':''}${dist.replace('· ','')} away`:''}.`);gwLast=key;}
}
function guideNow(){GUIDE=null;gwLast='';}
$('#gwPtr').addEventListener('click',()=>{audio();const g=GUIDE||guideStep(),wp=guideWaypoint(g);toast(g.tip+(wp&&wp.via?` Follow the arrow to ${wp.via}.`:wp?' Follow the arrow.':''),7000);});
function setMode(m){if(!MODES[m]||!CAMS.includes(m))m=CAM0;cam.mode=m;$('#camLbl').textContent=CAMN[m];$('#bCam').setAttribute('aria-pressed',m==='close');if(SAVE.cam!==m){SAVE.cam=m;persist();}}
function camNext(){setMode(CAMS[(CAMS.indexOf(cam.mode)+1)%CAMS.length]);}
function updateCamera(dt,now){const M=MODES[cam.mode];const k=1-Math.exp(-dt*9);cam.tx=lerp(cam.tx,P.x,k);cam.tz=lerp(cam.tz,P.z,k);if(cam.watchT>0)cam.watchT-=dt;cam.ty=lerp(cam.ty,cam.watchT>0?Math.max(P.y+1,cam.watchY):P.y+1,1-Math.exp(-dt*5));
 const spd=Math.hypot(P.vx,P.vz);
 if(cam.focusT>0){cam.focusT-=dt;if(cam.dragging)cam.focusT=0;else if(DETAIL_MOTION.matches){cam.yaw=cam.focusYaw;cam.focusT=0;}else cam.yaw+=angDiff(cam.yaw,cam.focusYaw)*Math.min(1,dt*4);}   // GREV P-10: reduced motion cuts instead of swinging
 else if(M.turn&&spd>1&&!cam.dragging&&now-cam.lastDrag>900){const want=P.f+PI,d=angDiff(cam.yaw,want);if(Math.abs(d)<2.6)cam.yaw+=d*Math.min(1,dt*M.turn*clamp(spd/6,0,1));}
 const tgtD=M.d*cam.zoom*(cam.mode==='adv'&&W.camIn||1)*(RIDE?1.15:1),tgtP=clamp(M.pitch+(cam.mode==='high'&&W.camPitch||0)+cam.pitchAdj,.12,1.3);cam.d=lerp(cam.d,tgtD,1-Math.exp(-dt*6));cam.pitch=lerp(cam.pitch,tgtP,1-Math.exp(-dt*6));
 const cx=cam.tx+Math.sin(cam.yaw)*Math.cos(cam.pitch)*cam.d,cy=cam.ty+Math.sin(cam.pitch)*cam.d,cz=cam.tz+Math.cos(cam.yaw)*Math.cos(cam.pitch)*cam.d;
 camera.position.set(cx,Math.max(.5,cy),cz);camera.lookAt(cam.tx,cam.ty+M.la,cam.tz);}
// fade walls/trees/roofs that block the view of the captain
const ray=new T.Raycaster(),tmpV=new T.Vector3();
function updateFade(dt){const tgt=new T.Vector3(P.x,P.y+.9,P.z);tmpV.copy(camera.position);const dir=tgt.clone().sub(tmpV),dist=dir.length();dir.normalize();ray.set(tmpV,dir);ray.far=dist-.4;
 const hit=new Set(ray.intersectObjects(W.fade,false).map(h=>h.object));
 for(const m of W.fade){const want=hit.has(m)?.22:1,o=m.material;if(m.userData.fm!==o){m.material=o.clone();m.material.transparent=true;m.userData.fm=m.material;}
  const mm=m.material;mm.opacity=lerp(mm.opacity,want,1-Math.exp(-dt*10));mm.depthWrite=mm.opacity>.95;}}

/* ---------- input ---------- */
const keys=new Set();let jumpHeld=false,usePressed=0;
function queueUse(){
 if(!busy&&!LX&&!PLX.view&&!$('#help').classList.contains('on'))usePressed=Math.min(4,usePressed+1);
}
function stopControls(){
 keys.clear();jumpHeld=false;P.jbuf=0;usePressed=useBuf=0;
 stick.id=null;stick.x=stick.y=0;$('#joyBase').style.display='none';
}
// Trap keyboard traversal only while a blocking panel or a started tour is up.
function wrapPanelTab(e,box){
 if(e.key!=='Tab')return;
 const list=[...box.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea,a[href],select,summary')].filter(n=>n.getClientRects().length);
 const i=list.indexOf(document.activeElement);
 e.preventDefault();
 if(list.length)list[i<0?(e.shiftKey?list.length-1:0):(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();
}
addEventListener('keydown',e=>{
 if(PLX.view)wrapPanelTab(e,$('#pl'));
 else if($('#help').classList.contains('on'))wrapPanelTab(e,$('#help'));
 else if($('#tour').querySelector('[data-tour=next]'))wrapPanelTab(e,$('#tour'));
},true);
const stick={id:null,x:0,y:0,ox:0,oy:0};const look=new Map();let pinch0=0,zoom0=1;
if(loadNote&&loadNote!=='parts')setTimeout(()=>toast(loadNote==='blocked'?"This browser is blocking saves, so progress won't be kept. Make a Save Code in ⚙ Settings to keep a copy.":"Your earlier world save couldn't be read, so an untouched copy was kept. Ask for help in ⚙ Settings → Having a problem?",7000),1500);
/* REPAIR3 (Dec 6): game keys never act while you type in a box (the Save Code box, a name or PIN, a number box, a slider) or hold Ctrl/Cmd/Alt.
   Escape in a box only leaves the box, so a half-typed Save Code is never thrown away. */
const typingIn=t=>!!t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||(t.tagName==='INPUT'&&!/^(button|submit|reset|checkbox|radio|color|file|image)$/i.test(t.type||'')));
addEventListener('keydown',e=>{audio();if(typingIn(e.target)){if(e.key==='Escape'&&!PLX.view){e.preventDefault();e.target.blur();}return;}if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.target&&e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
 /* WORLDv18: the players screen blocks the game */
 if(PLX.view)return;
 if($('#help').classList.contains('on')){
  if(e.key==='Escape'||e.code==='KeyH'||e.key==='?'){e.preventDefault();closeHelp();}
  return;
 }
 const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(e.repeat&&(k==='KeyE'||k==='Enter'||k==='KeyC'||k==='KeyP'||k==='KeyH'))return;
 keys.add(k);if(k==='Space'){if(!jumpHeld)P.jbuf=.13;jumpHeld=true;}
 if(k==='KeyE'||k==='Enter'){queueUse();if(TEST)window.__ek=(window.__ek||0)+1;}if(k==='KeyC')camNext();if(k==='KeyR'&&!e.repeat)rideToggle();if(k==='KeyH'||e.key==='?')toggleHelp();if(k==='KeyL'&&!e.repeat)$('#bAtlas').click();if(k==='KeyB'&&!e.repeat)$('#bPets').click();
 if(k==='Escape'){hideCard();$('#help').classList.remove('on');if(LX)lxClose();}});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Space')jumpHeld=false;});
addEventListener('blur',()=>{usePressed=useBuf=0;keys.clear();jumpHeld=false;stick.id=null;stick.x=stick.y=0;$('#joyBase').style.display='none';});
canvas.addEventListener('pointerdown',e=>{audio();canvas.focus({preventScroll:true});
 if(e.pointerType!=='mouse'&&e.clientX<innerWidth*.45&&stick.id===null){stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.y=0;stick.t0=performance.now();const b=$('#joyBase');b.style.left=e.clientX+'px';b.style.top=e.clientY+'px';b.style.display='block';$('#joyKnob').style.transform='';$('#joyHint').style.display='none';}
 else{look.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t0:performance.now()});cam.dragging=true;if(look.size===2){const [a,b]=[...look.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=cam.zoom;}}
 try{canvas.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===stick.id){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const d=Math.hypot(dx,dy),R=55;if(d>R){dx*=R/d;dy*=R/d;}stick.x=dx/R;stick.y=-dy/R;$('#joyKnob').style.transform=`translate(${dx}px,${dy}px)`;return;}
 const l=look.get(e.pointerId);if(!l)return;const dx=e.clientX-l.x,dy=e.clientY-l.y;l.x=e.clientX;l.y=e.clientY;
 if(look.size>=2){const [a,b]=[...look.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch0>0)cam.zoom=clamp(zoom0*pinch0/Math.max(20,d),.55,1.7);}
 else if(e.pointerType!=='mouse'||e.buttons){cam.yaw-=dx*.006;cam.pitchAdj=clamp(cam.pitchAdj+dy*.004,-.5,.5);cam.lastDrag=performance.now();}});
function endPtr(e){if(e.type==='pointerup'){const l=look.get(e.pointerId),now=performance.now();   // a short press that barely moved is a tap: it squishes a pet under it
  if(l?(Math.hypot(e.clientX-l.x0,e.clientY-l.y0)<10&&now-l.t0<350):(e.pointerId===stick.id&&Math.hypot(stick.x,stick.y)<.12&&now-stick.t0<350))tapWorld(e.clientX,e.clientY);}
 if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0;$('#joyBase').style.display='none';}if(look.delete(e.pointerId)){pinch0=0;if(!look.size){cam.dragging=false;cam.lastDrag=performance.now();}else{const [a]=[...look.values()];}}}
canvas.addEventListener('pointerup',endPtr);canvas.addEventListener('pointercancel',endPtr);canvas.addEventListener('lostpointercapture',endPtr);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*(e.deltaY>0?1.1:1/1.1),.55,1.7);},{passive:false});
// GREV P-16: pinch-zoom stays blocked over the 3D world and its controls, but lesson, help and player panels can be zoomed
document.addEventListener('gesturestart',e=>{const t=e.target;if(!(t&&t.closest&&t.closest('#lx,#help,#pl,#card')))e.preventDefault();});
/* GREV P-09: iPhone Safari unlocks sound on a finished tap (touchend or click), not always on pointerdown, so those also
   start the sound once (audio() resumes a suspended context every time it is called) */
for(const ev of ['touchend','click','keydown'])document.addEventListener(ev,()=>audio(),{once:true,capture:true,passive:true});
function holdBtn(el,down,up){el.addEventListener('pointerdown',e=>{audio();e.preventDefault();el.classList.add('down');down();try{el.setPointerCapture(e.pointerId);}catch(_){}});
 const u=e=>{el.classList.remove('down');up&&up();};el.addEventListener('pointerup',u);el.addEventListener('pointercancel',u);el.addEventListener('lostpointercapture',u);el.addEventListener('contextmenu',e=>e.preventDefault());}
holdBtn($('#bJump'),()=>{P.jbuf=.13;jumpHeld=true;},()=>{jumpHeld=false;});
holdBtn($('#bUse'),()=>{queueUse();});
$('#bCam').addEventListener('click',()=>{audio();camNext();});
$('#bRide').addEventListener('click',()=>{audio();rideToggle();});
// BEST: one tap turns the original music on or off (Settings still chooses the piece)
function musUI(){$('#bMus').setAttribute('aria-pressed',SAVE.music?'true':'false');$('#bMus').style.filter=SAVE.music?'':'grayscale(1) brightness(.75)';}
$('#bMus').addEventListener('click',()=>{audio();const ks=Object.keys(LEG.music||{});const cur=SAVE.music;if(cur)MUS.last=cur;musicSet(cur?'':(MUS.last||ks[0]||''));if(SAVE.music&&!SAVE.sound)toast('Sound is off (🔇). Turn it on to hear the music.',3500);else if(SAVE.music)toast('🎵 '+LEG.music[SAVE.music].name,2500);});
// after a click on Ride, Camera or Sound the keyboard goes back to the game, so Space jumps instead of pressing that button again
for(const id of ['#bRide','#bCam','#bSnd','#bMus'])$(id).addEventListener('click',()=>{if(!LX)canvas.focus({preventScroll:true});});
// BEST1: on a phone the camera, sound, settings and help buttons live in one ☰ menu, so the top of the screen stays clear
function hudMenu(open){$('#hudR').classList.toggle('open',open);$('#bMenu').setAttribute('aria-expanded',open?'true':'false');}
$('#bMenu').addEventListener('click',()=>{audio();hudMenu(!$('#hudR').classList.contains('open'));});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#hudR'))hudMenu(false);},true);
$('#hudMore').addEventListener('click',e=>{if(e.target.closest('#bSet,#bHelp'))hudMenu(false);});
setMode(SAVE.cam); // the view chosen last time
musUI();
$('#bSnd').addEventListener('click',()=>{audio();SAVE.sound=!SAVE.sound;if(!SAVE.sound)musicStop();else if(SAVE.music)musicPlay(SAVE.music);$('#bSnd').textContent=SAVE.sound?'🔊':'🔇';$('#bSnd').setAttribute('aria-pressed',SAVE.sound);persist();});
let helpOpener=null;
function closeHelp(){
 $('#help').classList.remove('on');stopControls();
 const target=helpOpener?.getClientRects().length?helpOpener:canvas;helpOpener=null;
 target.focus({preventScroll:true});
}
function toggleHelp(){
 if($('#help').classList.contains('on'))return closeHelp();
 helpOpener=document.activeElement;stopControls();const h=$('#help');
 h.classList.add('on');h.setAttribute('aria-modal','true');
 const title=h.querySelector('h2');title.tabIndex=-1;title.focus();
}
$('#bHelp').addEventListener('click',toggleHelp);$('#bHelpClose').addEventListener('click',()=>{closeHelp();});
$('#help').addEventListener('click',e=>{if(e.target.id==='help')closeHelp();});

/* ---------- simulation ---------- */
const MAXSPD=6.2,JUMP=8.6,GRAV=24;
let near=null,useBuf=0;
let TICKS=0;
function tick(dt){TICKS++;if(busy||LX||PLX.view||$('#help').classList.contains('on'))return;
 let ix=stick.x,iy=stick.y;if(keys.has('KeyW')||keys.has('ArrowUp'))iy+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))iy-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))ix-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))ix+=1;
 if(keys.has('Comma'))cam.yaw+=dt*2.2;if(keys.has('Period'))cam.yaw-=dt*2.2;if(keys.has('Minus'))cam.zoom=clamp(cam.zoom*(1+dt*1.2),.55,1.7);if(keys.has('Equal'))cam.zoom=clamp(cam.zoom/(1+dt*1.2),.55,1.7);
 let mag=Math.min(1,Math.hypot(ix,iy));if(mag<.12)mag=0;const fx=-Math.sin(cam.yaw),fz=-Math.cos(cam.yaw),rx=Math.cos(cam.yaw),rz=-Math.sin(cam.yaw);
 let wx=fx*iy+rx*ix,wz=fz*iy+rz*ix;const wl=Math.hypot(wx,wz)||1;wx/=wl;wz/=wl;
 const ms=MAXSPD*(RIDE?RIDE_SPD:1),tvx=wx*ms*mag,tvz=wz*ms*mag,acc=mag?(P.ground?42:20):(P.ground?34:5);
 const dvx=tvx-P.vx,dvz=tvz-P.vz,dl=Math.hypot(dvx,dvz),st=acc*dt;if(dl<=st){P.vx=tvx;P.vz=tvz;}else{P.vx+=dvx/dl*st;P.vz+=dvz/dl*st;}
 if(mag>0)P.f+=angDiff(P.f,Math.atan2(wx,wz))*Math.min(1,dt*14);
 P.jbuf-=dt;if(P.ground)P.coy=.1;else P.coy-=dt;
 if(P.jbuf>0&&P.coy>0){P.jy0=P.y;P.peak=0;P.vy=JUMP;P.ground=false;P.coy=0;P.jbuf=0;P.cut=false;SFX.jump();cap.body.scale.set(.85,1.2,.85);}
 if(!jumpHeld&&P.vy>0&&!P.cut){P.vy*=.45;P.cut=true;}
 const G=gravAt(W,P.x,P.z);P.vy-=G*(P.vy<0?1.35:1)*dt;if(P.vy<-30)P.vy=-30; // same jump speed everywhere; only the pull changes
 const py=P.y;P.x+=P.vx*dt;P.z+=P.vz*dt;collide(W,P,P.r);P.y+=P.vy*dt;const g=groundAt(W,P.x,P.z,Math.max(py,P.y),P.r);
 if(!P.ground&&P.jy0!=null)P.peak=Math.max(P.peak||0,P.y-P.jy0); // highest point of the last jump
 if(P.y<=g){if(!P.ground&&P.vy<-4){P.land=.18;}P.y=g;P.vy=0;P.ground=true;}else{if(P.ground&&P.y-g<.25&&P.vy<=0){P.y=g;}else P.ground=false;}
 if(P.y<g+.001&&P.vy===0)P.ground=true;
 // doors
 for(const tg of W.triggers)if(P.x>tg.x0&&P.x<tg.x1&&P.z>tg.z0&&P.z<tg.z1&&P.y<(tg.ymax||1)){goWorld(tg.go);return;} // doors work mid-jump too (below the lintel)
 // sparkles
 for(const sp of W.sparkles)if(!sp.got){const dx=P.x-sp.x,dz=P.z-sp.z,rr=sp.kind==='crystal'?1.3:1;if(dx*dx+dz*dz<rr*rr&&Math.abs(P.y+.6-sp.y)<1.3){sp.got=true;sp.g.visible=false;if(sp.beam)sp.beam.visible=false;
  if(sp.kind==='crystal'){if(!SAVE.moon.got.includes(sp.id))SAVE.moon.got.push(sp.id);const n=SAVE.moon.got.length;SAVE.dust+=10+(n===3?30:0);SFX.crystal();petCheer();
   toast(n===3?'All three Moon crystals! +40 ✦. You are a Moon Hopper.':`Moon crystal ${n} of 3! +10 ✦`,4200);setLoc();}
  else{SAVE.dust+=1;SFX.coin();}$('#dust').textContent=SAVE.dust;persist();}}
 // nearest usable thing
 stepNeeds(dt);
 near=pickNear(); // reach from each object's edge; the one you face wins; machines always beat pets
 // at a bench, the camera turns to face it once and lifts to show the model and readout (dragging still wins)
 const nb=benchNear();if(nb){if(cardBench!==nb.id&&!LX)benchCardShow(nb);}else if(cardBench)benchCardShow(null);
 if(nb){cam.watchT=Math.max(cam.watchT,.35);cam.watchY=innerWidth<innerHeight?5.2:3.4;   /* on a tall phone the view lifts so the model shows below the card */if(nb.id!==camBench){camBench=nb.id;if(!cam.dragging){cam.focusYaw=Math.atan2(P.x-nb.x,P.z-nb.z);cam.focusT=1;}}}
 else if(camBench&&BENCH[camBench]&&Math.hypot(P.x-BENCH[camBench].x,P.z-BENCH[camBench].z)>6)camBench=null;
 // a Use press is remembered for 0.2 s, so pressing just before something comes into reach still works
 if(usePressed){useBuf=.2;usePressed--;}if(useBuf>0){if(near&&near.ok()){useBuf=0;near.act();}else useBuf-=dt;}
 if(W.forge)stepForge(W.forge,W,dt,performance.now()/1000);
 if(W.drop)stepDrop(W,dt);
 stepProps(W,dt);if(W.gp){stepPress(W,dt);drawScale(W);}stepFootprints(W);stepApollo(W,dt);
 const fNow=inField();if(fNow!==wasInField){wasInField=fNow;setLoc();}}
function animate(dt,t){
 animateWorldDetails(W,dt);
 stepRockets(dt);stepPosts(t);
 if(W.focus){const f=W.focus;if(near&&!busy&&near!==dropHeld){const r=(near.size||.35)+.42,pl=1+.07*Math.sin(t*6),gy=near.prop?near.prop.y:0;f.hl.visible=true;f.hl.position.set(near.x,gy+.045,near.z);f.hl.scale.set(r*pl,1,r*pl);
  f.ar.visible=true;f.ar.position.set(near.x,(near.top||2.2)+.12*Math.sin(t*4),near.z);f.hl.material.color.setHex(near.ok()?0x7dffd2:0x9aa3c2);}else f.hl.visible=f.ar.visible=false;}
 if(W.lab&&W.lab.shown){const sh=W.lab.shown;if(sh.userData.pair)sh.children.forEach(c=>c.rotation.y+=dt*.6);else sh.rotation.y+=dt*.6;}
 for(const f of W.fx.slice()){f.t+=dt;const k=f.t/.7;f.g.scale.setScalar(.6+k*2.4);f.g.material.opacity=.8*(1-k);if(k>=1){W.scene.remove(f.g);W.fx.splice(W.fx.indexOf(f),1);}}
 // captain
 const spd=Math.hypot(P.vx,P.vz);P.walk+=dt*spd*2.1;cap.g.position.set(P.x,P.y+(RIDE?RIDE_Y:0),P.z);cap.g.rotation.y=P.f;
 const sw=P.ground&&!RIDE?Math.sin(P.walk)*clamp(spd/4,0,1):0;
 // Count phase crossings, not just a sign change: one slow frame can
 // span two contacts. rideStep advances the mounted phase later this frame.
 if(P.ground&&spd>1.2){
  const distance=dt*spd,from=RIDE?RIDE.hop:P.walk-distance*2.1;
  const to=RIDE?from+distance*1.5:P.walk;
  const contacts=Math.floor(to/PI)-Math.floor(from/PI);
  for(let i=0;i<contacts;i++){if(RIDE)SFX.hop();else SFX.step();}
 }
 cap.feet[0].position.z=.04+sw*.22;cap.feet[1].position.z=.04-sw*.22;cap.feet[0].position.y=.12+Math.max(0,sw)*.1;cap.feet[1].position.y=.12+Math.max(0,-sw)*.1;
 cap.arms[0].position.z=.05-sw*.18;cap.arms[1].position.z=.05+sw*.18;cap.body.position.y=P.ground&&!RIDE?Math.abs(Math.sin(P.walk))*.06*clamp(spd/4,0,1):0;
 if(P.land>0){P.land-=dt;cap.body.scale.set(1.15,.82,1.15);}else{cap.body.scale.x=lerp(cap.body.scale.x,1,dt*12);cap.body.scale.y=lerp(cap.body.scale.y,1,dt*12);cap.body.scale.z=lerp(cap.body.scale.z,1,dt*12);}
 if(!P.ground){cap.body.rotation.x=lerp(cap.body.rotation.x,P.vy>0?-.12:.1,dt*8);}else cap.body.rotation.x=lerp(cap.body.rotation.x,spd>.5?.08:0,dt*8);
 cap.thr.forEach(f=>{f.material.opacity=lerp(f.material.opacity,P.ground?0:.9,dt*10);});
 const gnd=groundAt(W,P.x,P.z,P.y,.1);cap.shadow.position.set(P.x,gnd+.03,P.z);const hs=clamp(1-(P.y-gnd)*.18,.45,1);cap.shadow.scale.setScalar(hs);cap.shadow.material.opacity=RIDE?0:.3*hs;
 // pets follow behind and to the side, hopping; they catch up if far away
 pets.forEach((p,i)=>{if(p===RIDE){rideStep(p,dt);return;}const bx=P.x-Math.sin(P.f)*p.dist+Math.cos(P.f)*p.side*.9,bz=P.z-Math.cos(P.f)*p.dist-Math.sin(P.f)*p.side*.9;const dx=bx-p.x,dz=bz-p.z,d=Math.hypot(dx,dz);
  const dc=Math.hypot(P.x-p.x,P.z-p.z);if(d>1.1&&(p.follow||dc>2.6))p.follow=true;else if(d<.3)p.follow=false; // pets settle near you and stay put until you've moved away; turning to walk up to one doesn't send it running behind you, so you can pet it
  if(d>14){p.x=bx;p.z=bz;}else if(p.follow&&d>.15){const sp=Math.min(d*3.2,10)*dt;p.x+=dx/d*sp;p.z+=dz/d*sp;p.f+=angDiff(p.f,Math.atan2(dx,dz))*Math.min(1,dt*10);p.hop+=dt*Math.min(d*3.2,10)*1.6;}
  else p.f+=angDiff(p.f,Math.atan2(P.x-p.x,P.z-p.z))*Math.min(1,dt*4);
  const q={x:p.x,z:p.z,y:p.y};collide(W,q,.35);p.x=q.x;p.z=q.z;const pg=groundAt(W,p.x,p.z,99,.2)>P.y+.5?groundAt(W,p.x,p.z,P.y+.1,.2):groundAt(W,p.x,p.z,99,.2);
  const moving=p.follow&&d>.3;p.cheer=Math.max(0,p.cheer-dt);const low=(W.grav||GRAV)<GRAV;const hop=(moving?Math.abs(Math.sin(p.hop*(low?.6:1)))*(low?.9:.35):0)+(p.cheer>0?Math.abs(Math.sin(p.cheer*(low?5:9)))*(low?1.4:.6):0);
  p.y=lerp(p.y,pg,1-Math.exp(-dt*12));const fy=p.o.name==='Starling'?p.y+1.25+Math.sin(t*2.5+i)*.15:p.y+hop;
  p.o.g.position.set(p.x,fy,p.z);p.o.g.rotation.y=p.f;const sq=moving&&p.o.name!=='Starling'?1+Math.sin(p.hop*2)*.06:1;petScale(p,sq,dt);
  p.o.shadow.position.set(p.x,pg+.025,p.z);const ps=clamp(1-(fy-pg)*.25,.35,1);p.o.shadow.scale.setScalar(ps);
  heartsStep(p,dt,fy);});
 if(W.homePets)homeStep(dt,t);if(W.crit)critStep(dt,t);cometStep(dt);
 if(starling){starling.core.rotation.z+=dt;starling.gl.material.opacity=.7+.2*Math.sin(t*3);}
 for(const sp of W.sparkles)if(!sp.got){sp.st.rotation.y+=dt*2.5;sp.g.position.y=sp.y+Math.sin(t*2.6+sp.id)*.15;}
 for(const a of W.anim)a(t);
 // prompt
 const pr=$('#prompt');if(near&&!busy){const lb=near.label();if(lb!==promptLast){promptLast=lb;pr.innerHTML=`<kbd>E</kbd>${esc(lb)}`;}pr.style.display='block';pr.style.borderColor=near.ok()?'var(--mint)':'#9aa3c2';$('#bUse').classList.toggle('ready',near.ok());}
 else{promptLast='';pr.style.display='none';$('#bUse').classList.remove('ready');}}

let promptLast=''; // the prompt is read aloud, so it is written only when its words change
/* ---------- performance: measured, and the render size adapts if frames are slow ---------- */
const PF={n:0,sum:0,avg:16.7,slow:0,fps:60,hist:[],good:0},QMIN=.5;
function perfTrack(ms){PF.hist.push(ms);if(PF.hist.length>120)PF.hist.shift();PF.avg=PF.hist.reduce((a,b)=>a+b,0)/PF.hist.length;PF.fps=1000/PF.avg;
 // BEST1: the render size adapts by TIME, not by frame count: every 1.5 s of play it looks at the average frame. Slow
 // (over 34 ms) drops it, very slow (over 80 ms) drops it hard; it rises again only after 6 s of comfortably fast frames.
 if(!TEST)qualityStep(ms);}
function qualityStep(ms){PF.sum+=ms;PF.n++;if(PF.sum<1500)return;const a=PF.sum/PF.n;PF.sum=0;PF.n=0;
 if(a>34&&quality>QMIN){quality=Math.max(QMIN,quality*(a>80?.6:.8));PF.good=0;applySize();}
 else if(a<19&&quality<1){if(++PF.good>=4){quality=Math.min(1,quality*1.12);PF.good=0;applySize();}}else PF.good=0;}

/* ---------- main loop ---------- */
let last=performance.now(),accum=0,frames=0,idleDraw=0,DRAWS=0;const STEP=1/60;
/* WORLDv19: later parts add per-frame checks here once they have loaded (game/10-tours.js) */
const FRAME_HOOKS=[];
function frame(now){requestAnimationFrame(frame);if(arenaOn()||ctxLost){last=now;accum=0;return;}let dt=(now-last)/1000;last=now;if(dt>.25)dt=.25;if(dt<=0)return;const idle=!!LX;if(!idle)perfTrack(dt*1000);frames++;for(const h of FRAME_HOOKS)h();
 accum+=dt;let n=0;while(accum>=STEP&&n<8){tick(STEP);accum-=STEP;n++;}if(n===8)accum=0;
 if(idle){if(now-idleDraw<250)return;idleDraw=now;}   // BEST1: behind a panel the world is only refreshed 4 times a second
 const t=now/1000;animate(dt,t);updateCamera(dt,now);gwPtrTick();chatStep(dt);updateFade(dt);fadeLabels();renderer.render(W.scene,camera);DRAWS++;
 if(PERF&&frames%20===0){const i=renderer.info.render;$('#perf').style.display='block';$('#perf').textContent=`${PF.fps.toFixed(0)} fps · ${PF.avg.toFixed(1)} ms · ${i.calls} draws · ${(i.triangles/1000).toFixed(1)}k tris · x${renderer.getPixelRatio().toFixed(2)}`;}}
applySize();setLoc();$('#dust').textContent=SAVE.dust;$('#bSnd').textContent=SAVE.sound?'🔊':'🔇';$('#bSnd').setAttribute('aria-pressed',String(SAVE.sound));updateShelf(WORLDS.nursery.forge);
requestAnimationFrame(frame);
if(!TEST)setTimeout(()=>toast(TOUCH?'Drag on the left to walk, on the right to look. Explore the numbered entrances around the main map!':'WASD to walk, drag to look, C for the close camera. Explore the numbered orbit entrances!',5200),500);
canvas.focus({preventScroll:true});

/* ---------- test hook (only with #wtest in the address) ---------- */
/* ---------- BEST4: wild critters on the main map (the original galaxy's critters) ----------
   Six of the original game's wandering critters roam the neighbourhood. Bump into one and it hops away with a "Boing!" and
   drops stardust (original: two orbs worth 2 each, so +4 here, then 8 s before that critter pays again). When one is near,
   it starts a chat with your pet (original lines). Tap one to squish it and hear a fact. Moon Mochi is your companion, so
   it is left out. */
const CRIT_IDS=['asteroid','photon','reddwarf','nebula','radio','mercury','browndwarf'];
function critSpot(W){for(let i=0;i<40;i++){const a=Math.random()*TAU,r=12+Math.random()*44,q={x:Math.sin(a)*r,z:Math.cos(a)*r,y:0},x0=q.x,z0=q.z;collide(W,q,.6);if(Math.hypot(q.x-x0,q.z-z0)<.01&&Math.hypot(q.x,q.z-5)>8)return q;}return {x:20,z:20};}
function critSpawn(){const W0=WORLDS.outdoor;if(!W0||W0.crit)return W0&&W0.crit.length;W0.crit=[];
 const ids=CRIT_IDS.filter(id=>CRE[id]).sort(()=>Math.random()-.5).slice(0,6);
 for(const id of ids){const q=critSpot(W0),o=makeCreature3D(CRE[id]);o.g.scale.setScalar(.85);DYN(o.g);DYN(o.shadow);W0.scene.add(o.g,o.shadow);
  const t0=critSpot(W0);W0.crit.push({o,id,x:q.x,z:q.z,y:0,f:Math.random()*TAU,tx:t0.x,tz:t0.z,wait:Math.random()*.8,cd:0,jt:-1,hop:Math.random()*5,cheer:0,squish:0,hearts:[],stuck:0});}
 return W0.crit.length;}
function critPop(k,txt){const l=label(txt,{h:.5,border:'#ffd76a'});LABELS.splice(LABELS.indexOf(l),1);l.position.set(k.x,2.2,k.z);W.scene.add(l);let t=0;
 const f=dt=>{t+=dt;l.position.y=2.2+t*1.4;l.material.opacity=clamp(1.6-t,0,1);if(t>1.6){W.scene.remove(l);l.material.map.dispose();l.material.dispose();return true;}};CRITFX.push(f);}
const CRITFX=[];
function critStep(dt,t){const W0=W;for(let i=CRITFX.length-1;i>=0;i--)if(CRITFX[i](dt))CRITFX.splice(i,1);
 for(const k of W0.crit){k.cd=Math.max(0,k.cd-dt);k.cheer=Math.max(0,k.cheer-dt);let jy=0;if(k.jt>=0){k.jt+=dt;jy=Math.sin(PI*Math.min(1,k.jt/.5))*1.1;if(k.jt>.5)k.jt=-1;}
  const d=Math.hypot(k.x-P.x,k.z-P.z),vis=d<24;if(k.o.g.visible!==vis){k.o.g.visible=vis;k.o.shadow.visible=vis;}   /* far critters are not drawn (fewer draw calls on phones) */
  if(d<1.35&&k.cd<=0&&!busy&&!LX){k.cd=8;k.jt=0;const a=Math.atan2(k.x-P.x,k.z-P.z);k.tx=k.x+Math.sin(a)*7;k.tz=k.z+Math.cos(a)*7;k.wait=0;
   SAVE.dust+=4;$('#dust').textContent=SAVE.dust;persist();SFX.boing();buzz('good');critPop(k,'Boing! +4 ✦');}
  const dx=k.tx-k.x,dz=k.tz-k.z,dd=Math.hypot(dx,dz);let mv=false;
  if(k.wait>0)k.wait-=dt;else if(dd<.4){k.wait=2+Math.random()*4;const q=critSpot(W0);k.tx=q.x;k.tz=q.z;}
  else{const sp=(k.jt>=0||k.cd>6?3.2:1.3)*dt,x0=k.x,z0=k.z;k.x+=dx/dd*sp;k.z+=dz/dd*sp;collide(W0,k,.45);k.f+=angDiff(k.f,Math.atan2(dx,dz))*Math.min(1,dt*6);mv=true;
   if(Math.hypot(k.x-x0,k.z-z0)<sp*.3){if((k.stuck+=dt)>1.2){k.stuck=0;const q=critSpot(W0);k.tx=q.x;k.tz=q.z;}}else k.stuck=0;}
  if(mv)k.hop+=dt*7;const hy=mv?Math.abs(Math.sin(k.hop))*.18:0,y=groundAt(W0,k.x,k.z,0)+jy+hy;
  k.y=y;k.o.g.position.set(k.x,y,k.z);k.o.g.rotation.y=k.f;k.o.shadow.position.set(k.x,groundAt(W0,k.x,k.z,0)+.02,k.z);petScale(k,1+(mv?Math.sin(k.hop*2)*.05:0),dt);heartsStep(k,dt,y);}}
function critNear(r){if(!W.crit)return null;let best=null,bd=r;for(const k of W.crit){const d=Math.hypot(k.x-P.x,k.z-P.z);if(d<bd){bd=d;best=k;}}return best;}
/* ---------- BEST4: Daily Star, pet chat, backups, Home Screen tip, vibration ----------
   Daily Star (original rule): once a day, a free egg of the newest orbit you have opened. A brand-new player's first
   day counts the starting Solar Egg as that day's gift. Pet chat: the original game's lines; now and then Moon Mochi says
   hi and your pet answers with a real space fact, and tapping a pet makes it say one. Backups (original rule): with 3+ pets
   or a boss beaten and no Save Code copied in 14 days, a reminder at most every 5 days. */
function bestEgg(){let e='solar';for(const k of EGG_KEYS)if(orbitOpen(LEG.eggs[k].orbit))e=k;return e;}
const GAP0=SAVE.seenAt||0;   // when this player last opened the world (before this visit)
/* GREV r3 (Vibe C5): the day still turns at local midnight (the original rule), but a date that goes back by a day
   (flying west, a clock set back) no longer gives a second Daily Star for a day already rewarded. A saved date more
   than a day ahead (a clock that was wrong) is ignored, as before. */
function dayNum(s){const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s||'');return m?Math.round(Date.UTC(+m[1],m[2]-1,+m[3])/864e5):null;}
function dailyDue(last,d){const a=dayNum(last),b=dayNum(d);if(a===null||b===null)return last!==d;return b>a||a-b>1;}
function dailyCheck(){SAVE.seenAt=Date.now();const d=today();if(!dailyDue(SAVE.lastDaily,d))return null;SAVE.lastDaily=d;
 if(!SAVE.pets.length&&!SAVE.beaten.length){persist();return null;}   /* first day: the starting egg is the gift */
 const e=bestEgg(),full=(SAVE.free[e]||0)>=99;if(!full)addStock(SAVE.free,e,1);persist();
 softToast(full?`🌟 Daily Star! Your basket of free ${LEG.eggs[e].name}s is full (99). Hatch some to make room for tomorrow's.`   /* GREV r3 (Vibe C9) */
  :`🌟 Daily Star! A free ${LEG.eggs[e].name} is waiting beside the Orbit ${LEG.eggs[e].orbit} entrance.`,6500);return e;}
/* GREV P-07: iPhone Safari may clear a website's storage after 7 days without a visit, so the reminder starts with the
   first pet, and also comes back after any gap of 5 or more days (gap = time since the last visit, SAVE.seenAt) */
function bkNudge(){const worth=SAVE.pets.length>=1||SAVE.beaten.length>0,day=864e5,now=Date.now(),gap=!!(GAP0&&now-GAP0>=5*day&&(!SAVE.bk||now-SAVE.bk>=5*day));if(!worth)return false;
 if(!gap){if(SAVE.bk&&now-SAVE.bk<14*day)return false;if(SAVE.bkNag&&now-SAVE.bkNag<5*day)return false;}SAVE.bkNag=now;persist();
 softToast(SAVE.bk?'It has been a while! Keep your pets safe: ☰ ⚙ Settings → Make a Save Code → Copy.':'Keep your pets safe: ☰ ⚙ Settings → Make a Save Code → Copy, and paste it somewhere safe.',7000);return true;}
function isIOS(){return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function a2hsTip(){if(SAVE.a2hsTip||!isIOS()||isStandalone())return false;SAVE.a2hsTip=1;persist();
 softToast('📱 Tip: in Safari tap Share, then Add to Home Screen, to play full screen. The Home Screen app keeps its own progress: see ⚙ Settings.',8000);return true;}
/* vibration: the original game's patterns; iPhone Safari has no vibrate(), so flipping a hidden native switch gives one
   light tap (iOS 18 or newer, only during a tap) */
for(const [k,h] of [['crystal','good'],['fizzle','bad'],['hatch','reveal'],['squish','good'],['crack','crack'],['mount','good']]){const f=SFX[k];if(f)SFX[k]=(...a)=>{f(...a);buzz(h);};}
/* pet chat */
const CHAT={on:null,cd:TEST?Infinity:50,tapAt:-99},chatV=new T.Vector3();
const chatName=p=>(p&&p.o&&p.o.name)||(p&&p.id&&CRE[p.id]&&CRE[p.id].name)||'Your pet';
const pick=a=>a[Math.floor(Math.random()*a.length)];
function chatStart(){const L=LEG.chat;if(!L||!L.fact.length||!pets.length)return false;const a=critNear(8)||pets[0],b=(petFollower&&petFollower!==a)?petFollower:(pets[1]||a);
 CHAT.on={steps:[[a,pick(L.open),2.8],[b,pick(L.fact),7]],i:0,t:0,auto:1,key:''};CHAT.cd=55+Math.random()*35;return true;}
function chatTap(p){const L=LEG.chat,now=performance.now()/1000;if(!L||now-CHAT.tapAt<3)return false;CHAT.tapAt=now;CHAT.on={steps:[[p,pick(L.fact),7]],i:0,t:0,key:''};return true;}
function chatStep(dt){const el=$('#chat');
 if(!CHAT.on){if(!LX&&!busy&&!cardBench&&!arenaOn()&&!$('#toast').classList.contains('on')){CHAT.cd-=dt*(critNear(6)?4:1);if(CHAT.cd<=0)chatStart();}if(el.classList.contains('on'))el.classList.remove('on');return;}
 const C=CHAT.on;if(LX||busy||arenaOn()||cardBench){CHAT.on=null;el.classList.remove('on');return;}
 C.t+=dt;let st=C.steps[C.i];if(C.t>st[2]){C.i++;C.t=0;if(C.i>=C.steps.length){const was=C.auto;CHAT.on=null;el.classList.remove('on');if(was&&!SAVE.chatTip){SAVE.chatTip=1;   /* saved with the next real save */softToast('Tap a pet any time to hear a space fact.',4500);}return;}st=C.steps[C.i];}
 const p=st[0],g=p.o.g;if(!g.parent){CHAT.on=null;el.classList.remove('on');return;}
 g.updateWorldMatrix(true,false);chatV.setFromMatrixPosition(g.matrixWorld);chatV.y+=1.25*g.scale.y;chatV.project(camera);
 if(chatV.z>1){el.classList.remove('on');return;}
 const k=C.i+'|'+C.steps.length;if(C.key!==k){C.key=k;el.innerHTML=`<b>${esc(chatName(p))}:</b> ${esc(st[1])}`;}
 const x=clamp((chatV.x+1)/2*innerWidth,130,innerWidth-130),y=clamp((1-chatV.y)/2*innerHeight,150,innerHeight-40);el.style.left=x+'px';el.style.top=y+'px';el.classList.add('on');}
document.addEventListener('visibilitychange',()=>{if(!PARTS_MISSING&&!document.hidden&&!TEST)dailyCheck();});
if(!TEST&&!PARTS_MISSING){critSpawn();dailyCheck();setTimeout(bkNudge,9000);setTimeout(a2hsTip,25000);try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(e){}}
if(TEST)window.__w={from2dCheck,from2dPlayers,cleanSave,stepNeeds,get saveState(){return {saveOff,saveFailN,loadNote};},critSpawn,critNear,get crit(){return WORLDS.outdoor.crit;},cap,CHAT,chatStart,chatTap,dailyCheck,bestEgg,today,bkNudge,a2hsTip,buzz,isIOS,SFX,BDEF,benchNear,benchTest,get guidePin(){return GUIDE_PIN;},persist,get ride(){return RIDE;},rideToggle,squishPet,tapWorld,homeList,get rideY(){return RIDE_Y;},MAXSPD,RIDE_SPD,guideStep,guideWaypoint,get guide(){return GUIDE;},guideNow,qualityStep,deviceReport,camNext,get quality(){return quality;},get draws(){return DRAWS;},get labels(){return LABELS.length;},get ctxLost(){return ctxLost;},renderer,get camera(){return camera;},get hubNext(){return HUBNEXT.o;},ARCH,LUMC,nextOrbit,zoneRefresh,get ART(){return ART;},artLoad,speakParts,P,cam,pets,SAVE,WORLDS,ZONE_NAMES,get zonesBuilt(){return zonesBuilt;},ensureWorld,buildAllZones(){for(const z of ZONE_NAMES)ensureWorld(z);return Object.keys(WORLDS).length;},get world(){return W.name;},get near(){return near&&near.id;},get forge(){return WORLDS.nursery.forge;},
 teleport(x,z,f){P.x=x;P.z=z;P.vx=P.vz=0;P.y=groundAt(W,x,z,99);if(f!=null)P.f=f;cam.yaw=P.f+PI;cam.tx=x;cam.tz=z;pets.forEach((p,i)=>{p.x=x+(i?-1:1);p.z=z+1;p.follow=false;});near=pickNear();},
 setMode,perf(){const i=renderer.info.render;return {fps:+PF.fps.toFixed(1),avgMs:+PF.avg.toFixed(2),calls:i.calls,triangles:i.triangles,ratio:renderer.getPixelRatio(),frames};},
 camDist(){return Math.hypot(camera.position.x-cam.tx,camera.position.y-cam.ty,camera.position.z-cam.tz);},camPos(){return camera.position.toArray();},
 lightColor(){const l=WORLDS.nursery.forge.light;return {r:l.color.r,g:l.color.g,b:l.color.b,i:l.intensity};},starling:()=>!!starling,typeOf,travel,go:goWorld,get drop(){return WORLDS.moon.drop;},get grav(){return W.grav||GRAV;},GRAV_HOME,GRAV_MOON,get busy(){return busy;},get held(){return HELD;},get ticks(){return TICKS;},get nearItem(){return near;},setGravityMode,gravAt,ROCK_SPOTS,inField,CUR,lxOpen,lxClose,LEG,startExam,arenaGo,get ARX(){return ARX;},arenaOn,fitAct,chargeMs,startMission,pickQs,qWeight,FC,fcLoad,fcFuse,makeNova,needDone,NEED_PLACE,orbitMastery,QOWNER,makeSaveCode,readSaveCode,get MUS(){return MUS;},bossOpen,orbitProgress,orbitOpen,BOSS3D,rollHatchProbe:(e,sc)=>rollHatch(e,sc).c.rar,get petFollower(){return petFollower;},BENCH,BDEF,ZONES,benchCtrl,benchTest,
 // test helper: reach the current goal through the bench's own controls (a search over dial settings), then press TEST
 benchSolve(id){const B=BENCH[id];if(!B||B.goal>=B.D.goals.length)return null;const D=B.D,G=D.goals[B.goal],press=i=>benchCtrl(B,i);
  if(D.solve&&D.solve(B,press))return benchTest(B);const idx=D.ctrls.map((c,i)=>c.v?i:-1).filter(i=>i>=0);let found=null;
  const rec=(k,cand)=>{if(found)return;if(k===idx.length){if(G.ok(cand,B))found=cand.slice();return;}const i=idx[k];for(let v=0;v<D.ctrls[i].v.length;v++){cand[i]=v;rec(k+1,cand);}};rec(0,B.st.slice());
  if(!found)return 'unsolvable';for(const i of idx){let n=0;while(B.st[i]!==found[i]&&n++<20)press(i);}return benchTest(B);},get lx(){return LX&&{id:LX.id,view:LX.view,i:LX.i,q:LX.q&&{i:LX.q.i,n:LX.q.qs.length,pick:LX.q.pick,ids:LX.q.qs.map(q=>q.id)},done:LX.done};},POSTS};
if(TEST)Object.assign(window.__w,{MODS,hasMod,dustMult,shinyOdds,homeMax,modPos,modsOpen,modBuild,beatToggle,beatOn(){return BEAT_T;},CONSTS,starsOpen,starTap,cgNow(){return LX&&LX.cg;},mission(){return LX&&LX.m;},STORY,STORYX,placeFact,storyCard,storyEnter,zoneOrbit,bossWinTest(o){startBossBattle(o);LX.boss.hp=0;finishBossBattle();},rollEvent,LUCK,COMET,cometSpawn,cometStep,lxClose,bankTest(m,fin){const o=LX;LX={m};const h=bankMission(fin);LX=o;return h;}});
