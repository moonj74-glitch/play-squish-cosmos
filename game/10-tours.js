'use strict';
/* Squish Cosmos 3D world, part 10 of 10: first-visit tours (WORLDv19).
   Optional "Show me / Not now" walkthroughs for the world map, an experiment station and the lesson screen.
   They only point at things: they never touch SAVE, progress or rewards. Which tours a player has seen is kept
   outside the save, under sqcw1.tour.<player id>, so a Save Code, reset or restore is unchanged. Replay: Help. */
const TOUR_KEY='sqcw1.tour.'+PID;
function tourRead(){try{const o=JSON.parse(localStorage.getItem(TOUR_KEY));return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(_){return {};}}
const TOUR={auto:!TEST||/tour/.test(location.hash),seen:tourRead(),k:null,i:-1,want:null};
function tourMark(k,v){if(v)TOUR.seen[k]=1;else delete TOUR.seen[k];if(GATE||PARTS_MISSING)return;try{localStorage.setItem(TOUR_KEY,JSON.stringify(TOUR.seen));}catch(_){}}
const TOURS={
 map:{title:'Welcome to the world map',offer:'New here? A quick look at how to get around (4 short tips).',steps:[
  ()=>({t:'Walk and look',x:TOUCH?'Drag on the left side of the screen to walk. Drag on the right side to turn the camera; pinch to zoom.':'W A S D or the arrow keys walk. Drag the mouse (or press , and .) to turn the camera; the mouse wheel zooms.'}),
  ()=>({t:'Your next step',x:`The gold arrow at the top always points to your next step. ${TOUCH?'Tap':'Click'} it for a hint.`,el:'#gwPtr'}),
  ()=>({t:'Use things',x:TOUCH?'When a green prompt shows, tap USE. JUMP jumps, and RIDE rides your pet.':'When a green prompt shows, press E or Enter. Space jumps, and R rides your pet.',el:TOUCH?'#bUse':null}),
  ()=>({t:'Lessons and help',x:`📘 opens all 55 lessons. ${TOUCH?'☰ holds the camera, sound, settings and Help (?), where you can replay this tour.':'H opens Help, where you can replay this tour. C changes the camera.'}`,el:'#bAtlas'})]},
 bench:{title:'An experiment station',offer:'Want a quick look at how stations work (3 short tips)?',steps:[
  ()=>({t:'The goal',x:'The card says what to try for. The line under it shows what the experiment reads right now.',el:'#benchCard .ask,#benchCard .rd'}),
  ()=>({t:'Change a setting',x:`${TOUCH?'Tap':'Click'} a setting's button to change it, and watch the reading change.${TOUCH?'':' Tab and Enter work too.'}`,el:'#benchCard [data-bc="0"]'}),
  ()=>({t:'Test it',x:"TEST checks the goal. A wrong test only gives a hint; it costs nothing. 📘 opens this station's lesson.",el:'#benchCard [data-bc="test"]'})]},
 lesson:{title:'The lesson screen',offer:'First lesson? A quick look at this screen (3 short tips).',steps:[
  ()=>({t:'Read',x:'▶ Read the lesson one slide at a time. Nothing is timed.',el:'#lxBox [data-lx="read"]'}),
  ()=>({t:'Quick check',x:'✓ The quick check has 3 questions, and 2 right clears the lesson. A wrong answer costs nothing; you can try again.',el:'#lxBox [data-lx="check"]'}),
  ()=>({t:'Try it, or close',x:`${$('#lxBox [data-lx="goexp"]')?"🧪 Do the experiment takes you to this lesson's station. ":''}✕${TOUCH?'':' or Esc'} closes the lesson, and the 📘 Atlas lists all 55.`,el:'#lxBox [data-lx="goexp"],#lxBox .x'})]}
};
function tourOk(k){if(GATE||PLX.view||arenaOn())return false;
 if(k==='lesson')return !!(LX&&LX.view==='home'&&LES[LX.id]);
 if(LX||$('#help').classList.contains('on'))return false;
 if(k==='bench')return !!cardBench;
 return W.name==='outdoor'&&!busy&&!cardBench;}
/* called each frame (gwPtrTick) and whenever the station card or a lesson panel changes */
function tourTick(){if(TOUR.k&&!tourOk(TOUR.k))tourHide();
 if(TOUR.k){if(TOUR.i>=0&&!document.querySelector('.tourhl'))tourHL();return;}
 for(const k of ['lesson','bench','map'])if(tourOk(k)&&(TOUR.want===k||TOUR.auto&&!TOUR.seen[k])){const go=TOUR.want===k;TOUR.want=null;TOUR.k=k;TOUR.i=-1;if(go)tourGo();else tourRender();return;}}
function tourHL(){for(const e of document.querySelectorAll('.tourhl'))e.classList.remove('tourhl');if(!TOUR.k||TOUR.i<0)return;
 const s=TOURS[TOUR.k].steps[TOUR.i]();if(!s.el)return;
 for(const e of document.querySelectorAll(s.el)){if(!e.getClientRects().length)continue;e.classList.add('tourhl');if(TOUR.k==='lesson')e.scrollIntoView({block:'nearest'});}
 tourPlace();}
/* the card sits low on the screen, or at the top if it would cover what it points at */
function tourPlace(){const c=$('#tour');c.classList.remove('top');const hs=[...document.querySelectorAll('.tourhl')].map(e=>e.getBoundingClientRect());
 const hit=()=>{const a=c.getBoundingClientRect();return hs.some(r=>r.left<a.right&&r.right>a.left&&r.top<a.bottom&&r.bottom>a.top);};
 if(hit()){c.classList.add('top');if(hit())c.classList.remove('top');}}
function tourRender(){const T=TOURS[TOUR.k],c=$('#tour');let h;
 if(TOUR.i<0)h=`<b id="tourT">${T.title}</b><p>${T.offer} You can replay it any time from Help.</p><div class="tb"><button data-tour="go">Show me</button><button data-tour="no" class="alt">Not now</button></div>${TOUCH?'':'<small>T: show me · Esc: not now</small>'}`;
 else{const s=T.steps[TOUR.i](),last=TOUR.i===T.steps.length-1;h=`<b id="tourT">${s.t}</b> <small>${TOUR.i+1} of ${T.steps.length}</small><p>${s.x}</p><div class="tb"><button data-tour="next">${last?'Done ✓':'Next ▶'}</button>${last?'':'<button data-tour="no" class="alt">Skip</button>'}</div>`;}
 c.innerHTML=h;c.classList.add('on');tourHL();if(TOUR.i>=0)c.querySelector('[data-tour="next"]').focus({preventScroll:true});else tourPlace();}
function tourGo(){stopControls();tourMark(TOUR.k,true);TOUR.i=0;tourRender();}
function tourHide(){const c=$('#tour'),had=c.contains(document.activeElement);TOUR.k=null;TOUR.i=-1;tourHL();c.classList.remove('on','top');c.innerHTML='';
 if(had){const f=LX?$('#lxBox .act'):canvas;if(f)f.focus({preventScroll:true});}}
function tourEnd(){if(TOUR.k)tourMark(TOUR.k,true);tourHide();}
function tourNext(){if(++TOUR.i>=TOURS[TOUR.k].steps.length)tourEnd();else tourRender();}
/* keys while a tour shows (from the game's keydown handler): Esc closes it, T starts an offered one */
function tourKey(e){if(!TOUR.k)return false;if(e.key==='Escape'){tourEnd();return true;}if(TOUR.i<0&&e.code==='KeyT'&&!e.repeat){tourGo();return true;}return false;}
$('#tour').addEventListener('click',e=>{const b=e.target.closest('[data-tour]');if(!b||!TOUR.k)return;audio();const a=b.dataset.tour;if(a==='go')tourGo();else if(a==='next')tourNext();else tourEnd();});
const TOUR_LATER={map:"The map tour will start when you're back on the main map.",bench:'The station tour will start at the next experiment station.',lesson:'The lesson tour will start the next time you open a lesson.'};
$('#help').addEventListener('click',e=>{const b=e.target.closest('[data-replay]');if(!b)return;const k=b.dataset.replay;closeHelp();tourHide();TOUR.want=k;tourTick();if(TOUR.want===k)toast(TOUR_LATER[k],4200);});
if(TEST)Object.assign(window.__w,{TOUR,TOURS,tourTick,tourHide,tourOk,TOUR_KEY});
FRAME_HOOKS.push(tourTick); /* offers, hides and re-highlights the tours every frame */
addEventListener('keydown',e=>{if(!PLX.view&&tourKey(e)){e.preventDefault();e.stopImmediatePropagation();}},true); /* capture: runs before the game's own keys, so Esc closes the tour, not the lesson */
