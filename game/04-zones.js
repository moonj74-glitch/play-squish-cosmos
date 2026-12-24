'use strict';
/* Squish Cosmos 3D world, part 4 of 10: the Solar Walk, the orbit zones and Cosmic Gateway, each orbit's own place.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- Solar Walk: six distinct physical models for Orbit 1 ----------
   Each is a little experiment: use the knob to change the model, observe the
   change in 3D, and optionally visit the matching original lesson post.
   These observations are new world directions; no curriculum text is rewritten.
   The seventh Orbit 1 activity (gravity) remains at the Moon Drop Tower. */
/* GREV P-11: a Solar Walk model's latest observation stays on screen (and is read out by screen readers) until the player
   closes it or walks away, instead of vanishing in a few seconds. */
const OBS={lab:null};
function obsShow(title,text,lab){const el=$('#obs');if(!el){toast(text,5800);return;}OBS.lab=lab;
 el.classList.remove('on');void el.offsetWidth;el.classList.add('on');el.querySelector('.t').textContent=title;
 setTimeout(()=>{if(OBS.lab===lab)el.querySelector('.m').textContent=text;toastPlace();},60);toastPlace();}
function obsHide(){OBS.lab=null;const el=$('#obs');if(el&&el.classList.contains('on')){el.classList.remove('on');toastPlace();}}
{const b=document.querySelector('#obs .x');if(b)b.addEventListener('click',()=>{obsHide();canvas.focus({preventScroll:true});});}
function buildSolarWalk(){
 const W=newWorld('solar'),s=W.scene;sky(W,0x120b39,0x24165c,45,130);
 s.add(new T.HemisphereLight(0xcfc5ff,0x38306d,1.7));
 const sunlight=new T.DirectionalLight(0xffe1aa,1.5);sunlight.position.set(-15,22,7);s.add(sunlight);
 const floor=mesh(new T.PlaneGeometry(62,62),mat(0x35285e),0,0,0,s);floor.rotation.x=-PI/2;
 const path=mesh(new T.RingGeometry(8,11,64),mat(0x7260ae,{side:T.DoubleSide}),0,.015,4,s);path.rotation.x=-PI/2;
 for(const z of [12,-4]){const p=mesh(new T.PlaneGeometry(29,2.5),mat(0x7260ae),0,.018,z,s);p.rotation.x=-PI/2;}
 for(const z of [19,12,-4]){const line=mesh(new T.PlaneGeometry(2.5,Math.abs(z-4)+.1),mat(0x7260ae),0,.019,(z+4)/2,s);line.rotation.x=-PI/2;}
 W.bound={x:0,z:3,r:29};W.spawn={x:0,z:19.5,f:PI};W.entries={outdoor:W.spawn};
 const center=mesh(new T.SphereGeometry(2.2,28,18),TM({color:0xffb54d,emissive:0xffa02e,emissiveIntensity:.6}),0,7,4,s);
 const halo=glow(0xffba54,8,.58);halo.position.set(0,7,4);s.add(halo);
 // The central light sculpture has a visible foot. Its collider prevents walking
 // through a pedestal; the floating Sun itself stays high above the walkway.
 mesh(new T.CylinderGeometry(1.7,1.9,.45,32),mat(0x594c92),0,.225,4,s);
 W.circles.push({x:0,z:4,r:1.8,top:9});
 W.anim.push(t=>{center.rotation.y=t*.13;halo.material.opacity=.50+.07*Math.sin(t*1.8);});
 const exit=mesh(new T.CylinderGeometry(1.4,1.4,.2,24),mat(0x6a59b8),0,.1,24,s);
 const exitLabel=label('↩ Neighbourhood',{h:.5,border:'#45d6a6'});exitLabel.position.set(0,2.2,24);s.add(exitLabel);
 W.items.push({id:'solar-home',x:0,z:24,size:1.2,reach:1.5,cue:true,top:2.4,label:()=>'Return to the neighbourhood',
  ok:()=>true,act:()=>goWorld('outdoor')});
 const labs=[
  {id:'sun',kind:'solar-sun',x:-12,z:12,title:'The Sun Runs the Show',color:0xffc05a,
   readout:['1× DISTANCE · 100%','2× DISTANCE · 25%','3× DISTANCE · 11%'],
   obs:['The probe is 1 unit away: its light meter reads 100%.','Move it twice as far: the same light spreads across four times the area. The meter reads 25%.','Move it three times as far: only about 11% of the first reading reaches the same area.'],
   why:'Light spreads out as it travels. In this simple model, light received per unit area goes as 1 / distance squared. The Sun supplies the energy that drives weather and photosynthesis on Earth.'},
  {id:'rocky',kind:'solar-rocky',x:0,z:12,title:'The Rocky Planets',color:0x5aaeff,
   readout:['MERCURY · ALMOST NO AIR','VENUS · DENSE AIR','EARTH · OCEANS','MARS · THIN AIR'],
   obs:['Mercury: a small rocky world with almost no atmosphere.','Venus: thick atmosphere, powerful greenhouse heating; hotter at the surface than Mercury.','Earth: liquid surface water, an atmosphere and life.','Mars: cold, thin atmosphere and evidence of ancient water.'],
   why:'The inner four planets are made mainly of rock and metal, but their atmospheres and surface conditions differ. Planet size and distance alone do not tell the whole story.'},
  {id:'giants',kind:'solar-giants',x:12,z:12,title:'The Giant Planets',color:0xff9cc5,
   readout:['JUPITER · GAS GIANT','SATURN · BRIGHT RINGS','URANUS · TILTED','NEPTUNE · ICE GIANT'],
   obs:['Jupiter: gas giant, powerful storms and a faint ring system.','Saturn: gas giant with a broad, bright system of icy rings.','Uranus: ice giant, a strongly tilted spin axis and dark rings.','Neptune: ice giant, distant and windy, with faint rings.'],
   why:'Jupiter and Saturn are gas giants; Uranus and Neptune are ice giants. All four have rings, although Saturn’s are by far the most conspicuous. The displayed planets are not to scale.'},
  {id:'spin',kind:'solar-spin',x:-12,z:-4,title:'Days, Years and Seasons',color:0x45d6a6,
   readout:['DAY / NIGHT','NORTHERN SUMMER','NORTHERN WINTER'],
   obs:['The spinning Earth has day and night because different sides face the Sun.','Northern summer: the tilted northern axis points more toward sunlight.','Northern winter: that same axis points away; daylight is shorter and sunlight less direct.'],
   why:'Earth’s rotation produces days. Its orbit and a roughly 23.4° axial tilt produce seasons. The changing Earth–Sun distance is not the cause of our seasons.'},
  {id:'moon',kind:'solar-moon',x:0,z:-4,title:'The Moon and Eclipses',color:0xcfc3ff,
   readout:['NEW MOON · USUALLY NO ECLIPSE','FULL MOON · USUALLY NO ECLIPSE','NODE · ECLIPSE POSSIBLE'],
   obs:['New Moon: the Moon is toward the Sun, but its tilted orbit usually misses a perfect alignment.','Full Moon: the Moon is opposite the Sun, but it usually passes above or below Earth’s shadow.','At a node, close alignment makes an eclipse possible; it does not happen every month.'],
   why:'Moon phases come from how much of the sunlit half we can see. An eclipse also needs the Sun, Earth and Moon to align near a node of the Moon’s tilted orbit.'},
  {id:'small',kind:'solar-small',x:12,z:-4,title:'Small Worlds',color:0xb58cff,
   readout:['ASTEROID','DWARF PLANET','COMET · TAIL AWAY FROM SUN'],
   obs:['Asteroid: an irregular rocky leftover of Solar System formation.','Dwarf planet: a world rounded by its own gravity that has not cleared its orbital neighbourhood.','Comet: icy material warms near the Sun, developing gas and dust tails that generally point away from the Sun.'],
   why:'Asteroids, comets and dwarf planets tell different parts of Solar System history. A comet tail is driven mainly by sunlight and the solar wind, not simply left behind by the comet’s motion.'}
 ];
 W.solarLabs={};
 for(const a of labs){
  const base=new T.Group();base.position.set(a.x,0,a.z);s.add(base);
  mesh(new T.CylinderGeometry(2.15,2.3,.28,28),mat(0x594c92),0,.14,0,base);
  // Match the physical table footprint. The knob (z + 2.8), optional Why sign
  // (x - 2.8), and lesson post all remain reachable outside this radius.
  W.circles.push({x:a.x,z:a.z,r:2.3,top:9});
  const lit=mesh(new T.TorusGeometry(2.05,.07,8,32),new T.MeshBasicMaterial({color:a.color}),0,.32,0,base);lit.rotation.x=PI/2;
  const heading=label(a.title,{border:'#'+a.color.toString(16).padStart(6,'0'),h:.43});heading.position.set(0,4.7,-.2);base.add(heading);
  const model=new T.Group();model.position.y=2.15;base.add(model);
  const main=mesh(new T.SphereGeometry(.91,22,16),TM({color:a.color,emissive:a.color,emissiveIntensity:.08}),0,0,0,model);
  const ring=mesh(new T.RingGeometry(1.15,1.47,36),new T.MeshBasicMaterial({color:0xffe6a8,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}),0,0,0,model);ring.rotation.x=.6;
  const orb=mesh(new T.SphereGeometry(.25,14,10),TM({color:0x7bc6ff}),2,0,0,model);
  if(a.id==='spin'){
   mesh(new T.CylinderGeometry(.045,.045,2.5,8),mat(0xffe6a8),0,0,0,main);
   mesh(new T.SphereGeometry(.14,10,8),mat(0xffffff),0,.96,0,main);
   const sunlet=mesh(new T.SphereGeometry(.32,14,10),TM({color:0xffd76a,emissive:0xffb240,emissiveIntensity:.7}),-2.2,0,0,model);
  }
  const shell=mesh(new T.SphereGeometry(1.05,18,12),new T.MeshBasicMaterial({color:0xbadfff,transparent:true,opacity:0,depthWrite:false}),0,0,0,model);
  const tail=mesh(new T.ConeGeometry(.38,2,12),new T.MeshBasicMaterial({color:0x9ad7ff,transparent:true,opacity:0,depthWrite:false}),1.35,0,0,model);tail.rotation.z=-PI/2;
  const tip=mesh(new T.CylinderGeometry(.13,.22,1.5,12),mat(0x2a1f66),0,.75,2.8,base);
  const knob=mesh(new T.SphereGeometry(.28,12,10),TM({color:0xffd76a,emissive:0xffaa55,emissiveIntensity:.35}),0,1.55,2.8,base);
  const read=document.createElement('canvas');read.width=640;read.height=120;
  const readCtx=read.getContext('2d'),readTex=new T.CanvasTexture(read);readTex.colorSpace=T.SRGBColorSpace;
  mesh(new T.PlaneGeometry(3.8,.72),new T.MeshBasicMaterial({map:readTex,transparent:true,side:T.DoubleSide,depthWrite:false}),0,3.65,1.4,base);
  const drawReadout=str=>{readCtx.fillStyle='#251850';readCtx.fillRect(0,0,640,120);readCtx.strokeStyle='#ffd76a';readCtx.lineWidth=7;readCtx.strokeRect(6,6,628,108);
   readCtx.fillStyle='#ffffff';readCtx.textAlign='center';readCtx.textBaseline='middle';readCtx.font='bold 35px system-ui';readCtx.fillText(str,320,62,600);readTex.needsUpdate=true;};
  drawReadout('TURN THE GOLD KNOB');
  const roundGeo=main.geometry,rockGeo=a.id==='small'?new T.DodecahedronGeometry(.93,0):null;
  const lab={...a,mode:-1,main,ring,orb,shell,tail,knob,model,seen:[],roundGeo,rockGeo};W.solarLabs[a.id]=lab;
  // Only the physical apparatus cycles settings; the book post remains optional.
  const adjust=()=>{
   lab.mode=(lab.mode+1)%lab.obs.length;const k=lab.mode;
   if(a.id==='sun'){main.material.color.setHex(0xffc05a);main.scale.setScalar(1);orb.visible=true;orb.position.x=1.5*(k+1);orb.scale.setScalar(k===0?1:k===1?.7:.5);ring.material.opacity=0;shell.material.opacity=0;tail.material.opacity=0;}
   if(a.id==='rocky'){const colors=[0x8f8c85,0xefbb7a,0x397bc5,0xc26c4b];main.material.color.setHex(colors[k]);main.scale.setScalar([.6,.95,1,.75][k]);shell.material.opacity=[0,.24,.16,.07][k];orb.visible=false;ring.material.opacity=0;tail.material.opacity=0;}
   if(a.id==='giants'){main.material.color.setHex([0xd7ab7d,0xf4d5a2,0x9cdee3,0x437acf][k]);main.scale.setScalar([1.2,1.1,.88,.85][k]);ring.material.opacity=[.14,.85,.28,.12][k];orb.visible=false;shell.material.opacity=0;tail.material.opacity=0;}
   if(a.id==='spin'){main.material.color.setHex(0x397bc5);main.scale.setScalar(.85);main.rotation.set(.41,0,k===1?.41:k===2?-.41:0);orb.visible=true;orb.position.set(-2,0,0);orb.material.color.setHex(0xffd76a);ring.material.opacity=0;shell.material.opacity=.12;tail.material.opacity=0;}
   if(a.id==='moon'){main.material.color.setHex(0x397bc5);main.scale.setScalar(.9);orb.visible=true;orb.position.set(k===1?1.75:-1.75,k===2?0:.36,0);orb.material.color.setHex(0xcfc3ff);orb.scale.setScalar(.8);ring.material.opacity=.22;ring.rotation.x=.09;shell.material.opacity=.08;tail.material.opacity=0;}
   if(a.id==='small'){main.material.color.setHex([0x8b8282,0xbf9688,0x8fa9c9][k]);main.geometry=k===0?rockGeo:roundGeo;main.scale.setScalar([.65,.9,.55][k]);orb.visible=false;ring.material.opacity=0;shell.material.opacity=0;tail.material.opacity=k===2?.72:0;}
   drawReadout(a.readout[k]);knob.rotation.y+=PI/3;SFX.lever();if(!lab.seen.includes(k))lab.seen.push(k);
   learnAct(a.kind);obsShow(a.title,a.obs[k],lab);
  };
  W.anim.push(()=>{if(OBS.lab===lab&&(Math.hypot(P.x-a.x,P.z-(a.z+2.8))>7||$('#benchCard').classList.contains('on')))obsHide();});
  W.items.push({id:'solar-'+a.id,x:a.x,z:a.z+2.8,size:.3,reach:1.3,cue:true,top:2.1,
   label:()=>a.title+': turn the model knob (setting '+((lab.mode+1)%lab.obs.length+1)+' of '+lab.obs.length+')',
   ok:()=>true,act:adjust});
  W.items.push({id:'solar-why-'+a.id,x:a.x-2.8,z:a.z,size:.2,reach:1.3,cue:true,top:2.5,
   label:()=>'Optional: why does the '+a.title+' model behave this way?',
   ok:()=>true,act:()=>cardOpen('<button class="x" aria-label="Close" data-c="close">✕</button><h2>'+a.title+'</h2><p>'+a.why+'</p><p class="model">These are simplified, not-to-scale teaching models. Try another knob setting to compare observations.</p><div class="row"><button class="act" data-c="close">Back to exploring</button></div>')});
  W.anim.push(t=>{model.rotation.y=t*.10;knob.position.y=1.55+Math.sin(t*2+a.x)*.04;});
 }
 return W;
}

const CUR=window.SQC_CURRICULUM||{lessons:[],bank:[],stations:[],zones:{}};
const LES=Object.fromEntries(CUR.lessons.map(l=>[l.id,l])),QBANK=Object.fromEntries(CUR.bank.map(q=>[q.id,q])),STN=Object.fromEntries(CUR.stations.map(s=>[s.lesson,s]));
const ORB_COL={1:'#ffb84d',2:'#ff7fbf',3:'#5aaeff',4:'#45d6a6',5:'#b58cff',6:'#ff8a5c',7:'#ffd76a',8:'#7de0ff'};
/* ---------- WORLDv6: orbit zones, the Cosmic Gateway, and hands-on experiment benches ----------
   One bench per lesson. Its apparatus is built from benches.js (SQC_BENCHES): physical dials you turn with USE,
   a 3D model that changes, a readout, and goals you TEST. A wrong test gives a hint and you try again; nothing is lost.
   Benches teach by doing; the original lesson text stays on the 📘 post next to each bench. */
/* the original game's collection data (legacy.js, generated by tools/build-world-legacy.js) */
const LEG=window.SQC_LEGACY||{creatures:[],eggs:{},tiers:[],rar:{},odds:[],shinyOdds:500};
const CRE=Object.fromEntries(LEG.creatures.map(c=>[c.id,c]));
const EGG_KEYS=Object.keys(LEG.eggs),EGG_ORBIT=Object.fromEntries(EGG_KEYS.map(k=>[k,LEG.eggs[k].orbit]));
const ZONES={
 stars:{o:2,name:'Stellar Garden',bg:0x1c0b30,fog:0x3a1452,floor:0x3a2160,path:0x7a4fb0,accent:0xff7fbf},
 light:{o:3,name:'Light Observatory',bg:0x071a33,fog:0x113a66,floor:0x1d3557,path:0x3f6fa8,accent:0x5aaeff},
 orbital:{o:4,name:'Orbital Lab',bg:0x061f22,fog:0x0d3f3c,floor:0x173f44,path:0x2f8079,accent:0x45d6a6},
 galaxy:{o:5,name:'Galaxy Hub',bg:0x120a33,fog:0x2a1866,floor:0x2c2266,path:0x5e48b8,accent:0xb58cff},
 horizon:{o:6,name:'Cosmic Horizon',bg:0x220c0a,fog:0x4a1f14,floor:0x45261f,path:0x8a4a33,accent:0xff8a5c},
 mathlab:{o:7,name:'Math and Engineering Lab',bg:0x1f1a06,fog:0x3d340e,floor:0x3c3518,path:0x86752c,accent:0xffd76a},
 research:{o:8,name:'Research Station',bg:0x04182a,fog:0x0b3350,floor:0x15344a,path:0x2f7099,accent:0x7de0ff}};
const ZONE_OF_ORBIT={1:'solar',2:'stars',3:'light',4:'orbital',5:'galaxy',6:'horizon',7:'mathlab',8:'research'};
const SLOTS=[[-12,10],[0,10],[12,10],[-12,-6],[0,-6],[12,-6],[-6,-21],[6,-21]];
const hexs=c=>'#'+c.toString(16).padStart(6,'0');
// a small kit the bench definitions use to build their apparatus
const KIT=(()=>{const O=(o={})=>o.basic?new T.MeshBasicMaterial({color:o.c,transparent:o.op!=null,opacity:o.op==null?1:o.op,depthWrite:o.op==null,side:o.side||T.FrontSide}):TM({color:o.c,emissive:o.em||0x000000,emissiveIntensity:o.ei||0,transparent:o.op!=null,opacity:o.op==null?1:o.op});
 const put=(geo,p,c,x=0,y=0,z=0,o={})=>{const m=mesh(geo,O(Object.assign({c},o)),x,y,z,p);return m;};
 return {T,PI,TAU,lerp,clamp,
  sph:(p,r,c,x,y,z,o)=>put(new T.SphereGeometry(r,20,14),p,c,x,y,z,o),
  box:(p,w,h,d,c,x,y,z,o)=>put(new T.BoxGeometry(w,h,d),p,c,x,y,z,o),
  cyl:(p,rt,rb,h,c,x,y,z,o)=>put(new T.CylinderGeometry(rt,rb,h,18),p,c,x,y,z,o),
  cone:(p,r,h,c,x,y,z,o)=>put(new T.ConeGeometry(r,h,16),p,c,x,y,z,o),
  torus:(p,r,t,c,x,y,z,o)=>put(new T.TorusGeometry(r,t,8,40),p,c,x,y,z,o),
  ring:(p,ri,ro,c,x,y,z,o)=>put(new T.RingGeometry(ri,ro,40),p,c,x,y,z,Object.assign({basic:true,side:T.DoubleSide},o)),
  glow:(p,c,s,op,x=0,y=0,z=0)=>{const g=glow(c,s,op);g.position.set(x,y,z);p.add(g);return g;},
  label:(p,t,x,y,z,h=.32,b='#ffd76a')=>{const l=label(t,{h,border:b});l.position.set(x,y,z);p.add(l);return l;},
  group:(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;},
  // a flat canvas screen (spectra, charts, sky maps): draw(fn(ctx,w,h)) repaints it
  screen:(p,w,h,x,y,z,px=512)=>{const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);const ctx=c.getContext('2d'),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   const m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,transparent:true}),x,y,z,p);return {m,ctx,W:c.width,H:c.height,draw(fn){ctx.clearRect(0,0,c.width,c.height);fn(ctx,c.width,c.height);tex.needsUpdate=true;}};},
  // a line from a list of points (orbits, paths, light rays)
  line:(p,pts,c,op=1)=>{const g=new T.BufferGeometry().setFromPoints(pts.map(a=>new T.Vector3(a[0],a[1],a[2])));const l=new T.Line(g,new T.LineBasicMaterial({color:c,transparent:op<1,opacity:op}));p.add(l);return l;},
  setLine:(l,pts)=>{l.geometry.setFromPoints(pts.map(a=>new T.Vector3(a[0],a[1],a[2])));},
  // a colour for a temperature in kelvin (blackbody look, enough for teaching)
  tcol:K=>{const t=clamp(K,1000,40000)/100;let r,g,b;if(t<=66){r=255;g=99.47*Math.log(t)-161.12;b=t<=19?0:138.52*Math.log(t-10)-305.04;}else{r=329.7*Math.pow(t-60,-.1332);g=288.12*Math.pow(t-60,-.0755);b=255;}
   const c=v=>Math.round(clamp(v,0,255));return (c(r)<<16)|(c(g)<<8)|c(b);},
  // wavelength (nm) to a visible colour (grey outside the visible band)
  wcol:nm=>{let r=0,g=0,b=0;if(nm<380||nm>750)return 0x8888aa;if(nm<440){r=(440-nm)/60;b=1;}else if(nm<490){g=(nm-440)/50;b=1;}else if(nm<510){g=1;b=(510-nm)/20;}else if(nm<580){r=(nm-510)/70;g=1;}else if(nm<645){r=1;g=(645-nm)/65;}else r=1;
   const f=nm<420?.3+.7*(nm-380)/40:nm>700?.3+.7*(750-nm)/50:1;const c=v=>Math.round(255*Math.pow(v*f,.8));return (c(r)<<16)|(c(g)<<8)|c(b);},
  hex:hexs,
  fmt:(x,d=2)=>{if(x===0)return '0';const a=Math.abs(x);if(a>=1e5||a<1e-3){const e=Math.floor(Math.log10(a)),m=x/10**e;return `${(+m.toFixed(d)).toString()} × 10^${e}`;}return (+x.toFixed(d)).toLocaleString('en-US');}};})();
const BDEF=window.SQC_BENCHES?window.SQC_BENCHES(KIT):{};
const BENCH={};
const BENCH_SCALE=1.3;   // BEST step 3: the experiment itself is bigger than its table
function buildBench(W,id,x,z,col){const D=BDEF[id];if(!D)return null;col=D.color||col;
 const g=new T.Group();g.position.set(x,0,z);W.scene.add(g);
 mesh(new T.CylinderGeometry(2.15,2.3,.28,28),mat(0x4a3f80),0,.14,0,g);const rim=mesh(new T.TorusGeometry(2.05,.07,8,32),new T.MeshBasicMaterial({color:col}),0,.32,0,g);rim.rotation.x=PI/2;
 W.circles.push({x,z,r:2.3,top:9});const hd=label('🧪 '+D.name,{border:hexs(col),h:.46});hd.position.set(0,6.3,-.5);g.add(hd);
 const model=new T.Group();model.position.y=2.15;model.scale.setScalar(BENCH_SCALE);g.add(model);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=340;const cx=cv.getContext('2d'),tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
 mesh(new T.PlaneGeometry(4.6,1.53),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false}),0,5.1,-1.1,g);
 const B={id,D,W,g,model,col,st:D.ctrls.map(c=>c.v?(c.start||0):0),goal:Math.min(SAVE.bench[id]||0,D.goals.length),cx,tex,rim,msg:'',x,z,data:{},tries:0};
 if(D.init)D.init(B);B.R=D.build(KIT,model,B)||{};
 const n=D.ctrls.length+1,sp=1.3;
 const knobAt=(i,c,kind)=>{const ox=(i-(n-1)/2)*sp;mesh(new T.CylinderGeometry(.12,.18,1.35,10),mat(0x2a1f66),ox,.68,2.75,g);
  const k=kind==='test'?mesh(new T.CylinderGeometry(.3,.26,.2,18),TM({color:0xff4d6d,emissive:0xff2040,emissiveIntensity:.45}),ox,1.45,2.75,g):mesh(new T.SphereGeometry(.24,14,10),TM({color:col,emissive:col,emissiveIntensity:.3}),ox,1.5,2.75,g);
  const lb=label(kind==='test'?'TEST':c.n,{h:.27,border:kind==='test'?'#ff4d6d':hexs(col)});lb.position.set(ox,2.05,2.75);g.add(lb);return {ox,k};};
 B.knobs=D.ctrls.map((c,i)=>{const kb=knobAt(i,c);W.items.push({id:`bench-${id}-${i}`,bench:id,x:x+kb.ox,z:z+2.75,size:.3,reach:1.1,cue:true,top:2.1,
   label:()=>c.v?`${c.n}: ${c.v[B.st[i]]}  (USE to change)`:c.label?c.label(B):c.n,ok:()=>true,act:()=>benchCtrl(B,i)});return kb.k;});
 const tb=knobAt(n-1,null,'test');B.testKnob=tb.k;
 W.items.push({id:`bench-${id}-test`,bench:id,x:x+tb.ox,z:z+2.75,size:.3,reach:1.1,cue:true,top:2.1,label:()=>B.goal<D.goals.length?`TEST goal ${B.goal+1}: ${D.goals[B.goal].ask}`:`${D.name}: all goals done (USE to replay the last result)`,ok:()=>true,act:()=>benchTest(B,true)});
 BENCH[id]=B;benchView(B);W.anim.push(t=>{if(D.anim)D.anim(B.R,t,B);if(B.flash>0){B.flash-=.016;B.testKnob.scale.setScalar(1+B.flash*.6);}});return B;}
function wrapLines(ctx,t,w,max){const out=[];let line='';for(const word of String(t).split(' ')){const tr=line?line+' '+word:word;if(ctx.measureText(tr).width>w&&line){out.push(line);line=word;if(out.length===max-1)break;}else line=tr;}
 const rest=String(t).split(' ').slice(out.join(' ').split(' ').filter(Boolean).length).join(' ');if(out.length===max-1&&rest)out.push(rest);else if(line)out.push(line);return out.slice(0,max);}
function benchView(B){const D=B.D,v=D.view(B.st,B.R,B)||['',''],c=B.cx;c.fillStyle='#1b1240';c.fillRect(0,0,1024,340);c.strokeStyle=hexs(B.goal>=D.goals.length?0xffd76a:B.col);c.lineWidth=8;c.strokeRect(5,5,1014,330);
 c.textAlign='left';c.textBaseline='top';c.font='800 32px system-ui,sans-serif';c.fillStyle=B.goal>=D.goals.length?'#ffd76a':'#cfc3ff';
 const gl=B.goal<D.goals.length?`GOAL ${B.goal+1}/${D.goals.length}: ${D.goals[B.goal].ask}`:'✓ All goals done! '+(D.done||'');let y=20;for(const l of wrapLines(c,gl,980,2)){c.fillText(l,22,y,980);y+=40;}
 c.font='800 38px system-ui,sans-serif';c.fillStyle='#ffffff';y=Math.max(y+8,108);for(const l of wrapLines(c,v[0],980,2)){c.fillText(l,22,y,980);y+=46;}
 c.font='700 32px system-ui,sans-serif';c.fillStyle='#ffe6a8';for(const l of wrapLines(c,v[1]||'',980,2)){c.fillText(l,22,y,980);y+=40;}
 if(B.msg){c.font='800 30px system-ui,sans-serif';c.fillStyle=B.msg[0]==='✓'?'#45d6a6':'#ff9cc5';c.fillText(B.msg,22,Math.min(y+4,298),980);}
 B.tex.needsUpdate=true;B.rim.material.color.setHex(B.goal>=D.goals.length?0xffd76a:B.col);B.lines=v;if(cardBench===B.id)benchCardShow(B);}
// the same readout as readable page text while you stand at a bench (phones, screen readers)
let cardBench=null;
// BEST step 3: the card also carries the bench's controls, so you stand at the station and work it from the screen
// (one button per dial, then TEST). The pegs on the bench still work with USE.
function benchCardShow(B){const el=$('#benchCard');if(!B){el.classList.remove('on');cardBench=null;toastPlace();return;}const D=B.D;const v=B.lines||['',''];
 const had=cardBench===B.id&&el.contains(document.activeElement)?document.activeElement.dataset.bc:null;cardBench=B.id;const done=B.goal>=D.goals.length;
 el.innerHTML=`<div class="bh"><b>🧪 ${esc(D.name)}</b> <span class="g">${done?'· all goals done ✓':`· Goal ${B.goal+1} of ${D.goals.length}`}</span></div>${done?'':`<div class="ask">${esc(D.goals[B.goal].ask)}</div>`}
 <div class="rd">${esc(v[0])}${v[1]?`<br><span class="m">${esc(v[1])}</span>`:''}</div>${B.msg?`<div class="${B.msg[0]==='✓'?'ok':'no'}">${esc(B.msg)}${B.plus&&B.msg[0]==='✓'?' <b>+5 ✦</b>':''}</div>`:''}
 <div class="bc">${D.ctrls.map((c,i)=>`<button data-bc="${i}">${c.v?`${esc(c.n)}: <b>${esc(String(c.v[B.st[i]]))}</b>`:esc(c.label?c.label(B):c.n)}</button>`).join('')}<button data-bc="test" class="t">${done?'↻ TEST again':'TEST'}</button><button data-bc="lesson" class="l" aria-label="Open this station's lesson">📘</button></div>`;
 el.classList.add('on');toastPlace();if(had!=null){const f=el.querySelector(`[data-bc="${had}"]`);if(f)f.focus({preventScroll:true});}}
$('#benchCard').addEventListener('click',e=>{const b=e.target.closest('[data-bc]'),B=cardBench&&BENCH[cardBench];if(!b||!B||LX||busy)return;audio();const k=b.dataset.bc;
 if(k==='test')benchTest(B,true);else if(k==='lesson')lxOpen(B.id,'home');else benchCtrl(B,+k);});
// the bench the captain is standing at (within about 4.5 m of its front), if any
function benchNear(){let best=null,bd=4.6;for(const id in BENCH){const B=BENCH[id];if(B.W!==W)continue;const d=Math.hypot(P.x-B.x,P.z-(B.z+1.4));if(d<bd){bd=d;best=B;}}return best;}
function benchCtrl(B,i){const c=B.D.ctrls[i];B.msg='';B.plus=0;if(c.v)B.st[i]=(B.st[i]+1)%c.v.length;else if(c.act)c.act(B);SFX.lever();
 const k=B.knobs[i];if(k){k.rotation.y+=PI/3;k.position.y=1.42;setTimeout(()=>{k.position.y=1.5;},140);}benchView(B);learnAct('bench-'+B.id);}
function benchTest(B,ui){const D=B.D;learnAct('bench-'+B.id);B.flash=.4;B.tries++;
 if(B.goal>=D.goals.length){B.msg='✓ '+(D.done||'Done');benchView(B);toast(D.done||'All goals done.',5000);return true;}
 const G=D.goals[B.goal];if(G.ok(B.st,B)){B.msg='✓ '+(G.yes||'Yes!');B.goal++;const first=(SAVE.bench[B.id]||0)<B.goal;if(first){SAVE.bench[B.id]=B.goal;SAVE.dust+=5;$('#dust').textContent=SAVE.dust;persist();}
  SFX.crystal();B.plus=first?1:0;if(cardBench!==B.id)toast('✓ '+(G.yes||'Goal done!')+(first?' +5 ✦':''),5600);if(B.goal>=D.goals.length){SFX.coin();setTimeout(()=>toast('🧪 '+D.name+': all goals done! '+(D.done||''),6000),2600);zoneRefresh();guideNow();
   if(ui&&first&&!learnClear(B.id))setTimeout(()=>{if(!LX&&!busy&&!arenaOn())lxOpen(B.id,'home');},3400);}   /* played by hand: the lesson opens on what you found, with the quick check first */
  benchView(B);return true;}
 B.msg='✗ '+(G.hint?G.hint(B.st,B):'Not yet. Change a dial and test again.');SFX.fizzle();if(cardBench!==B.id)toast('Not yet: '+B.msg.slice(2),6200);benchView(B);return false;}
/* ---------- BEST step 3: each orbit is its own place ----------
   A sky that glows in the orbit's colour at the horizon, a lighter patterned floor, crystals around the edge and one big
   landmark in the distance that says what the orbit is about. Scenery only: no collisions, no lesson text. */
function skyDome(W,top,hor){const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);
 gr.addColorStop(0,hexs(top));gr.addColorStop(.36,hexs(top));gr.addColorStop(.5,hexs(hor));gr.addColorStop(1,hexs(hor));g.fillStyle=gr;g.fillRect(0,0,4,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=mesh(new T.SphereGeometry(190,24,16),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false}),0,0,0,W.scene);m.renderOrder=-10;return DYN(m);}
function zoneDress(W,name,Z){const s=W.scene,acc=new T.Color(Z.accent),B=o=>new T.MeshBasicMaterial(Object.assign({fog:false},o));
 skyDome(W,Z.bg,new T.Color(Z.fog).lerp(acc,.45).getHex());s.fog.color.copy(new T.Color(Z.fog).lerp(acc,.3));
 for(const [r0,r1,op] of [[14.6,15,.5],[22.6,23,.4],[29.4,30.2,.7]]){const rg=mesh(new T.RingGeometry(r0,r1,72),new T.MeshBasicMaterial({color:Z.accent,transparent:true,opacity:op,depthWrite:false}),0,.014,0,s);rg.rotation.x=-PI/2;}
 // crystals around the edge, in the orbit's colours
 const cm=[TM({color:Z.accent,emissive:Z.accent,emissiveIntensity:.35,flatShading:true}),TM({color:Z.path,emissive:Z.path,emissiveIntensity:.25,flatShading:true})];
 for(let i=0;i<18;i++){const a=i/18*TAU+.17,R=33+((i*7)%4),x=Math.sin(a)*R,z=Math.cos(a)*R;if(Math.abs(x)<5&&z>20)continue;
  for(let k=0;k<3;k++){const h=1.6+((i*5+k*3)%7)*.45,c=mesh(new T.ConeGeometry(.5+k*.12,h,6),cm[(i+k)%2],x+(k-1)*.8,h/2,z+((k*7)%3-1)*.5,s);c.rotation.z=(k-1)*.22;}}
 const far=new T.Group();far.position.set(0,0,-64);s.add(far);const spin=[];
 if(name==='stars'){   // a cluster of stars of different colours and sizes, in a pink nebula
  for(const [x,y,r,c] of [[-30,22,5.5,0xff6a4a],[-12,34,2.6,0x9fb8ff],[6,20,3.4,0xffd76a],[24,30,4.4,0x9fd0ff],[38,16,1.6,0xffffff],[-44,12,2.2,0xffb36b]]){mesh(new T.SphereGeometry(r,20,14),B({color:c}),x,y,0,far);const gl=glow(c,r*5,.5);gl.material.fog=false;gl.position.set(x,y,.5);far.add(gl);}
  for(const [x,y,sz,c] of [[-20,26,70,0xff7fbf],[16,22,80,0x8a5cff],[0,38,60,0xff9ed2]]){const n=glow(c,sz,.16);n.material.fog=false;n.position.set(x,y,-6);far.add(n);}}
 else if(name==='light'){   // a rainbow arch and a prism
  [0xff5a5a,0xff9a3c,0xffe04a,0x5ad67a,0x4aa8ff,0x8a6cff].forEach((c,i)=>{const t=mesh(new T.TorusGeometry(40-i*1.9,.95,6,56,PI),B({color:c,transparent:true,opacity:.8}),0,0,0,far);});
  const pr=mesh(new T.ConeGeometry(5,8,3),B({color:0xcfe8ff,transparent:true,opacity:.55}),-30,6,10,far);pr.rotation.y=.5;const bm=mesh(new T.BoxGeometry(26,.35,.35),B({color:0xffffff}),-46,7,10,far);bm.rotation.z=.12;}
 else if(name==='orbital'){   // a ringed planet with two moons going round
  const pl=mesh(new T.SphereGeometry(10,28,20),B({color:0x3fb7a6}),18,26,0,far);const rg=mesh(new T.RingGeometry(13,19,56),B({color:0xbff5e6,side:T.DoubleSide,transparent:true,opacity:.7}),18,26,0,far);rg.rotation.x=1.25;rg.rotation.y=.35;
  const piv=DYN(new T.Group());piv.position.set(18,26,0);piv.rotation.x=.4;far.add(piv);mesh(new T.SphereGeometry(1.6,14,10),B({color:0xe6e0ff}),24,0,0,piv);mesh(new T.SphereGeometry(1.1,12,8),B({color:0xffd76a}),-30,0,0,piv);spin.push([piv,'y',.18]);}
 else if(name==='galaxy'){   // a spiral galaxy turning slowly
  const N=1500,pos=new Float32Array(N*3),col=new Float32Array(N*3),c1=new T.Color(0xffffff),c2=new T.Color(0xb58cff),c3=new T.Color(0x7de0ff);let sd=7;const rn=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};
  for(let i=0;i<N;i++){const r=2+Math.pow(rn(),.7)*34,arm=i%2,a=arm*PI+r*.22+(rn()-.5)*.7;pos[i*3]=Math.cos(a)*r;pos[i*3+1]=(rn()-.5)*2.2*(1-r/40);pos[i*3+2]=Math.sin(a)*r;const c=(r<8?c1:rn()<.5?c2:c3);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(col,3));
  const gal=new T.Points(geo,new T.PointsMaterial({size:2.4,sizeAttenuation:false,vertexColors:true,fog:false}));const gp=new T.Group();gp.position.set(0,34,-10);gp.rotation.x=.95;gp.add(gal);far.add(gp);const core=glow(0xfff2c8,26,.6);core.material.fog=false;core.position.set(0,34,-10);far.add(core);spin.push([gal,'y',.05]);}
 else if(name==='horizon'){   // the first light: a mottled glow all around the horizon
  const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');g.fillStyle='#3a1a12';g.fillRect(0,0,512,64);let sd=11;const rn=()=>{sd=(sd*9301+49297)%233280;return sd/233280;};
  for(let i=0;i<240;i++){g.fillStyle=['rgba(255,138,92,.4)','rgba(255,215,106,.35)','rgba(90,174,255,.3)','rgba(255,90,60,.3)'][i%4];g.beginPath();g.arc(rn()*512,rn()*64,1.5+rn()*5,0,TAU);g.fill();}
  const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.repeat.set(3,1);t.colorSpace=T.SRGBColorSpace;const band=mesh(new T.CylinderGeometry(150,150,46,48,1,true),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,transparent:true,opacity:.42,depthWrite:false}),0,23,64,far);
  const sunrise=glow(0xffc27a,90,.5);sunrise.material.fog=false;sunrise.position.set(0,10,-20);far.add(sunrise);}
 else if(name==='mathlab'){   // big wire shapes and symbols floating in the sky
  const L=(geo,c,x,y,z)=>{const l=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:c,fog:false}));l.position.set(x,y,z);far.add(DYN(l));spin.push([l,'y',.2+spin.length*.05]);return l;};
  L(new T.IcosahedronGeometry(8,0),0xffd76a,-26,22,0);L(new T.OctahedronGeometry(7,0),0x7de0ff,24,26,-4);L(new T.TorusGeometry(6,2.2,8,18),0xff8fc8,0,36,-10);L(new T.BoxGeometry(7,7,7),0x45d6a6,44,12,4);
  [['π',-42,14],['Σ',-8,24],['∞',14,14],['Δ',34,38]].forEach(([t,x,y])=>{const sp=label(t,{h:5,border:'#ffd76a'});sp.material.fog=false;sp.position.set(x,y,6);far.add(sp);});}
 else if(name==='research'){   // a big telescope dish and satellites
  const dm=B({color:0xcfe8ff,side:T.DoubleSide});mesh(new T.CylinderGeometry(1.4,2.2,16,10),B({color:0x6f8fb0}),-22,8,6,far);const dish=mesh(new T.SphereGeometry(11,24,12,0,TAU,0,.9),dm,-22,20,6,far);dish.rotation.x=PI+.7;dish.rotation.z=.25;
  mesh(new T.CylinderGeometry(.25,.25,10,6),B({color:0x6f8fb0}),-22,22,10,far).rotation.x=.9;const bl=glow(0xff4d6d,3,.9);bl.material.fog=false;bl.position.set(-22,27,13);far.add(bl);
  const piv=DYN(new T.Group());piv.position.set(14,30,0);piv.rotation.z=.3;far.add(piv);for(const [x,c] of [[18,0x7de0ff],[-24,0xffd76a]]){const sg=new T.Group();sg.position.set(x,0,0);piv.add(sg);mesh(new T.BoxGeometry(1.6,1.6,1.6),B({color:0xe6e0ff}),0,0,0,sg);for(const sx of [-2.4,2.4])mesh(new T.BoxGeometry(2.6,.1,1.4),B({color:c}),sx,0,0,sg);}
  spin.push([piv,'y',.15]);const moon=mesh(new T.SphereGeometry(6,20,14),B({color:0xd8d4e8}),34,34,-8,far);}
 if(spin.length)W.anim.push(t=>{for(const [o,ax,v] of spin)o.rotation[ax]=t*v;});}
// a zone: an open courtyard with up to 8 benches, lesson posts beside them, and a pad home to the Gateway
function buildZone(name){const Z=ZONES[name],W=newWorld(name),s=W.scene;sky(W,Z.bg,Z.fog,45,130);
 s.add(new T.HemisphereLight(0xdcd2ff,0x2a2350,1.75));const sun=new T.DirectionalLight(0xfff0d0,1.4);sun.position.set(-14,24,10);s.add(sun);
 const fcol=new T.Color(Z.floor).lerp(new T.Color(Z.accent),.2).getHex(),fl=mesh(new T.CircleGeometry(31,64),mat(fcol),0,0,0,s);fl.rotation.x=-PI/2;zoneDress(W,name,Z);
 const pm=mat(new T.Color(Z.path).lerp(new T.Color(0xffffff),.12).getHex());for(const z of [10,-6,-21]){const p=mesh(new T.PlaneGeometry(30,2.6),pm,0,.018,z+4.2,s);p.rotation.x=-PI/2;}
 const sp=mesh(new T.PlaneGeometry(2.8,48),pm,0,.016,1,s);sp.rotation.x=-PI/2;
 W.bound={x:0,z:0,r:30};W.spawn={x:0,z:21,f:PI};W.entries={outdoor:W.spawn};
 const pad=mesh(new T.CylinderGeometry(1.4,1.4,.2,24),mat(0x6a59b8),0,.1,24.5,s);const pl=label('↩ Main map',{h:.5,border:'#45d6a6'});pl.position.set(0,2.2,24.5);s.add(pl);
 W.items.push({id:'zone-home',x:0,z:24.5,size:1.2,reach:1.5,cue:true,top:2.4,label:()=>'Back to the main map',ok:()=>true,act:()=>goWorld('outdoor')});
 const tl=label(`Orbit ${Z.o} · ${Z.name}`,{h:.8,border:hexs(Z.accent)});tl.position.set(0,7.5,-28);s.add(tl);
 for(const st of CUR.stations.filter(q=>q.world===name&&q.slot!=null)){const [bx,bz]=SLOTS[st.slot];buildBench(W,st.lesson,bx,bz,Z.accent);}
 buildBossPod(W,Z.o,0,-27);buildMissionTerminal(W,Z.o,-5.5,22);
 if(name==='stars'){buildFusionCore(W,6,-21);buildNovaLab(W,-21,2);}
 return W;}
// Eight separate entrances on the main map, sharing the original eggs and progression.
const ARCH=[];
function buildOrbitEntrances(world,path){
 const scene=world.scene;
 world.entries=world.entries||{};
 for(let orbit=1;orbit<=8;orbit++){
  const side=orbit<=4?-1:1;
  const angle=.85-((orbit-1)%4)*1.7/3;
  const x=side*Math.cos(angle)*49,z=Math.sin(angle)*49;
  const facing=Math.atan2(-x,-z),colour=parseInt(ORB_COL[orbit].slice(1),16);
  const zone=ZONE_OF_ORBIT[orbit],name=orbit===1?'Solar Walk':ZONES[zone].name;
  const gate=new T.Group();gate.position.set(x,0,z);gate.rotation.y=facing;scene.add(gate);
  mesh(new T.CylinderGeometry(2.4,2.6,.18,24),mat(0x6658b5),0,.09,0,gate);
  for(const offset of [-1.7,1.7]){
   mesh(new T.CylinderGeometry(.25,.32,3.8,10),mat(0x3a2f7a),offset,1.9,0,gate);
   world.circles.push({x:x+offset*Math.cos(facing),z:z-offset*Math.sin(facing),r:.36,top:9});
  }
  mesh(new T.TorusGeometry(1.7,.22,10,32,PI),TM({color:colour,emissive:colour,emissiveIntensity:.6}),0,3.8,0,gate);
  const film=mesh(new T.PlaneGeometry(3.2,3.7),new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.25,side:T.DoubleSide,depthWrite:false}),0,1.9,0,gate);
  const title=label(`ORBIT ${orbit}`,{h:.8,border:ORB_COL[orbit]});title.position.set(0,6.4,0);gate.add(title);
  const subtitle=label(name,{h:.55,border:ORB_COL[orbit]});subtitle.position.set(0,5.5,0);gate.add(subtitle);
  const beacon=glow(colour,6,.55);beacon.position.set(0,8,0);beacon.material.fog=false;gate.add(beacon);
  bake(gate,[film]);
  path(x*40/49,z*40/49,x,z,3.6);
  const stripe=mesh(new T.PlaneGeometry(1,7),new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.45,depthWrite:false}),x*44/49,.032,z*44/49,scene);
  stripe.rotation.set(-PI/2,0,facing);
  const entry={x:x*44/49,z:z*44/49,f:Math.atan2(-x,-z)};
  world.entries[zone]=entry;
  world.items.push({id:'arch-'+orbit,x,z,size:1.7,reach:1.8,cue:true,top:4.4,
   label:()=>`Enter Orbit ${orbit}: ${name} (${zoneCount(orbit)})`,ok:()=>true,act:()=>goWorld(zone)});
  ARCH.push({o:orbit,film,x,z,entry});
  const key=EGG_KEYS.find(k=>LEG.eggs[k].orbit===orbit);
  if(key){
   const eggData=LEG.eggs[key],ex=x+3.8*Math.cos(facing),ez=z-3.8*Math.sin(facing);
   mesh(new T.CylinderGeometry(.55,.65,.6,18),mat(0x4a3a9a),ex,.3,ez,scene);
   const egg=mesh(new T.SphereGeometry(.42,20,16),TM({color:new T.Color(eggData.c[0]),emissive:new T.Color(eggData.c[1]),emissiveIntensity:.25}),ex,1.12,ez,scene);egg.scale.set(1,1.3,1);
   for(let k=0;k<5;k++)mesh(new T.SphereGeometry(.07,8,6),mat(eggData.spot),ex+Math.cos(k*1.3)*.36,1+((k*.37)%1)*.45,ez+Math.sin(k*1.3)*.36,scene);
   const eggLabel=label(`🥚 ${eggData.name}`,{h:.4,border:eggData.c[0]});eggLabel.position.set(ex,2.2,ez);scene.add(eggLabel);
   world.circles.push({x:ex,z:ez,r:.65,top:9});
   world.anim.push(t=>{egg.rotation.y=t*.6;egg.position.y=1.12+Math.sin(t*1.7+orbit)*.05;});
   world.items.push({id:'egg-'+key,x:ex,z:ez,size:.6,reach:1.2,cue:true,top:2.1,
    label:()=>`${eggData.name}: ${!orbitOpen(orbit)?`opens after the Orbit ${orbit-1} boss`:(SAVE.free[key]||0)>0?'free!':eggData.cost+' ✦'} (USE to look)`,ok:()=>true,
    act:()=>{LX={id:CUR.lessons.find(l=>l.o===orbit).id,view:'egg',i:0,egg:key};hideCard();$('#lx').classList.add('on');lxRender();}});
  }
 }
 HUBNEXT.lb=label('★ NEXT',{h:.6,border:'#ffffff',bg:'rgba(255,215,106,.97)',fg:'#1a1036'});
 HUBNEXT.gl=glow(0xffd76a,3.4,.7);scene.add(HUBNEXT.lb,HUBNEXT.gl);
 HUBNEXT.ring=DYN(mesh(new T.RingGeometry(.85,1.15,40),new T.MeshBasicMaterial({color:0xffd76a,transparent:true,opacity:.8,depthWrite:false}),0,.04,0,scene));HUBNEXT.ring.rotation.x=-PI/2;
 world.anim.push(t=>{HUBNEXT.lb.position.y=HUBNEXT.gl.position.y=8.8+Math.sin(t*3)*.15;HUBNEXT.ring.scale.setScalar(1+Math.sin(t*3.4)*.12);});
}
// the orbit to do next: the lowest open orbit whose boss is not beaten yet (all eight beaten: no marker)
const HUBNEXT={o:0,lb:null,gl:null,ring:null};
function nextOrbit(){for(let o=1;o<=8;o++)if(orbitOpen(o)&&!SAVE.beaten.includes(o))return o;return 0;}
function hubNextRefresh(){if(!HUBNEXT.lb)return;const o=nextOrbit(),A=ARCH.find(q=>q.o===o);HUBNEXT.o=o;HUBNEXT.lb.visible=HUBNEXT.gl.visible=HUBNEXT.ring.visible=!!A;if(A){HUBNEXT.lb.position.x=HUBNEXT.gl.position.x=A.x;HUBNEXT.lb.position.z=HUBNEXT.gl.position.z=A.z;HUBNEXT.ring.position.set(A.entry.x,.04,A.entry.z);}}
function zoneCount(o){const ls=CUR.lessons.filter(l=>l.o===o),bz=SAVE.beaten.includes(o)?', boss beaten ✓':'';const done=ls.filter(l=>BDEF[l.id]&&(SAVE.bench[l.id]||0)>=BDEF[l.id].goals.length).length,has=ls.filter(l=>STN[l.id]).length;return `${has}/${ls.length} lessons here${done?`, ${done} benches solved`:''}${bz}`;}
function zoneRefresh(){hubNextRefresh();for(const a of ARCH){const ls=CUR.lessons.filter(l=>l.o===a.o),all=ls.every(l=>!BDEF[l.id]||(SAVE.bench[l.id]||0)>=BDEF[l.id].goals.length)&&ls.some(l=>BDEF[l.id]);a.film.material.opacity=all?.5:.22;}}
