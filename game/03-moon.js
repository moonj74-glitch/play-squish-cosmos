'use strict';
/* Squish Cosmos 3D world, part 3 of 10: Moon Base gameplay: things to use and carry, the Gravity Playground, moon rocks, footprints, the Apollo Evidence Trail.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ================= WORLDv3: Moon Base gameplay expansion ================= */
/* ---------- usable things: reach from the object's edge, facing wins, clear cues ---------- */
// An item may give: x,z (the object's centre), size (its radius), reach (how far from its edge you can use it),
// cue (draw a ring under it), top (height for the focus marker), accepts(prop) (it takes what you carry), hidden().
const CUE_GEO=new T.RingGeometry(.84,1,40);CUE_GEO.rotateX(-PI/2);
function cueRings(W){const fixed=W.items.filter(it=>it.cue);
 if(fixed.length){const im=new T.InstancedMesh(CUE_GEO,new T.MeshBasicMaterial({color:0x7dffd2,transparent:true,opacity:.3,depthWrite:false}),fixed.length),m4=new T.Matrix4();
  fixed.forEach((it,i)=>{const r=(it.size||.4)+.3;m4.makeScale(r,1,r);m4.setPosition(it.x,.035,it.z);im.setMatrixAt(i,m4);});im.renderOrder=1;W.scene.add(im);}
 const hl=new T.Mesh(CUE_GEO,new T.MeshBasicMaterial({color:0x7dffd2,transparent:true,opacity:.95,depthWrite:false}));hl.renderOrder=2;hl.visible=false;W.scene.add(hl);
 const ar=label('▼',{bg:'rgba(69,214,166,.95)',border:'#ffffff',h:.46});ar.visible=false;W.scene.add(ar);W.focus={hl,ar};}
let HELD=null;
const dropHeld={id:'drop-held',get x(){return P.x;},get z(){return P.z;},size:0,reach:9,label:()=>`Put down the ${propName(HELD)}`+carryHint(),ok:()=>!!HELD,act:()=>releaseHeld(false)};
function pickNear(){let best=null,bs=1e9;const fx=Math.sin(P.f),fz=Math.cos(P.f);
 for(const it of W.items){if(it.hidden&&it.hidden())continue;
  if(HELD){if(!(it.accepts&&it.accepts(HELD)))continue;}else if(it.needsHeld)continue;
  const dx=it.x-P.x,dz=it.z-P.z,d=Math.hypot(dx,dz),size=it.size||0,edge=Math.max(0,d-size),reach=it.reach!=null?it.reach:it.r;
  if(edge>reach)continue;const facing=d>.05?(dx*fx+dz*fz)/d:1;
  const score=edge-.7*Math.max(0,facing)+(it.id==='pet'?100:0)+(it.prio||0); // pets only when nothing else is in reach
  if(score<bs){bs=score;best=it;}}
 if(HELD&&!best)best=dropHeld;return best;}

/* ---------- things you can carry: apples, a rubber ball, rock samples ---------- */
// a light hint, only while holding an apple or ball near the Gravity Playground: never an instruction you must follow
function carryHint(){const gp=W&&W.gp;if(!gp||!HELD||(HELD.kind!=='apple'&&HELD.kind!=='ball'))return '';const d=Math.hypot(P.x-gp.cx,P.z-gp.cz);
 if(d<gp.r)return ` · ${GP_MODES[gp.mode].name} gravity here`;return d<gp.r+6?' · or carry it into the gravity field':'';}
function propName(pr){return !pr?'':pr.kind==='apple'?'apple':pr.kind==='ball'?'rubber ball':'rock sample';}
function makeApple(){const g=new T.Group(),b=new T.Group();g.add(b);const m=mesh(new T.SphereGeometry(.2,18,14),TM({color:0xd8343c}),0,.19,0,b);m.scale.set(1,.9,1);
 mesh(new T.SphereGeometry(.12,12,10),TM({color:0xff6a5a}),.06,.24,.1,b).scale.set(1,.7,.4);
 mesh(new T.CylinderGeometry(.012,.016,.09,6),mat(0x6b4a2a),0,.4,0,b);const lf=mesh(new T.SphereGeometry(.05,8,6),mat(0x45b85a),.05,.42,0,b);lf.scale.set(1.4,.3,.8);
 const bruise=mesh(new T.SphereGeometry(.09,10,8),TM({color:0x6b3a1e}),0,.04,.14,b);bruise.scale.set(1,.5,.35);bruise.visible=false;
 g.userData={body:b,bruise,r:.2};return g;}
function makeBall(){const g=new T.Group(),b=new T.Group();g.add(b);mesh(new T.SphereGeometry(.21,18,14),TM({color:0x2f8fff}),0,.21,0,b);
 const st=mesh(new T.TorusGeometry(.212,.025,6,24),mat(0xffd76a),0,.21,0,b);st.rotation.x=PI/2;g.userData={body:b,r:.21};return g;}
function addProp(W,kind,x,y,z,extra){const g=kind==='apple'?makeApple():kind==='ball'?makeBall():extra.mesh;g.position.set(x,y,z);W.scene.add(g);
 const pr=Object.assign({kind,g,x,y,z,vy:0,vx:0,vz:0,held:false,state:'rest',h0:y,w:W,sq:0,born:performance.now()},extra||{});W.props.push(pr);
 const it={id:'prop',prop:pr,get x(){return pr.x;},get z(){return pr.z;},size:.22,reach:1.15,prio:.4,get top(){return pr.y+.9;},
  hidden:()=>pr.held||pr.gone||pr.state==='broken'||pr.state==='fall',label:()=>`Pick up the ${propName(pr)}`,ok:()=>true,act:()=>pickUp(pr)};
 pr.item=it;W.items.push(it);return pr;}
function removeProp(pr){if(pr.gone)return;if(TEST)(window.__rm=window.__rm||[]).push(pr.kind+'@'+(new Error().stack.split('\n')[2]||'').trim().slice(0,60));pr.gone=true;const W=pr.w;W.scene.remove(pr.g);if(pr.bits)pr.bits.forEach(b=>W.scene.remove(b));if(pr.kind==='apple'||pr.kind==='ball'){freeObj(pr.g);if(pr.bits)pr.bits.forEach(freeObj);}const k=W.props.indexOf(pr);if(k>=0)W.props.splice(k,1);const i=W.items.indexOf(pr.item);if(i>=0)W.items.splice(i,1);if(HELD===pr)HELD=null;} // removing twice never touches another prop
function pickUp(pr){if(TEST)(window.__pk=window.__pk||[]).push(pr.kind+(HELD?' blocked by held '+HELD.kind:''));if(HELD||pr.held)return;HELD=pr;pr.held=true;pr.state='held';SFX.pick();}
function releaseHeld(atFeet){const pr=HELD;if(!pr)return;HELD=null;pr.held=false;const k=atFeet?.2:.75;
 pr.x=P.x+Math.sin(P.f)*k;pr.z=P.z+Math.cos(P.f)*k;pr.y=atFeet?P.y+.05:P.y+1.35;pr.h0=pr.y;pr.vy=0;pr.state='fall';pr.w=W;pr.g.position.set(pr.x,pr.y,pr.z);SFX.drop();}
// gravity is the world's own, except inside the Gravity Playground's field, where the dial decides
function gravAt(W,x,z){const gp=W.gp;if(gp&&Math.hypot(x-gp.cx,z-gp.cz)<gp.r)return GP_MODES[gp.mode].game;return W.grav||GRAV;}
function realGravAt(W,x,z){const gp=W.gp;if(gp&&Math.hypot(x-gp.cx,z-gp.cz)<gp.r)return GP_MODES[gp.mode].real;return W.name==='moon'?1.62:9.81;}
function stepProps(W,dt,t){for(const pr of W.props.slice()){if(pr.gone)continue;
  if(pr.state==='held'){const hx=P.x+Math.sin(P.f)*.42,hz=P.z+Math.cos(P.f)*.42,hy=P.y+1.25;pr.x=hx;pr.z=hz;pr.y=hy;pr.g.position.set(hx,hy,hz);pr.g.rotation.y=P.f;continue;}
  if(pr.state==='fall'){const g=gravAt(W,pr.x,pr.z);pr.vy-=g*dt;pr.y+=pr.vy*dt;pr.x+=pr.vx*dt;pr.z+=pr.vz*dt;const q={x:pr.x,z:pr.z,y:pr.y};collide(W,q,.15);pr.x=q.x;pr.z=q.z;
   const gy=groundAt(W,pr.x,pr.z,pr.y+.05,.12);if(pr.y<=gy){pr.y=gy;propImpact(W,pr,gy);}pr.g.position.set(pr.x,pr.y,pr.z);}
  if(pr.sq>0){pr.sq=Math.max(0,pr.sq-dt);const k=pr.sq/.35,b=pr.g.userData.body,base=pr.flat||1;b.scale.set(1+(1-base)*.8+.25*k,base*(1-.4*k),1+(1-base)*.8+.25*k);}
  if(pr.state==='broken'){pr.fade=(pr.fade||0)+dt;if(pr.fade>7)removeProp(pr);}}}
function propImpact(W,pr,gy){const h=Math.max(0,pr.h0-gy),gReal=realGravAt(W,pr.x,pr.z),v=Math.sqrt(2*gReal*h);pr.lastV=v;pr.lastH=h;
 if(pr.kind==='ball'){const vy=-pr.vy;if(vy>1.2){pr.bounces=(pr.bounces||0)+1;pr.vy=vy*.72;pr.h0=gy+pr.vy*pr.vy/(2*gravAt(W,pr.x,pr.z));pr.sq=.25;SFX.boing();return;}pr.vy=0;pr.state='rest';return;}
 pr.vy=0;pr.state='rest';pr.vx=pr.vz=0;
 if(pr.kind==='rock'){SFX.thunk();puff(W,pr.x,gy+.1,pr.z);return;}
 // apple: the damage depends on how fast it hits (height and gravity together), in real-world terms
 const b=pr.g.userData.body;let msg;
 if(v<2.5){pr.sq=.35;SFX.boing();msg='Bonk. It bounced and is fine.';}
 else if(v<6){pr.sq=.35;pr.g.userData.bruise.visible=true;pr.bruised=true;SFX.thunk();msg='Thud! A bruise, but it held together.';}
 else if(v<10){SFX.crack();appleBreak(W,pr,'split');msg='Crack! It split open.';}
 else{SFX.splat();appleBreak(W,pr,'splat');msg='Splat!';}
 pr.result=v<2.5?'fine':v<6?'bruise':v<10?'split':'splat';W.gpLast={v,h,g:gReal,result:pr.result};
 if(W.gp&&Math.hypot(pr.x-W.gp.cx,pr.z-W.gp.cz)<W.gp.r+3)toast(`${msg} (Fell ${h.toFixed(1)} m in ${GP_MODES[W.gp.mode].name} gravity: about ${v.toFixed(1)} m/s at impact.)`,4200);}
function appleBreak(W,pr,kind){pr.state='broken';const b=pr.g.userData.body;pr.bits=[];
 if(kind==='split'){b.visible=false;for(const s of[-1,1]){const half=mesh(new T.SphereGeometry(.2,14,10,0,PI),TM({color:0xd8343c,side:T.DoubleSide}),pr.x+s*.14,pr.y+.16,pr.z,W.scene);half.rotation.y=s>0?PI/2:-PI/2;half.rotation.z=s*.6;
   const core=mesh(new T.CircleGeometry(.18,14),TM({color:0xfff1c8,side:T.DoubleSide}),pr.x+s*.14,pr.y+.16,pr.z,W.scene);core.rotation.y=half.rotation.y;core.rotation.z=half.rotation.z;pr.bits.push(half,core);}}
 else{pr.flat=.22;b.scale.set(1.9,.22,1.9);pr.sq=0;for(let i=0;i<6;i++){const a=i/6*TAU,d=mesh(new T.SphereGeometry(.05,6,5),TM({color:i%2?0xfff1c8:0xd8343c}),pr.x+Math.cos(a)*.5,pr.y+.04,pr.z+Math.sin(a)*.5,W.scene);d.scale.y=.4;pr.bits.push(d);}
  const j=glow(0xd8ff7a,1.6,.7);j.position.set(pr.x,pr.y+.1,pr.z);W.scene.add(j);pr.bits.push(j);}}

/* ---------- the Gravity Playground: a dial, a drop platform, a scale and a press ---------- */
const GP_MODES=[{k:'moon',name:'Moon',game:GRAV_MOON,real:1.62,col:0x7dffd2,label:'Moon gravity (real: 1/6 of Earth)'},
 {k:'earth',name:'Earth',game:GRAV_HOME,real:9.81,col:0x5aaeff,label:'Earth gravity (real)'},
 {k:'x3',name:'3× Earth',game:GRAV_HOME*3,real:29.43,col:0xff8a5a,label:'3× Earth gravity (game only: no place to stand like this)'}];
function buildGravityPlayground(W,cx,cz,r){const s=W.scene,gp={cx,cz,r,mode:0};W.gp=gp;
 const fieldM=new T.MeshBasicMaterial({color:GP_MODES[0].col,transparent:true,opacity:.13,depthWrite:false}),ringM=new T.MeshBasicMaterial({color:GP_MODES[0].col,transparent:true,opacity:.75,depthWrite:false});
 const disc=mesh(new T.CircleGeometry(r,48),fieldM,cx,.02,cz,s);disc.rotation.x=-PI/2;disc.renderOrder=1;const rim=mesh(new T.RingGeometry(r-.18,r,64),ringM,cx,.03,cz,s);rim.rotation.x=-PI/2;rim.renderOrder=1;gp.fieldM=fieldM;gp.ringM=ringM;
 const sg=label('Gravity Playground',{border:'#7dffd2',h:.55});sg.position.set(cx-r+.6,3.2,cz+r-1.2);s.add(sg);
 // the dial
 const dx=cx-4.2,dz=cz+3;const ped=new T.Group();ped.position.set(dx,0,dz);s.add(ped);mesh(new T.CylinderGeometry(.45,.55,1.1,12),mat(0x2a1f66),0,.55,0,ped);
 const face=mesh(new T.CylinderGeometry(.42,.42,.08,24),mat(0x3a3f58),0,1.14,0,ped);const knob=new T.Group();knob.position.set(0,1.2,0);ped.add(knob);
 mesh(new T.BoxGeometry(.1,.08,.4),TM({color:0xffd76a,emissive:0xffd76a,emissiveIntensity:.4}),0,0,.14,knob);
 GP_MODES.forEach((m,i)=>{const a=(i-1)*.9;mesh(new T.SphereGeometry(.06,8,6),new T.MeshBasicMaterial({color:m.col}),Math.sin(a)*.34,1.2,Math.cos(a)*.34,ped);});
 W.circles.push({x:dx,z:dz,r:.55,top:9});gp.knob=knob;gp.dial={x:dx,z:dz};
 let dl=label(GP_MODES[0].label,{border:'#7dffd2',h:.36});dl.position.set(dx,2.1,dz);s.add(dl);gp.setLabel=()=>{s.remove(dl);dl=label(GP_MODES[gp.mode].label,{border:'#'+GP_MODES[gp.mode].col.toString(16).padStart(6,'0'),h:.36});dl.position.set(dx,2.1,dz);s.add(dl);};
 W.items.push({id:'dial',x:dx,z:dz,size:.55,reach:1.5,cue:true,top:2.6,label:()=>`Turn the gravity dial (now ${GP_MODES[gp.mode].name}; next ${GP_MODES[(gp.mode+1)%3].name})`,ok:()=>true,act:()=>setGravityMode(W,(gp.mode+1)%3)});
 // drop platform with walkable stairs (0.35 m steps work in any gravity) and an impact pad below its far edge
 const px=cx+3.6,pz=cz-1.6,pw=2.8,ph=3.5,stepM=TM({color:0x8a8fa8,flatShading:true});
 solid(W,pw,ph,pw,mat(0x6a6f88),px,pz);for(let k=0;k<9;k++){const top=ph-.35*(k+1),x=px-pw/2-.25-k*.5;solid(W,.5,top,1.6,stepM,x,pz);}
 const rail=mat(0xffd76a);mesh(new T.BoxGeometry(pw,.08,.08),rail,px,ph+.9,pz-pw/2+.04,s);mesh(new T.BoxGeometry(pw,.08,.08),rail,px,ph+.9,pz+pw/2-.04,s);
 mesh(new T.BoxGeometry(1.8,.1,2.6),TM({color:0x9aa3c2}),px+pw/2+1.1,.05,pz,s);
 const pl=label('Drop platform 3.5 m',{border:'#ffd76a',h:.36});pl.position.set(px,ph+1.6,pz);s.add(pl);
 mesh(new T.BoxGeometry(.12,.03,pw),new T.MeshBasicMaterial({color:0xffd76a}),px+pw/2-.08,ph+.02,pz,s);const ip=label('Impact pad ↓ (drop from the edge)',{border:'#ffd76a',h:.32});ip.position.set(px+pw/2+1.1,1.4,pz);s.add(ip);
 // apple crate and ball bin (free, unlimited)
 const crate=new T.Group();crate.position.set(cx-1.6,0,cz-4.4);s.add(crate);mesh(new T.BoxGeometry(1,.6,.7),mat(0x8a5a2a),0,.3,0,crate);
 for(let i=0;i<5;i++)mesh(new T.SphereGeometry(.13,10,8),TM({color:0xd8343c}),-.32+i*.16,.66,(i%2)*.15-.07,crate);W.circles.push({x:cx-1.6,z:cz-4.4,r:.6,top:9});
 W.items.push({id:'apples',x:cx-1.6,z:cz-4.4,size:.6,reach:1.4,cue:true,top:1.6,label:()=>'Take an apple (free, as many as you like)',ok:()=>true,act:()=>{const pr=addProp(W,'apple',P.x,P.y+1.25,P.z);pickUp(pr);trimProps(W,'apple',7);}});
 const bin=new T.Group();bin.position.set(cx-4.3,0,cz-1.4);s.add(bin);mesh(new T.CylinderGeometry(.45,.4,.7,16),mat(0x2a6ab8),0,.35,0,bin);mesh(new T.SphereGeometry(.18,12,10),mat(0x2f8fff),0,.72,0,bin);W.circles.push({x:cx-4.3,z:cz-1.4,r:.5,top:9});
 W.items.push({id:'balls',x:cx-4.3,z:cz-1.4,size:.5,reach:1.4,cue:true,top:1.6,label:()=>'Take a rubber ball (free)',ok:()=>true,act:()=>{const pr=addProp(W,'ball',P.x,P.y+1.25,P.z);pickUp(pr);trimProps(W,'ball',4);}});
 // a scale that shows weight (in newtons) for the gravity the dial is set to
 const sx=cx-1.2,sz=cz+3.6;mesh(new T.BoxGeometry(1.3,.12,1.3),TM({color:0xcfd3e6}),sx,.06,sz,s);W.boxes.push({x0:sx-.65,x1:sx+.65,z0:sz-.65,z1:sz+.65,y0:0,top:.12});
 const sc=document.createElement('canvas');sc.width=384;sc.height=160;const stx=new T.CanvasTexture(sc);stx.colorSpace=T.SRGBColorSpace;
 const bd=new T.Group();bd.position.set(sx,0,sz-1.05);s.add(bd);mesh(new T.CylinderGeometry(.05,.05,1.6,6),mat(0x5a5f78),0,.8,0,bd);mesh(new T.PlaneGeometry(1.5,.62),new T.MeshBasicMaterial({map:stx}),0,1.9,.02,bd);mesh(new T.BoxGeometry(1.6,.7,.04),mat(0x2a1f66),0,1.9,-.01,bd);
 gp.scale={x:sx,z:sz,c:sc,tex:stx,last:''};W.items.push({id:'scale',x:sx,z:sz,size:.65,reach:1.3,cue:true,top:1.4,accepts:p=>p.kind!=='rock',needsHeld:true,label:()=>`Put the ${propName(HELD)} on the scale`,ok:()=>true,act:()=>{const pr=HELD;HELD=null;pr.held=false;pr.x=sx;pr.z=sz;pr.y=.14;pr.h0=.14;pr.vy=0;pr.state='fall';pr.g.position.set(sx,.14,sz);SFX.drop();}});
 // the press: squeezing (pressure) is what crushes, whatever the gravity
 const qx=cx+3.4,qz=cz+3.3;const pr={x:qx,z:qz,force:0,state:'ready',t:0,crushed:false};gp.press=pr;
 solid(W,1.6,.9,1.2,mat(0x3a3f58),qx,qz);for(const sxx of[-.7,.7])mesh(new T.BoxGeometry(.14,3.3,.14),mat(0x5a5f78),qx+sxx,1.65,qz,s);mesh(new T.BoxGeometry(1.6,.2,.4),mat(0x5a5f78),qx,3.3,qz,s);
 const ram=new T.Group();ram.position.set(qx,2.6,qz);s.add(ram);mesh(new T.CylinderGeometry(.08,.08,.8,8),mat(0x9aa3c2),0,.45,0,ram);mesh(new T.BoxGeometry(1,.14,.8),TM({color:0xff7fbf}),0,0,0,ram);pr.ram=ram;
 pr.apple=makeApple();pr.apple.position.set(qx,.9,qz);s.add(pr.apple);
 const ql=label('Squeeze Press',{border:'#ff7fbf',h:.42});ql.position.set(qx,4,qz);s.add(ql);
 const FORCES=['Gentle','Firm','Crushing'];pr.FORCES=FORCES;
 const kx=qx-1.55,kz=qz+.2;mesh(new T.CylinderGeometry(.3,.35,.95,12),mat(0x2a1f66),kx,.47,kz,s);const pk=DYN(mesh(new T.CylinderGeometry(.22,.22,.12,16),TM({color:0xffd76a,emissive:0xffd76a,emissiveIntensity:.35}),kx,1,kz,s));pr.knob=pk;W.circles.push({x:kx,z:kz,r:.35,top:9});
 W.items.push({id:'press-force',x:kx,z:kz,size:.35,reach:1.2,cue:true,top:2,label:()=>`Set the press force (now ${FORCES[pr.force]}; next ${FORCES[(pr.force+1)%3]})`,ok:()=>pr.state==='ready'||pr.state==='done',act:()=>{pr.force=(pr.force+1)%3;pk.rotation.y=pr.force*1.2;SFX.release();}});
 const hx=qx+1.55,hz=qz+.2;mesh(new T.CylinderGeometry(.3,.35,.95,12),mat(0x2a1f66),hx,.47,hz,s);const hb=DYN(mesh(new T.CylinderGeometry(.24,.24,.14,16),TM({color:0xff5a6a,emissive:0xff5a6a,emissiveIntensity:.5}),hx,1,hz,s));W.circles.push({x:hx,z:hz,r:.35,top:9});pr.btn=hb;
 W.items.push({id:'press-go',x:hx,z:hz,size:.35,reach:1.2,cue:true,top:2,label:()=>pr.state==='ready'?`Press! (${FORCES[pr.force]} force)`:pr.state==='done'?(pr.crushed||pr.bruised?'Load a fresh apple':`Press again (${FORCES[pr.force]} force)`):'Pressing…',
  ok:()=>pr.state==='ready'||pr.state==='done',act:()=>pressGo(W)});
 // the optional "why" sign
 const wx=cx-4.6,wz=cz+.8;mesh(new T.CylinderGeometry(.07,.07,1.6,6),mat(0x5a5f78),wx,.8,wz,s);const wl=label('Why? (optional)',{border:'#9ad7ff',h:.4});wl.position.set(wx,1.9,wz);s.add(wl);W.circles.push({x:wx,z:wz,r:.12,top:9});
 W.items.push({id:'gp-why',x:wx,z:wz,size:.15,reach:1.3,cue:true,top:2.4,label:()=>'Read about gravity, weight and crushing (optional)',ok:()=>true,act:()=>showGravityWhy(W)});
 bake(ped,[knob]);bake(crate);bake(bin);bake(ram);
 drawScale(W);}
function trimProps(W,kind,max){const ps=W.props.filter(p=>p.kind===kind&&!p.held);while(ps.length>max){removeProp(ps.shift());}}
function setGravityMode(W,m){const gp=W.gp;gp.mode=m;const c=GP_MODES[m].col;gp.fieldM.color.setHex(c);gp.ringM.color.setHex(c);gp.knob.rotation.y=-(m-1)*.9;gp.setLabel();SFX.release();
 gp.changed=(gp.changed||0)+1;toast(`Gravity field: ${GP_MODES[m].label}.`,3200);setLoc();drawScale(W);}
function drawScale(W){const gp=W.gp;if(!gp)return;const S=gp.scale,g=S.c.getContext('2d');let on=W.props.filter(p=>!p.held&&p.state==='rest'&&Math.abs(p.x-S.x)<.66&&Math.abs(p.z-S.z)<.66);
 const m=GP_MODES[gp.mode],txt=on.length?on.map(p=>`${propName(p)} ${p.kind==='apple'?'0.2':'0.3'} kg`).join(' + '):'';const mass=on.reduce((a,p)=>a+(p.kind==='apple'?.2:.3),0),N=mass*m.real;
 const key=txt+m.k;if(key===S.last)return;if(on.length)learnAct('weigh');S.last=key;g.fillStyle='#120b33';g.fillRect(0,0,384,160);g.fillStyle='#cfc3ff';g.font='700 24px system-ui';g.textAlign='left';g.fillText(`Scale · ${m.name} gravity`,16,34);
 g.fillStyle='#ffffff';g.font='800 46px system-ui';g.fillText(on.length?`${N.toFixed(2)} N`:'— N',16,92);g.fillStyle='#cfc3ff';g.font='600 20px system-ui';g.fillText(on.length?`weight of ${txt}`:'put something on the scale',16,132);S.tex.needsUpdate=true;S.reading=on.length?+N.toFixed(2):null;}
function pressGo(W){const pr=W.gp.press;if(pr.state==='done'&&(pr.crushed||pr.bruised)){pr.state='reload';pr.t=0;return;}if(pr.state!=='ready'&&pr.state!=='done')return;pr.state='down';pr.t=0;SFX.lever();pr.btn.position.y=.94;setTimeout(()=>pr.btn.position.y=1,180);}
function stepPress(W,dt){const pr=W.gp&&W.gp.press;if(!pr)return;const a=pr.apple.userData.body,top=.9+.36;
 if(pr.state==='down'){pr.t+=dt;const k=ease(clamp(pr.t/.7,0,1));pr.ram.position.y=lerp(2.6,top+.07,k);if(k>=1){pr.state='squeeze';pr.t=0;}}
 else if(pr.state==='squeeze'){pr.t+=dt;const goal=[.86,.6,.2][pr.force],k=ease(clamp(pr.t/.6,0,1)),sy=lerp(1,goal,k);a.scale.set(1+(1-sy)*.7,sy,1+(1-sy)*.7);pr.ram.position.y=.9+.36*sy+.07;
  if(k>=1){pr.state='up';pr.t=0;if(pr.force===2){pr.crushed=true;SFX.splat();const j=glow(0xd8ff7a,2,.8);j.position.set(pr.x,1.05,pr.z);W.scene.add(j);W.fx.push({g:j,t:0});}else if(pr.force===1){pr.bruised=true;a.parent.userData.bruise.visible=true;SFX.thunk();}else SFX.boing();
   W.pressLast=['gentle','firm','crushing'][pr.force];toast(['Gentle squeeze: the apple springs back, unharmed.','Firm squeeze: a dent and a bruise.','Crushing squeeze: SPLAT! Flattened.'][pr.force],3600);}}
 else if(pr.state==='up'){pr.t+=dt;const k=ease(clamp(pr.t/.7,0,1));pr.ram.position.y=lerp(pr.ram.position.y,2.6,k);const rest=pr.crushed?.2:pr.bruised?.86:1;const sy=lerp(a.scale.y,rest,Math.min(1,dt*6));a.scale.set(1+(1-sy)*.7,sy,1+(1-sy)*.7);if(k>=1){pr.state='done';pr.presses=(pr.presses||0)+1;}}
 else if(pr.state==='reload'){pr.t+=dt;if(pr.t<.05){a.scale.set(1,1,1);a.parent.userData.bruise.visible=false;pr.apple.position.y=2.4;}const k=clamp(pr.t/.5,0,1);pr.apple.position.y=lerp(2.4,.9,k*k);if(k>=1){pr.crushed=pr.bruised=false;pr.state='ready';SFX.drop();}}}
function showGravityWhy(W){cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Gravity, weight and crushing</h2>
 <p>Gravity changes how hard things are pulled down: their <b>weight</b>. A 0.2 kg apple weighs about 0.32 N on the Moon, 2 N on Earth and 6 N at 3× Earth. Even 6 N is a gentle push, so an apple just sitting there is never crushed by gravity alone.</p>
 <p>What breaks an apple is a big force on a small area, either a <b>hard stop</b> (hitting the ground fast) or a strong <b>squeeze</b> like the press. Stronger gravity makes things fall faster, so they hit harder.</p>
 <details><summary>Model vs reality</summary><p class="model">The dial's Moon and Earth settings use the real ratio (1.62 vs 9.81 m/s²). "3× Earth" is a game setting: no planet or moon has a surface you could stand on with that gravity.</p>
 <p class="model">The apple results use real-world impact speeds: under about 2.5 m/s it's fine, about 2.5–6 m/s bruises, 6–10 m/s splits, faster splats. These are rough cartoon thresholds; real apples vary. To keep play snappy, this game's falls run faster than real time.</p></details>
 <div class="row"><button class="act" data-c="close">OK</button></div>`);}

/* ---------- Moon rock expedition: three real kinds of lunar rock, and a Sample Lab bench ---------- */
const ROCKS={
 basalt:{name:'Mare basalt',col:'#4a4a54',obs:['Dark grey, almost black','Very fine grains, hard to see','Small round holes (vesicles) left by gas bubbles in lava'],
  origin:'Lava that erupted more than 3 billion years ago and flooded giant impact basins. It makes the dark "seas" (maria) you can see on the Moon from Earth.',where:'You found it on the dark lava plain.'},
 anorthosite:{name:'Highland anorthosite',col:'#d6d6de',obs:['Light grey to white','Made almost entirely of one mineral, plagioclase feldspar','Larger crystals that glint in the light'],
  origin:'Light crystals that floated to the top of an ocean of molten rock when the Moon was very young, more than 4 billion years ago. It makes the bright highlands.',where:'You found it in the bright highlands.'},
 breccia:{name:'Impact breccia',col:'#8c8a96',obs:['A patchwork of sharp, broken pieces','Light and dark fragments of different rocks','All welded together into one rock'],
  origin:'Made when meteorite impacts smashed older rocks and the heat and pressure fused the broken pieces back together. Breccias are very common on the Moon.',where:'You found it near the big crater\'s rim.'}};
const ROCK_SPOTS=[['b1','basalt',-16,-17],['b2','basalt',-11.5,-21.5],['b3','basalt',-14.5,-23.5],['a1','anorthosite',19.2,-7],['a2','anorthosite',12,-12],['a3','anorthosite',18.6,-16.6],['c1','breccia',-3.6,-6.4],['c2','breccia',-10,-12.3],['c3','breccia',-16.8,-3.4]];
function rockTex(type){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');let seed=type.length*977;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 if(type==='basalt'){g.fillStyle='#3e3e48';g.fillRect(0,0,64,64);for(let i=0;i<220;i++){g.fillStyle=rnd()<.5?'#34343c':'#55555f';g.fillRect(rnd()*64|0,rnd()*64|0,1,1);}for(let i=0;i<14;i++){g.fillStyle='#17171c';g.beginPath();g.arc(rnd()*64,rnd()*64,1+rnd()*2.2,0,TAU);g.fill();}}
 else if(type==='anorthosite'){g.fillStyle='#cfcfd8';g.fillRect(0,0,64,64);for(let i=0;i<40;i++){g.fillStyle=rnd()<.6?'#f4f4fa':'#a8a8b4';g.fillRect(rnd()*64|0,rnd()*64|0,2+rnd()*5|0,1+rnd()*3|0);}for(let i=0;i<30;i++){g.fillStyle='#ffffff';g.fillRect(rnd()*64|0,rnd()*64|0,1,1);}}
 else{g.fillStyle='#7c7a86';g.fillRect(0,0,64,64);for(let i=0;i<22;i++){g.fillStyle=['#2f2f38','#c9c9d2','#5a5864','#a6a2b0'][i%4];g.beginPath();const x=rnd()*64,y=rnd()*64,s=3+rnd()*8;g.moveTo(x,y);g.lineTo(x+s,y+rnd()*s*.6);g.lineTo(x+rnd()*s*.5,y+s);g.closePath();g.fill();}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const ROCK_TEX={};function rockMesh(type,seedN){const geo=new T.IcosahedronGeometry(.26,1),p=geo.attributes.position;let s=seedN*7919+13;
 for(let i=0;i<p.count;i++){s=(s*16807)%2147483647;const k=.82+(s/2147483647)*.36;p.setXYZ(i,p.getX(i)*k*1.15,p.getY(i)*k*.8,p.getZ(i)*k);}geo.computeVertexNormals();
 if(!ROCK_TEX[type])ROCK_TEX[type]=rockTex(type);const g=new T.Group(),b=new T.Group();g.add(b);mesh(geo,TM({map:ROCK_TEX[type],flatShading:true}),0,.2,0,b);g.userData={body:b};return g;}
function buildRocks(W){const s=W.scene;
 // the dark lava plain (mare) and the bright highlands, so where a rock sits is a clue
 const mare=mesh(new T.CircleGeometry(6.6,40),TM({color:0x5a5966}),-14,.013,-19.5,s);mare.rotation.x=-PI/2;
 const hi=mesh(new T.CircleGeometry(6,40),TM({color:0xc4c3d0}),16,.013,-12,s);hi.rotation.x=-PI/2;
 const got=SAVE.moon.rocks;ROCK_SPOTS.forEach(([id,type,x,z],i)=>{if(got.includes(id))return;addProp(W,'rock',x,0,z,{mesh:rockMesh(type,i+1),rtype:type,rid:id});});
 // Sample Lab bench
 const bx=4.6,bz=8.2;solid(W,2.6,.9,1.1,mat(0x2a1f66),bx,bz);mesh(new T.BoxGeometry(2.7,.08,1.2),mat(0x9aa3c2),bx,.94,bz,s);
 mesh(new T.CylinderGeometry(.04,.04,1.3,6),mat(0x9aa3c2),bx-.9,1.6,bz-.4,s);const lens=mesh(new T.TorusGeometry(.32,.05,8,24),TM({color:0xffd76a,emissive:0xffd76a,emissiveIntensity:.3}),bx-.55,2.25,bz-.4,s);lens.rotation.x=-.4;
 const lamp=glow(0xbfe6ff,2.4,.35);lamp.position.set(bx,1.9,bz);s.add(lamp);
 const sl=label('Sample Lab',{border:'#ffd76a',h:.5});sl.position.set(bx,3.1,bz);s.add(sl);
 const slots={basalt:-.8,anorthosite:0,breccia:.8},rack={};W.lab={x:bx,z:bz,rack,shown:null,lamp};
 for(const [k,ox] of Object.entries(slots)){mesh(new T.CylinderGeometry(.16,.18,.08,10),mat(0x5a5f78),bx+ox,.98,bz+.35,s);}
 const showRack=type=>{if(rack[type])return;const m=rockMesh(type,ROCK_SPOTS.findIndex(r=>r[1]===type)+1);m.scale.setScalar(.7);m.position.set(bx+slots[type],.9,bz+.35);s.add(m);rack[type]=m;};
 for(const id of got){const sp=ROCK_SPOTS.find(r=>r[0]===id);if(sp)showRack(sp[1]);}W.lab.showRack=showRack;
 W.items.push({id:'bench',x:bx,z:bz,size:1.35,reach:1.3,cue:true,top:3.4,accepts:p=>p.kind==='rock',label:()=>HELD?'Put the rock under the Sample Lab magnifier':'Sample Lab: look at your rock collection',ok:()=>true,act:()=>HELD?inspectRock(W):showRockLog()});}
function inspectRock(W){const pr=HELD;if(!pr||pr.kind!=='rock')return;HELD=null;const L=W.lab,type=pr.rtype,R=ROCKS[type];removeProp(pr);
 const first=!SAVE.moon.rocks.some(id=>(ROCK_SPOTS.find(r=>r[0]===id)||[])[1]===type);if(!SAVE.moon.rocks.includes(pr.rid))SAVE.moon.rocks.push(pr.rid);
 let dust=first?15:5;const types=new Set(SAVE.moon.rocks.map(id=>(ROCK_SPOTS.find(r=>r[0]===id)||[])[1]));const allNow=first&&types.size===3;if(allNow)dust+=30;SAVE.dust+=dust;$('#dust').textContent=SAVE.dust;persist();L.showRack(type);SFX.crystal();setLoc();
 if(L.shown)W.scene.remove(L.shown);const big=rockMesh(type,ROCK_SPOTS.findIndex(r=>r[0]===pr.rid)+1);big.scale.setScalar(3.2);big.position.set(L.x,1.45,L.z);W.scene.add(big);L.shown=big;L.spin=0;W.lastRock=type;
 const rest=['basalt','anorthosite','breccia'].filter(t=>!types.has(t));const next=rest.length?`There are other kinds out there. ${rest.includes('basalt')?'Try the dark plain. ':''}${rest.includes('anorthosite')?'Try the bright highlands. ':''}${rest.includes('breccia')?'Try around the big crater. ':''}`:'You have all three kinds Apollo astronauts brought home!';
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>${esc(R.name)} ×20</h2><p><b>What you see:</b></p><ul>${R.obs.map(o=>`<li>${esc(o)}</li>`).join('')}</ul><p>${esc(R.where)}</p>
 <details><summary>Where it came from</summary><p>${esc(R.origin)}</p><p class="model">A game model of the rock type, not a real sample. Apollo astronauts brought 382 kg of real Moon rock and soil back to Earth, including all three of these kinds.</p></details>
 <p class="reward">${first?`New kind for your collection! +${dust} ✦`:`Another sample for your collection. +${dust} ✦`}${allNow?' All three kinds: Rock Hound!':''}</p><p class="model">${esc(next)}</p><div class="row"><button class="act" data-c="close">Keep exploring</button></div>`);}
function showRockLog(){const have=new Set(SAVE.moon.rocks.map(id=>(ROCK_SPOTS.find(r=>r[0]===id)||[])[1]));
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Rock collection ${have.size}/3 kinds</h2>${['basalt','anorthosite','breccia'].map(t=>`<p>${have.has(t)?'◆ '+esc(ROCKS[t].name)+` <span class="proto">${SAVE.moon.rocks.filter(id=>(ROCK_SPOTS.find(r=>r[0]===id)||[])[1]===t).length} found</span>`:'◇ ??? (not found yet)'}</p>`).join('')}
 <p class="model">Rock samples lie on the ground around the Moon Base. Pick one up and carry it here.</p>${have.size>=2?`<p><b>Compare two kinds side by side:</b></p><div class="row cmp">${rockPairs(have).map(([a,b])=>`<button class="act alt" data-cmp="${a},${b}">${esc(ROCKS[a].name.split(' ').pop())} ⟷ ${esc(ROCKS[b].name.split(' ').pop())}</button>`).join('')}</div>`:''}<div class="row"><button class="act" data-c="close">OK</button></div>`);}
function rockPairs(have){const k=['basalt','anorthosite','breccia'].filter(t=>have.has(t)),out=[];for(let i=0;i<k.length;i++)for(let j=i+1;j<k.length;j++)out.push([k[i],k[j]]);return out;}
// both kinds magnified on the bench, and their observations next to each other (the single-rock view is unchanged)
function compareRocks(W,a,b){const L=W.lab;if(!L||!ROCKS[a]||!ROCKS[b])return;const have=new Set(SAVE.moon.rocks.map(id=>(ROCK_SPOTS.find(r=>r[0]===id)||[])[1]));if(!have.has(a)||!have.has(b))return;
 if(L.shown)W.scene.remove(L.shown);const g=new T.Group();g.userData.pair=true;[a,b].forEach((t,i)=>{const m=rockMesh(t,ROCK_SPOTS.findIndex(r=>r[1]===t)+1);m.scale.setScalar(2.2);m.position.set(L.x+(i?.62:-.62),1.4,L.z);g.add(m);});W.scene.add(g);L.shown=g;W.lastCompare=a+','+b;
 const col=t=>`<div class="cmpcol"><h3><span class="sw" style="background:${ROCKS[t].col}"></span>${esc(ROCKS[t].name)}</h3><ul>${ROCKS[t].obs.map(o=>`<li>${esc(o)}</li>`).join('')}</ul></div>`;
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Side by side ×14</h2><p class="model">Left on the bench: ${esc(ROCKS[a].name)}. Right: ${esc(ROCKS[b].name)}.</p><div class="cmpgrid">${col(a)}${col(b)}</div>
 <details><summary>Where each came from</summary><p><b>${esc(ROCKS[a].name)}:</b> ${esc(ROCKS[a].origin)}</p><p><b>${esc(ROCKS[b].name)}:</b> ${esc(ROCKS[b].origin)}</p></details>
 <p class="model">Game models of the rock types, not real samples.</p><div class="row"><button class="act alt" data-log="1">Collection</button><button class="act" data-c="close">Keep exploring</button></div>`);}

/* ---------- footprints: the captain's boots leave prints in the regolith, and they stay ---------- */
function printTex(){const c=document.createElement('canvas');c.width=32;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(30,28,40,.55)';rrect(g,4,2,24,60,11);g.fill();
 g.fillStyle='rgba(15,14,22,.6)';for(let y=8;y<58;y+=6)g.fillRect(6,y,20,2.2);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const PRINT_TEX=printTex(),PRINT_GEO=new T.PlaneGeometry(.22,.42);PRINT_GEO.rotateX(-PI/2);
function printMesh(n){const im=new T.InstancedMesh(PRINT_GEO,new T.MeshBasicMaterial({map:PRINT_TEX,transparent:true,depthWrite:false}),n);im.count=0;im.renderOrder=1;im.frustumCulled=false;return im;}
function buildFootprints(W){W.prints=printMesh(220);W.scene.add(W.prints);W.printN=0;W.printLast=null;W.printSide=1;}
function stampPrint(im,i,x,z,f){const m4=new T.Matrix4().makeRotationY(f);m4.setPosition(x,.018,z);im.setMatrixAt(i,m4);im.instanceMatrix.needsUpdate=true;}
function stepFootprints(W){if(!W.prints||!P.ground||P.y>.05)return;const l=W.printLast;if(l&&Math.hypot(P.x-l.x,P.z-l.z)<.55)return;W.printLast={x:P.x,z:P.z};W.printSide*=-1;
 const ox=Math.cos(P.f)*.16*W.printSide,oz=-Math.sin(P.f)*.16*W.printSide,i=W.printN%220;stampPrint(W.prints,i,P.x+ox,P.z+oz,P.f);W.printN++;W.prints.count=Math.min(220,W.printN);}

/* ---------- Apollo Evidence Trail (recreations of evidence from several Apollo missions) ---------- */
const CLUES=['prints','flag','camera','lro'];
function buildApollo(W){const s=W.scene,A={};W.apollo=A;
 // a recreated astronaut bootprint trail
 const pts=[[-11.6,9.2],[-13,9.7],[-14.5,10.4],[-16,11],[-17.4,11.5],[-18.6,11.4],[-18.8,10.0],[-18.4,12.6],[-17.4,13.6]];const trail=printMesh(80);let n=0;
 for(let i=0;i<pts.length-1;i++){const [x0,z0]=pts[i],[x1,z1]=pts[i+1],L=Math.hypot(x1-x0,z1-z0),f=Math.atan2(x1-x0,z1-z0),steps=Math.floor(L/.62);
  for(let k=0;k<steps;k++){const t=k/steps,side=n%2?1:-1;stampPrint(trail,n,lerp(x0,x1,t)+Math.cos(f)*.15*side,lerp(z0,z1,t)-Math.sin(f)*.15*side,f);n++;}}trail.count=n;s.add(trail);A.trailPts=pts;
 // entrance board (all explanations live here, unlocked by what you've tried)
 const bx=-10.6,bz=7.2;const bd=new T.Group();bd.position.set(bx,0,bz);bd.rotation.y=-.5;s.add(bd);for(const sx of[-.7,.7])mesh(new T.CylinderGeometry(.05,.05,1.9,6),mat(0x5a5f78),sx,.95,0,bd);
 mesh(new T.BoxGeometry(1.7,1,.06),mat(0x1d1450),0,1.6,0,bd);W.circles.push({x:bx,z:bz,r:.4,top:9});
 const el=label('Apollo Evidence Trail',{border:'#ffd76a',h:.5});el.position.set(bx,2.7,bz);s.add(el);const el2=label('recreations, several missions',{border:'#9aa3c2',h:.3});el2.position.set(bx,2.25,bz);s.add(el2);
 W.items.push({id:'evidence',x:bx,z:bz,size:.5,reach:1.4,cue:true,top:3.1,label:()=>`Read the Evidence board (${SAVE.moon.clues.length}/4 clues found)`,ok:()=>true,act:()=>showEvidence()});
 // the Apollo 11 landing area (recreation): descent stage, laser reflector, seismometer, plaque
 const lx=-21.6,lz=10.6,lm=new T.Group();lm.position.set(lx,0,lz);s.add(lm);const gold=TM({color:0xd9a441,flatShading:true}),foil=TM({color:0xb8862f});
 mesh(new T.CylinderGeometry(1.5,1.5,1.3,8),gold,0,1.55,0,lm);mesh(new T.CylinderGeometry(1.2,1.5,.25,8),foil,0,2.32,0,lm);
 for(let i=0;i<4;i++){const a=i/4*TAU+PI/4,leg=mesh(new T.CylinderGeometry(.06,.06,2.1,6),mat(0x9aa3c2),Math.cos(a)*1.85,.95,Math.sin(a)*1.85,lm);leg.rotation.z=Math.cos(a)*.45;leg.rotation.x=-Math.sin(a)*.45;
  mesh(new T.CylinderGeometry(.32,.36,.06,12),mat(0xcfd3e6),Math.cos(a)*2.3,.04,Math.sin(a)*2.3,lm);}
 for(const sz of[-.25,.25])mesh(new T.BoxGeometry(.05,1.6,.05),mat(0x9aa3c2),1.62,1.2,sz,lm);for(let k=0;k<5;k++)mesh(new T.BoxGeometry(.04,.04,.5),mat(0x9aa3c2),1.62,.5+k*.3,0,lm);
 const pc=document.createElement('canvas');pc.width=256;pc.height=128;const pg=pc.getContext('2d');pg.fillStyle='#c9ccd6';pg.fillRect(0,0,256,128);pg.fillStyle='#222';pg.font='700 13px Georgia,serif';pg.textAlign='center';
 ['HERE MEN FROM THE PLANET EARTH','FIRST SET FOOT UPON THE MOON','JULY 1969, A.D.','WE CAME IN PEACE FOR ALL MANKIND'].forEach((l,i)=>pg.fillText(l,128,30+i*24));const ptx=new T.CanvasTexture(pc);ptx.colorSpace=T.SRGBColorSpace;
 const plq=mesh(new T.PlaneGeometry(.7,.35),new T.MeshBasicMaterial({map:ptx}),1.66,1.5,.42,lm);plq.rotation.y=PI/2;
 W.circles.push({x:lx,z:lz,r:2.4,top:9});
 W.items.push({id:'plaque',x:lx,z:lz,size:2.4,reach:1.4,cue:true,top:3.4,label:()=>'Read the plaque (replica) on the lander\'s leg',ok:()=>true,act:()=>showPlaque()});
 const lr=new T.Group();lr.position.set(-19.4,0,14.4);s.add(lr);mesh(new T.BoxGeometry(.7,.06,.5),mat(0x5a5f78),0,.35,0,lr).rotation.x=-.5;for(let i=0;i<6;i++)mesh(new T.CircleGeometry(.07,8),new T.MeshBasicMaterial({color:0x9ad7ff}),-.22+(i%3)*.22,.42,(i<3?-.08:.08),lr).rotation.x=-PI/2-.5;
 mesh(new T.CylinderGeometry(.03,.03,.35,6),mat(0x9aa3c2),0,.17,0,lr);
 const ps=new T.Group();ps.position.set(-19.6,0,7.2);s.add(ps);mesh(new T.CylinderGeometry(.22,.26,.45,8),mat(0xd9a441),0,.25,0,ps);for(const sx of[-.6,.6])mesh(new T.BoxGeometry(.7,.03,.4),mat(0x2b4a9a),sx,.42,0,ps);
 bake(lm);bake(lr);bake(ps);
 const al=label('Apollo 11 landing area (recreation)',{border:'#ffd76a',h:.38});al.position.set(lx,4.1,lz);s.add(al);
 // the flag: twist the pole, slide the top rod
 const fx=-16.6,fz=14.2,FL={x:fx,z:fz,amp:0,t:0,rod:1,twists:0};A.flag=FL;const fg=new T.Group();fg.position.set(fx,0,fz);fg.rotation.y=-.5;s.add(fg);FL.g=fg;
 mesh(new T.CylinderGeometry(.03,.03,2.5,8),mat(0xe6e6ee),0,1.25,0,fg);const rod=mesh(new T.CylinderGeometry(.02,.02,1.2,6),mat(0xe6e6ee),.6,2.45,0,fg);rod.rotation.z=PI/2;FL.rodMesh=rod;
 const fc=document.createElement('canvas');fc.width=96;fc.height=64;const fgc=fc.getContext('2d');for(let i=0;i<13;i++){fgc.fillStyle=i%2?'#ffffff':'#c8202e';fgc.fillRect(0,i*64/13,96,64/13+.5);}fgc.fillStyle='#22336b';fgc.fillRect(0,0,40,64*7/13);fgc.fillStyle='#fff';for(let r=0;r<5;r++)for(let c=0;c<6;c++)fgc.fillRect(3+c*6.2,3+r*6.4,1.6,1.6);
 const ftx=new T.CanvasTexture(fc);ftx.colorSpace=T.SRGBColorSpace;const fgeo=new T.PlaneGeometry(1.2,.8,12,8);fgeo.translate(.6,-.4,0);const flag=mesh(fgeo,TM({map:ftx,side:T.DoubleSide}),0,2.45,0,fg);FL.geo=fgeo;FL.base=Float32Array.from(fgeo.attributes.position.array);FL.mesh=flag;
 W.circles.push({x:fx,z:fz,r:.15,top:9});
 W.items.push({id:'flag',x:fx,z:fz,size:.2,reach:1.4,cue:true,top:3.2,label:()=>'Twist the flagpole into the ground',ok:()=>true,act:()=>{FL.amp=.22;FL.t=0;FL.twists++;fg.rotation.y+=.25;SFX.lever();if(FL.twists===1)setTimeout(()=>toast('It keeps swinging back and forth for a long time, yet there is no wind here at all.',5200),1200);clue('flag');}});
 const cx=-16.6,cz=16.4;mesh(new T.BoxGeometry(.5,.7,.4),mat(0x2a1f66),cx,.35,cz,s);const crank=DYN(mesh(new T.TorusGeometry(.14,.03,6,14),mat(0xffd76a),cx,.85,cz,s));W.circles.push({x:cx,z:cz,r:.35,top:9});FL.crank=crank;
 W.items.push({id:'flag-rod',x:cx,z:cz,size:.35,reach:1.2,cue:true,top:1.8,label:()=>FL.rod?'Pull the flag\'s top rod in':'Push the flag\'s top rod back out',ok:()=>true,act:()=>{FL.rod=FL.rod?0:1;crank.rotation.y+=PI;SFX.release();FL.amp=Math.max(FL.amp,.06);}});
 // the camera: short vs long exposure
 const kx=-14.6,kz=6.2,cam3=new T.Group();cam3.position.set(kx,0,kz);cam3.rotation.y=Math.atan2(lx-kx,lz-kz);s.add(cam3);for(let i=0;i<3;i++){const a=i/3*TAU,l=mesh(new T.CylinderGeometry(.02,.02,1.3,5),mat(0x9aa3c2),Math.cos(a)*.22,.6,Math.sin(a)*.22,cam3);l.rotation.z=Math.cos(a)*.3;l.rotation.x=-Math.sin(a)*.3;}
 mesh(new T.BoxGeometry(.32,.28,.3),mat(0x22252e),0,1.3,0,cam3);const lensM=mesh(new T.CylinderGeometry(.08,.09,.18,12),mat(0x111318),0,1.3,.22,cam3);lensM.rotation.x=PI/2;
 const sc=document.createElement('canvas');sc.width=256;sc.height=160;const stx=new T.CanvasTexture(sc);stx.colorSpace=T.SRGBColorSpace;const scr=new T.Group();scr.position.set(kx-1.1,0,kz+.3);scr.rotation.y=-.9;s.add(scr);
 mesh(new T.CylinderGeometry(.04,.04,1.3,6),mat(0x5a5f78),0,.65,0,scr);mesh(new T.BoxGeometry(1.2,.8,.05),mat(0x2a1f66),0,1.55,-.03,scr);mesh(new T.PlaneGeometry(1.1,.69),new T.MeshBasicMaterial({map:stx}),0,1.55,.0,scr);
 bake(cam3);A.cam={exp:'short',c:sc,tex:stx,shots:0};drawPhoto(A.cam,null);W.circles.push({x:kx,z:kz,r:.4,top:9});
 const cl=label('Camera',{border:'#9ad7ff',h:.34});cl.position.set(kx,2.1,kz);s.add(cl);
 W.items.push({id:'camera',x:kx,z:kz,size:.35,reach:1.3,cue:true,top:2.5,label:()=>A.cam.exp==='short'?'Take a photo: short exposure (1/250 s, like Apollo surface photos)':'Take a photo: long exposure (10 s)',ok:()=>true,
  act:()=>{const e=A.cam.exp;drawPhoto(A.cam,e);A.cam.shots++;SFX.shutter();A.cam.last=e;A.cam.exp=e==='short'?'long':'short';
   toast(e==='short'?'Short exposure: the bright ground and lander look right, and the sky is black. The faint stars are too dim to show up.':'Long exposure: now faint stars appear, but the sunlit ground is washed out to white.',5600);if(A.cam.shots>=2)clue('camera');}});
 // the view from orbit (a labelled diagram, not a photograph)
 const ox=-23.4,oz=5.4,ob=new T.Group();ob.position.set(ox,0,oz);ob.rotation.y=PI/2-.3;s.add(ob);for(const sx of[-.9,.9])mesh(new T.CylinderGeometry(.05,.05,2,6),mat(0x5a5f78),sx,1,0,ob);
 const lc=document.createElement('canvas');lc.width=512;lc.height=340;drawLRO(lc);const ltx=new T.CanvasTexture(lc);ltx.colorSpace=T.SRGBColorSpace;mesh(new T.BoxGeometry(2.1,1.45,.05),mat(0x1d1450),0,1.75,-.03,ob);mesh(new T.PlaneGeometry(2,1.33),new T.MeshBasicMaterial({map:ltx}),0,1.75,.0,ob);
 A.lroCanvas=lc;W.circles.push({x:ox,z:oz,r:.5,top:9});const ol=label('View from orbit (diagram)',{border:'#9ad7ff',h:.34});ol.position.set(ox,2.85,oz);s.add(ol);
 W.items.push({id:'lro',x:ox,z:oz,size:.5,reach:1.6,cue:true,top:3.2,label:()=>'Look at the view from orbit (diagram based on NASA\'s LRO images)',ok:()=>true,act:()=>{showLRO(lc);clue('lro');}});}
function drawPhoto(C,exp){const g=C.c.getContext('2d'),w=256,h=160;g.fillStyle='#000';g.fillRect(0,0,w,h);
 if(!exp){g.fillStyle='#cfc3ff';g.font='700 18px system-ui';g.textAlign='center';g.fillText('No photo yet',w/2,h/2);C.tex.needsUpdate=true;return;}
 if(exp==='long'){let s=7;for(let i=0;i<140;i++){s=(s*16807)%2147483647;const x=s%w;s=(s*16807)%2147483647;const y=s%95;g.fillStyle=`rgba(255,255,255,${.4+((s>>3)%60)/100})`;g.fillRect(x,y,1.5,1.5);}}
 g.fillStyle=exp==='long'?'#ffffff':'#9c9aa8';g.fillRect(0,96,w,h-96);g.fillStyle=exp==='long'?'#fffbe6':'#d9a441';g.beginPath();g.moveTo(100,96);g.lineTo(156,96);g.lineTo(150,70);g.lineTo(106,70);g.closePath();g.fill();
 if(exp==='short'){g.fillStyle='#6a6874';g.fillRect(96,96,64,6);for(let i=0;i<9;i++){g.fillStyle='#7c7a88';g.fillRect(20+i*24,118+(i%3)*9,7,4);}}
 g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,w,22);g.fillStyle='#fff';g.font='600 13px system-ui';g.textAlign='left';g.fillText(exp==='short'?'Your photo · short exposure':'Your photo · long exposure',8,15);C.tex.needsUpdate=true;}
function drawLRO(c){const g=c.getContext('2d'),w=c.width,h=c.height;g.fillStyle='#5f5d66';g.fillRect(0,0,w,h);let s=5;for(let i=0;i<900;i++){s=(s*16807)%2147483647;g.fillStyle=s%3?'rgba(40,38,48,.25)':'rgba(140,138,150,.25)';g.fillRect(s%w,(s>>8)%h,2,2);}
 // Little West crater, about 60 m east of the lander
 g.strokeStyle='#3e3c46';g.lineWidth=5;g.beginPath();g.arc(390,175,46,0,TAU);g.stroke();g.fillStyle='#4c4a55';g.beginPath();g.arc(390,175,42,0,TAU);g.fill();
 // dark astronaut tracks (disturbed soil looks darker from orbit)
 g.strokeStyle='#2c2a33';g.lineWidth=4;g.beginPath();g.moveTo(190,180);g.lineTo(225,150);g.moveTo(190,180);g.lineTo(215,205);g.moveTo(190,180);g.quadraticCurveTo(280,190,346,178);g.stroke();
 g.fillStyle='#f4f2fa';g.beginPath();g.arc(190,180,9,0,TAU);g.fill();g.fillStyle='rgba(0,0,0,.6)';g.beginPath();g.ellipse(166,184,24,8,0,0,TAU);g.fill();
 g.fillStyle='#f4f2fa';g.fillRect(222,146,6,6);g.fillRect(212,203,6,6);
 g.fillStyle='#ffd76a';g.font='700 15px system-ui';g.textAlign='left';
 [['Lander (descent stage)',100,150],['Laser reflector',232,140],['Seismometer',222,228],['Astronaut tracks',255,206],['Little West crater',344,115]].forEach(([t,x,y])=>g.fillText(t,x,y));
 g.fillStyle='rgba(0,0,0,.6)';g.fillRect(0,h-42,w,42);g.fillStyle='#ffffff';g.font='700 14px system-ui';g.fillText('DIAGRAM, not a photograph · based on NASA LRO (LROC) images of the Apollo 11 site',10,h-24);
 g.font='600 12px system-ui';g.fillText('Image credit for the real photos: NASA/GSFC/Arizona State University',10,h-8);
 g.fillStyle='#fff';g.fillRect(w-110,20,80,4);g.font='600 12px system-ui';g.fillText('≈ 20 m',w-95,40);g.fillText('N ↑',20,30);}
function showLRO(c){cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>The landing site from orbit</h2><img src="${c.toDataURL('image/png')}" alt="Diagram of the Apollo 11 landing site seen from above: the lander's descent stage with its long shadow, the laser reflector and seismometer nearby, dark astronaut tracks, and a path to Little West crater about 60 metres east." style="width:100%;border-radius:10px">
 <p>NASA's Lunar Reconnaissance Orbiter photographed the Apollo 11 site from orbit, more than 40 years after the landing. The lander's descent stage, the experiments the crew left behind and the dark paths of their footprints are still there, including the walk to Little West crater.</p>
 <p class="model">This is a simplified <b>diagram</b> drawn for this game, not the photograph. The real images are by NASA/GSFC/Arizona State University (LROC): search "LROC Apollo 11 landing site" or see science.nasa.gov/resource/apollo-11-landing-site/.</p><div class="row"><button class="act" data-c="close">OK</button></div>`);}
function showPlaque(){cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>The plaque (replica)</h2><p style="font-family:Georgia,serif">HERE MEN FROM THE PLANET EARTH FIRST SET FOOT UPON THE MOON<br>JULY 1969, A.D.<br>WE CAME IN PEACE FOR ALL MANKIND</p>
 <p>On July 20, 1969, Neil Armstrong and Buzz Aldrin landed the lunar module <i>Eagle</i> in the Sea of Tranquility, while Michael Collins stayed in lunar orbit aboard <i>Columbia</i>. The real plaque is still on the descent stage left on the Moon.</p>
 <p class="model">This landing area is a recreation for the game, not an exact map of the real site.</p><div class="row"><button class="act" data-c="close">OK</button></div>`);}
function clue(k){if(SAVE.moon.clues.includes(k))return;SAVE.moon.clues.push(k);persist();setLoc();}
function showEvidence(){const has=k=>SAVE.moon.clues.includes(k);const sec=(k,claim,saw,why,hint)=>has(k)?`<details><summary>${esc(claim)}</summary><p><b>What you saw:</b> ${saw}</p><p>${why}</p></details>`:`<p class="model">◇ ${esc(hint)}</p>`;
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Apollo Evidence Trail</h2><p class="model">A recreation built from evidence across several Apollo missions, not an exact copy of one landing site. Some people doubt the Moon landings; here's what specific observations show, and why.</p>
 ${sec('prints','"Footprints need wet sand to keep their shape."','Your own bootprints stayed sharp in the dry dust, just like the recreated astronaut trail.','Moon dust (regolith) is made of sharp, jagged grains that lock together, so a print keeps its shape without water. With no wind or rain, prints can last a very long time, though tiny meteorite impacts slowly blur them over millions of years.','Clue: walk along the bootprint trail and look behind you.')}
 ${sec('flag','"The flag waves, so there must have been wind."','The flag swung for a long time after you twisted the pole, and drooped when you pulled its top rod in.','The flag had a rod along its top edge to hold it out. On Apollo 11 the rod didn\'t extend all the way, leaving ripples. The flag moved when the astronauts twisted the pole into the ground, and with no air to slow it, it kept swinging longer than it would on Earth.','Clue: try the flag and its top rod.')}
 ${sec('camera','"There are no stars in the photos."','With a short exposure the bright ground looked right and the stars vanished. With a long one the stars appeared but the ground washed out.','The surface in sunlight is very bright, so the astronauts\' cameras used short exposures. Faint stars need long exposures, which would wash out the bright scene. You can see the same thing taking a photo of a lit street at night.','Clue: take two photos with the camera.')}
 ${sec('lro','"If they went, there would be proof left behind."','The orbiter view shows the lander\'s descent stage, the experiments and the astronauts\' tracks.','NASA\'s Lunar Reconnaissance Orbiter has photographed the Apollo landing sites from orbit, showing the hardware and the dark trails of footprints decades later. Retroreflectors left by Apollo 11, 14 and 15 are still used by observatories bouncing lasers off the Moon.','Clue: look at the view from orbit.')}
 <details><summary>More true history</summary><p>Apollo 15 commander David Scott dropped a hammer and a falcon feather on the Moon in 1971. He let go from about 1.6 m (chest height), and they landed together. This base's drop tower is 6 m tall so the fall is easier to watch.</p>
 <p class="model">Sources: NASA Science (Apollo 11 landing site; the Apollo 15 hammer-feather drop; what is lunar regolith), NASA ARES lunar sample information, NASA NSSDC photo catalog.</p></details>
 <div class="row"><button class="act" data-c="close">Keep exploring</button></div>`);}
function stepApollo(W,dt,t){const A=W.apollo;if(!A)return;const F=A.flag;
 if(F){F.t+=dt;F.amp*=Math.exp(-dt/7); // no air: the swing dies away slowly
  const p=F.geo.attributes.position,b=F.base,droop=F.rod?0:1;for(let i=0;i<p.count;i++){const x=b[i*3],y=b[i*3+1],u=x/1.2;
   const wr=.035*Math.sin(u*9+1.3)*u; // ripples left by the rod not fully extended
   const sw=F.amp*u*Math.sin(u*5-F.t*4.2);p.setXYZ(i,x*(1-droop*.55),y-droop*u*u*.55,wr+sw+droop*u*.08);}p.needsUpdate=true;F.geo.computeVertexNormals();
  F.rodMesh.scale.y=F.rod?1:.45;F.rodMesh.position.x=F.rod?.6:.27;}
 // bootprints clue: walking the trail and leaving your own prints
 if(!SAVE.moon.clues.includes('prints')&&W.printN>12&&A.trailPts.some(([x,z])=>Math.hypot(P.x-x,P.z-z)<1.2)){clue('prints');toast('These astronaut bootprints are a recreation. Look behind you: your own prints stay sharp too, with no wind or rain to wipe them away.',6000);}}
