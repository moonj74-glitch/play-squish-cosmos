'use strict';
/* Squish Cosmos 3D world, part 2 of 10: textures, starlight, rockets, the neighbourhood, the Star Nursery and Star Forge, result cards, toasts, the Moon Base.
   The parts load in order (see index.html) and share one set of names, so a name is never declared twice. */
/* ---------- textures ---------- */
function softTex(base,blobs,dots,size=256){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,size,size);let sd=7;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
 // soft painterly patches that tile seamlessly (each drawn with its wrap-around copies)
 for(const [col,n,rmin,rmax] of blobs)for(let i=0;i<n;i++){const x=r()*size,y=r()*size,rad=rmin+r()*(rmax-rmin);for(const ox of[-size,0,size])for(const oy of[-size,0,size]){const gr=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,rad);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x+ox-rad,y+oy-rad,rad*2,rad*2);}}
 for(const [col,n,rad] of dots)for(let i=0;i<n;i++){g.fillStyle=col;g.beginPath();g.arc(r()*size,r()*size,rad*(.6+r()*.8),0,TAU);g.fill();}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;return t;}
function groundTex(){return softTex('#5d52a0',[['rgba(140,125,215,.35)',26,18,46],['rgba(45,35,105,.3)',22,14,40],['rgba(120,230,200,.12)',8,10,26]],[['rgba(220,210,255,.5)',40,1.2],['rgba(190,255,230,.45)',14,1.4]]);}
function tileTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#4a3a92';g.fillRect(0,0,64,64);g.fillStyle='#55449f';g.fillRect(0,0,32,32);g.fillRect(32,32,32,32);
 g.strokeStyle='rgba(20,10,60,.5)';g.lineWidth=2;g.strokeRect(0,0,64,64);g.strokeRect(0,0,32,32);g.strokeRect(32,32,32,32);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.colorSpace=T.SRGBColorSpace;return t;}
function sky(W,bg,fogc,near,far){const s=W.scene;s.background=new T.Color(bg);s.fog=new T.Fog(fogc,near,far);
 const n=700,pos=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*TAU,v=Math.random()*.9+.06,r=200;pos[i*3]=Math.cos(u)*Math.cos(v*PI/2)*r;pos[i*3+1]=Math.sin(v*PI/2)*r;pos[i*3+2]=Math.sin(u)*Math.cos(v*PI/2)*r;}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const st=new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false}));s.add(st);return st;}

/* ---------- decorative starlight: flat floor inlays, drifting lights and an occasional sky streak ---------- */
const DETAIL_MOTION=matchMedia('(prefers-reduced-motion: reduce)');
const DETAIL_STAR=(()=>{
 const shape=new T.Shape();
 for(let i=0;i<8;i++){
  const angle=i*PI/4,radius=i%2?.23:1;
  const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
  if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
 }
 shape.closePath();
 return new T.ShapeGeometry(shape).rotateX(-PI/2);
})();
function buildWorldDetails(world){
 if(world.details||!world.bound||world.name==='moon')return;
 // A separate seeded generator keeps decoration from consuming reward randomness.
 let seed=173;
 for(const letter of world.name)seed=(Math.imul(seed,31)+letter.charCodeAt(0))>>>0;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const bounds=world.bound,radius=bounds.r-2;
 const colours=[0xb9b9f5,0x9bdfdc,ZONES[world.name]?.accent||0xc4a5ff];
 const count=(TOUCH?130:190)*(world.name==='outdoor'?2:1);
 const inlays=new T.InstancedMesh(DETAIL_STAR,new T.MeshBasicMaterial({
  color:0xffffff,transparent:true,opacity:.52,depthWrite:false
 }),count);
 const matrix=new T.Matrix4(),colour=new T.Color();
 const route=world.gpath?Array.from({length:24},(_,i)=>world.gpath.along(world.gpath.total*i/23)):[];
 const clearAt=(x,z)=>{
  if(Math.hypot(x-world.spawn.x,z-world.spawn.z)<3||Math.abs(x-bounds.x)<1.7)return false;
  if(groundAt(world,x,z,99,.4)>.01)return false;
  if(route.some(point=>Math.hypot(x-point.x,z-point.z)<2.4))return false;
  return !world.items.some(item=>!item.dyn&&Math.hypot(x-item.x,z-item.z)<(item.size||.5)+(item.reach||1)+1.1);
 };
 let placed=0;
 for(let attempt=0;placed<count&&attempt<count*8;attempt++){
  const angle=random()*TAU,distance=Math.sqrt(random())*radius;
  const x=bounds.x+Math.cos(angle)*distance,z=bounds.z+Math.sin(angle)*distance;
  if(!clearAt(x,z))continue;
  const size=.18+random()*.28;
  matrix.makeRotationY(random()*TAU);matrix.scale(new T.Vector3(size,1,size));matrix.setPosition(x,.026,z);
  inlays.setMatrixAt(placed,matrix);inlays.setColorAt(placed,colour.setHex(colours[placed%colours.length]));placed++;
 }
 inlays.count=placed;inlays.name='Decorative floor stars';world.scene.add(inlays);
 const positions=new Float32Array((TOUCH?16:28)*3);
 for(let i=0;i<positions.length;i+=3){
  const angle=random()*TAU,distance=radius*(.55+random()*.4);
  positions[i]=bounds.x+Math.cos(angle)*distance;positions[i+1]=.5+random()*1.4;positions[i+2]=bounds.z+Math.sin(angle)*distance;
 }
 const moteGeometry=new T.BufferGeometry();moteGeometry.setAttribute('position',new T.BufferAttribute(positions,3));
 const motes=new T.Points(moteGeometry,new T.PointsMaterial({
  map:GLOW,color:0xb9ddff,size:.19,transparent:true,opacity:.45,depthWrite:false
 }));
 motes.name='Drifting starlight';world.scene.add(motes);
 const streak=new T.Group();streak.name='Shooting star';streak.visible=false;
 const tail=new T.BufferGeometry();tail.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0,-3.2,0,-.09,-3.2,0,.09
 ],3));
 streak.add(new T.Mesh(tail,new T.MeshBasicMaterial({
  color:0xc6e8ff,transparent:true,opacity:.65,depthWrite:false,side:T.DoubleSide
 })));
 const head=glow(0xe4f5ff,.6,.85);streak.add(head);world.scene.add(streak);
 world.details={motes,streak,head,time:8+random()*4,period:19+random()*5,
  x:bounds.x-radius*.45,z:bounds.z-radius*.45,angle:Math.atan2(7,15)};
}
function animateWorldDetails(world,dt){
 const details=world.details;if(!details)return;
 if(DETAIL_MOTION.matches){details.streak.visible=false;details.motes.position.y=0;return;}
 if(document.hidden||busy||LX)return;
 details.time+=dt;
 details.motes.position.y=Math.sin(details.time*.65)*.12;
 const age=details.time%details.period;
 details.streak.visible=age<1.25;
 if(details.streak.visible){
  details.streak.position.set(details.x+age*15,10-age*1.4,details.z-age*7);
  details.streak.rotation.y=details.angle;
  const fade=Math.sin(age/1.25*PI);
  details.head.material.opacity=fade*.85;details.streak.children[0].material.opacity=fade*.65;
 }
}

/* ---------- rockets (one on each launch pad; both can be boarded) ---------- */
function makeRocket(W,x,z,y=.3){const s=W.scene,rk=new T.Group();rk.position.set(x,y,z);s.add(rk);
 const add=m=>{rk.add(m);W.fade.push(m);return m;};
 add(mesh(new T.CylinderGeometry(.55,.65,2.6,20),fmat(0xf2f0f8),0,1.6,0));add(mesh(new T.ConeGeometry(.55,1.1,20),fmat(0xff7fbf),0,3.45,0));
 for(let i=0;i<3;i++){const f=add(mesh(new T.BoxGeometry(.12,.8,.7),fmat(0xff7fbf),0,.55,0));f.rotation.y=i/3*TAU;f.translateZ(.55);}
 mesh(new T.CircleGeometry(.26,16),new T.MeshBasicMaterial({color:0x5aaeff}),0,2.2,.56,rk);
 const fl=glow(0xffb05a,2.2,0);fl.position.set(0,-.1,0);rk.add(fl);rk.userData.flame=fl;
 W.circles.push({x,z,r:.8,top:9});W.rocket=rk;return rk;}

/* ---------- the neighbourhood ---------- */
function buildOutdoor(){const W=newWorld('outdoor'),s=W.scene;
 sky(W,0x170f42,0x2a1f5e,65,170);
 s.add(new T.HemisphereLight(0xc9bcff,0x3a2a6a,1.6));const sun=new T.DirectionalLight(0xfff1d6,1.9);sun.position.set(20,32,14);s.add(sun);
 // a ringed planet and a nebula glow in the sky
 const pl=mesh(new T.SphereGeometry(16,32,20),new T.MeshBasicMaterial({color:0xff9ec8,fog:false}),-70,46,-150,s);const ring=mesh(new T.RingGeometry(21,30,48),new T.MeshBasicMaterial({color:0xffd9a8,side:T.DoubleSide,transparent:true,opacity:.6,fog:false}),-70,46,-150,s);ring.rotation.x=1.2;ring.rotation.y=.3;
 const neb=glow(0x7a5cff,140,.35);neb.material.fog=false;neb.position.set(80,70,-160);s.add(neb);
 const gt=groundTex();gt.repeat.set(24,24);const ground=mesh(new T.CircleGeometry(64,96),TM({map:gt}),0,0,0,s);ground.rotation.x=-PI/2;
 // paths
 const pathM=mat(0x8f80d6);const path=(x0,z0,x1,z1,w)=>{const L=Math.hypot(x1-x0,z1-z0),p=mesh(new T.PlaneGeometry(w,L),pathM,(x0+x1)/2,.02,(z0+z1)/2,s);p.rotation.x=-PI/2;p.rotation.z=-Math.atan2(x1-x0,z1-z0);
  const e=mesh(new T.PlaneGeometry(w+.5,L+.5),mat(0x3e3280),(x0+x1)/2,.012,(z0+z1)/2,s);e.rotation.copy(p.rotation);};
 path(0,24,0,-13.6,3.4);path(0,22,-7,22,2.6);path(0,22,7,22,2.6);
 // A circular promenade links all eight entrances around the main map.
 const promenade=mesh(new T.RingGeometry(38.2,41.8,96),pathM,0,.02,0,s);promenade.rotation.x=-PI/2;
 path(0,24,0,40,3.4);
 for(const side of [-1,1]){path(0,-8,side*16,-12,3);path(side*16,-12,side*27,-30,3);}
 for(const [x,z] of [[0,24],[0,22],[0,-13.6]]){const c=mesh(new T.CircleGeometry(2.1,24),pathM,x,.021,z,s);c.rotation.x=-PI/2;}
 // captain's home pod
 const pod=mesh(new T.SphereGeometry(3.2,32,18,0,TAU,0,PI/2),fmat(0xe6daff),-10,0,22,s);W.fade.push(pod);pillar(W,3.1,3.2,-10,22);
 mesh(new T.CylinderGeometry(3.3,3.4,.3,32),mat(0x6b4fd0),-10,.15,22,s);
 const pd=mesh(new T.PlaneGeometry(1.4,2),mat(0x2a1f66,{side:T.DoubleSide}),-7.15,1,22,s);pd.rotation.y=PI/2;
 for(const a of[.6,1.4,2.2]){const w=mesh(new T.CircleGeometry(.4,16),new T.MeshBasicMaterial({color:0xffe6a8}),-10+Math.cos(a)*3.15,1.9,22+Math.sin(a)*3.15,s);w.lookAt(-10+Math.cos(a)*9,1.9,22+Math.sin(a)*9);}
 const hl=label('🏠 Home · your pets',{border:'#45d6a6'});hl.position.set(-10,4.1,22);s.add(hl);
 W.items.push({id:'home-door',x:-6.75,z:22,size:.7,reach:1.5,cue:true,top:2.6,label:()=>'Go inside your Home: the creatures you hatch live here',ok:()=>true,act:()=>goWorld('home')});
 W.entries=Object.assign(W.entries||{},{home:{x:-5.4,z:22,f:PI/2}});
 // launch pad and rocket
 mesh(new T.CylinderGeometry(2.4,2.5,.3,32),mat(0x9aa3c2),10,.15,22,s);W.circles.push({x:10,z:22,r:2.4,top:.3});
 makeRocket(W,10,22);const ml=label('🚀 To the Moon Base',{border:'#9ad7ff',h:.5});ml.position.set(10,5,22);s.add(ml);
 W.items.push({id:'rocket',x:10,z:22,size:2.4,reach:1.6,cue:true,top:5.6,label:()=>'Board the rocket to the Moon Base',ok:()=>true,act:()=>travel('moon')});
 // lamps along the path
 for(let z=18;z>=-10;z-=7)for(const sx of[-2.4,2.4]){const x=sx;mesh(new T.CylinderGeometry(.08,.1,2.4,8),mat(0x3a2a8a),x,1.2,z,s);mesh(new T.SphereGeometry(.22,12,10),new T.MeshBasicMaterial({color:0xfff1c2}),x,2.5,z,s);const gg=glow(0xffe6a8,1.6,.75);gg.position.set(x,2.5,z);s.add(gg);W.circles.push({x,z,r:.18,top:2.5});}
 // alien trees (fade when the camera looks through them)
 const leafC=[0x45d6a6,0xff7fbf,0x5aaeff,0xffd76a];
 const trees=[[-6,14],[6.5,12],[-7,4],[8,-2],[-6.5,-6],[13,8],[-13,10],[-15,-4],[15,-10],[-12,-14],[12,16],[-17,18],[18,2],[-4,30],[5,31],[-20,0],[21,-18],[-21,-20],[16,26],[-16,28]];
 trees.forEach(([x,z],i)=>{const h=2.2+((i*37)%10)/10;mesh(new T.CylinderGeometry(.18,.28,h,8),mat(0x6b4fd0),x,h/2,z,s);const c=leafC[i%4];
  const crown=mergeGeoList([0,1,2].map(k=>new T.SphereGeometry(.9-k*.18,16,12).translate((k-1)*.25,k*.55,((k*13)%3-1)*.2)));const l=mesh(crown,fmat(c),x,h,z,s);W.fade.push(l);
  W.circles.push({x,z,r:.45,top:9});});
 // crystals
 for(const [x,z,c] of [[-4.5,10,0x7dffd2],[4.2,4,0xff9ed2],[-4.2,-2,0x9ad7ff],[16,-2,0x7dffd2],[-14,4,0xffd76a]]){for(let k=0;k<3;k++){const cr=mesh(new T.ConeGeometry(.22,1+k*.35,6),TM({color:c,emissive:c,emissiveIntensity:.45,flatShading:true}),x+(k-1)*.3,.5+k*.17,z+(k%2)*.25,s);cr.rotation.z=(k-1)*.25;}
  W.circles.push({x,z,r:.55,top:1.2});}
 // crater (decor) and the jumping-rock climb with a sparkle on top
 const cr=mesh(new T.TorusGeometry(3.4,.45,10,40),mat(0x4a3d8a),-10,0,4,s);cr.rotation.x=PI/2;cr.scale.z=.5;const cf=mesh(new T.CircleGeometry(3.2,32),mat(0x3a2f72),-10,.015,4,s);cf.rotation.x=-PI/2;
 const rockM=TM({color:0x8a7fc0,flatShading:true});
 const steps=[[8,10,1.6,.6],[10,8.4,1.5,1.2],[11.8,6.6,1.6,1.8],[13.6,4.6,2.2,2.4]];
 steps.forEach(([x,z,w,top])=>{solid(W,w,top,w,rockM,x,z);});
 // boulder ring (edge of the play area)
 for(let i=0;i<44;i++){const a=i/44*TAU,r=65+((i*7)%3),x=Math.cos(a)*r,z=Math.sin(a)*r,sz=1.6+((i*13)%10)/6;const b=mesh(new T.DodecahedronGeometry(sz,0),rockM,x,sz*.6,z,s);b.rotation.set(i,i*2,0);}
 W.bound={x:0,z:0,r:62};
 // signpost
 mesh(new T.CylinderGeometry(.1,.1,2.2,8),mat(0x3a2a8a),2.6,1.1,15,s);W.circles.push({x:2.6,z:15,r:.15,top:2.2});
 const sg=label('Star Nursery ↑',{border:'#ff7fbf'});sg.position.set(2.6,2.6,15);s.add(sg);
 buildOrbitEntrances(W,path);
 // Direction signs keep the two groups readable from the starting area.
 for(const [side,text] of [[-1,'◀ ORBITS 1–4'],[1,'ORBITS 5–8 ▶']]){
  mesh(new T.CylinderGeometry(.1,.1,2.4,8),mat(0x3a2a8a),side*3.5,1.2,25,s);
  W.circles.push({x:side*3.5,z:25,r:.15,top:2.4});
  const sign=label(text,{h:.5,border:'#b58cff'});sign.position.set(side*3.5,2.9,25);s.add(sign);
 }
 buildBoutique(W,-7,6);buildScope(W,7,6);
 // stardust sparkles
 const sp=[[0,16],[0,10],[0,4],[0,-2],[0,-8],[-7,22],[7,22],[13.6,4.6,2.4],[11.8,6.6,1.8],[-10,4],[-4,26],[15,14]];
 sp.forEach(([x,z,y=0],i)=>{const g=new T.Group();g.position.set(x,y+.9,z);s.add(g);const st=mesh(new T.OctahedronGeometry(.28,0),new T.MeshBasicMaterial({color:0xffd76a}),0,0,0,g);g.add(glow(0xffd76a,1.3,.8));W.sparkles.push({g,st,x,z,y:y+.9,got:false,id:i});});
 buildNurseryShell(W,0,-20);
 W.spawn={x:0,z:23,f:PI};W.entries=Object.assign(W.entries||{},{moon:{x:10,z:25.6,f:PI}});
 return W;}
function buildNurseryShell(W,cx,cz){const s=W.scene,wallM=fmat(0xffd9ec),trimM=mat(0xff7fbf),H=4.2,hw=7,hd=6;
 const zf=cz+hd,zb=cz-hd,t=.5;
 solid(W,hw*2,H,t,wallM,cx,zb,0,{fade:true});solid(W,t,H,hd*2,wallM,cx-hw,cz,0,{fade:true});solid(W,t,H,hd*2,wallM,cx+hw,cz,0,{fade:true});
 const segW=hw-1.3;solid(W,segW,H,t,wallM,cx-1.3-segW/2,zf,0,{fade:true});solid(W,segW,H,t,wallM,cx+1.3+segW/2,zf,0,{fade:true});
 solid(W,2.6,H-3,t,wallM,cx,zf,3,{fade:true,collide:false});
 const roof=mesh(new T.SphereGeometry(7.6,36,16,0,TAU,0,PI/2),fmat(0xff9ec8),cx,H,cz,s);roof.scale.y=.6;W.fade.push(roof);
 const band=mesh(new T.CylinderGeometry(7.65,7.65,.35,40,1,true),trimM,cx,H,cz,s);
 // doorway: glowing frame + a dark entrance you can walk into
 for(const sx of[-1.35,1.35])mesh(new T.BoxGeometry(.3,3.2,.7),TM({color:0x45d6a6,emissive:0x45d6a6,emissiveIntensity:.6}),cx+sx,1.6,zf,s);
 mesh(new T.BoxGeometry(3,.3,.7),TM({color:0x45d6a6,emissive:0x45d6a6,emissiveIntensity:.6}),cx,3.15,zf,s);
 const dg=mesh(new T.PlaneGeometry(2.4,3),new T.MeshBasicMaterial({color:0x2a1460}),cx,1.5,zf-.1,s);
 const dg2=glow(0xb58cff,3.6,.45);dg2.position.set(cx,1.5,zf+.05);s.add(dg2);
 for(const sx of[-4.3,4.3]){mesh(new T.CircleGeometry(.75,20),new T.MeshBasicMaterial({color:0xffe6a8}),cx+sx,2.3,zf+.27,s);}
 const lb=label('★ Star Nursery',{border:'#ff7fbf'});lb.position.set(cx,5.2,zf+.6);s.add(lb);
 const beacon=glow(0x7dffd2,1.4,.9);beacon.position.set(cx,3.9,zf+.8);s.add(beacon);W.anim.push(t=>{beacon.position.y=3.9+Math.sin(t*3)*.18;beacon.material.opacity=.6+.3*Math.sin(t*3);});
 W.triggers.push({x0:cx-1.15,x1:cx+1.15,z0:zf-1.2,z1:zf-.2,go:'nursery',ymax:3.4});
 // anywhere inside the outer shell also means "inside": a running jump through the doorway can never land in the empty shell
 W.triggers.push({x0:cx-hw+.3,x1:cx+hw-.3,z0:zb+.3,z1:zf-.2,go:'nursery',ymax:3.4});
 W.door={x:cx,z:zf+1.4,f:0};W.entries=Object.assign(W.entries||{},{nursery:W.door});}

/* ---------- the Star Nursery inside: the Star Forge ---------- */
const MSUN=0.05; // one gas unit = 0.05 Sun-masses (kept as whole units, so sums are exact)
const TAPS=[{id:'puff',name:'Puff tap',units:1},{id:'stream',name:'Stream tap',units:10},{id:'flood',name:'Flood tap',units:100}];
const MAXU=1200; // 60 Sun-masses: the biggest cloud this model allows
const TYPES={bd:{name:'Brown dwarf',short:'Failed star'},rd:{name:'Red/orange dwarf'},sun:{name:'Sun-like star'},white:{name:'Bright white star'},blue:{name:'Blue giant'}};
const ORDER=['bd','rd','sun','white','blue'];
// cut-offs (rounded): red dwarfs are about 0.08-0.6 Sun-masses; Sun-like (yellow-orange) about 0.6-1.6; white 1.6-8; above about 8 a star ends as a supernova
function typeOf(m){return m<.08?'bd':m<.6?'rd':m<1.6?'sun':m<8?'white':'blue';}
// rounded main-sequence values for a star of this mass (textbook approximations; see "Model vs real sky" in the card)
const TEMP=[[.08,2600],[.1,2900],[.3,3400],[.5,3800],[.8,5000],[1,5800],[1.5,6900],[2,8900],[5,15500],[10,25000],[20,33000],[40,42000],[60,45000]];
const LUM=[[.08,.0005],[.1,.001],[.3,.012],[.5,.06],[.8,.4],[1,1],[1.5,5],[2,16],[5,600],[10,5000],[20,40000],[40,200000],[60,500000]];
const LIFE=[[.08,1.2e13],[.1,6e12],[.5,8e10],[1,1e10],[2,1.2e9],[5,1e8],[10,2.5e7],[20,9e6],[40,5e6],[60,3.5e6]];
function tab(t,m){if(m<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(m<=t[i][0]){const [m0,v0]=t[i-1],[m1,v1]=t[i],k=Math.log(m/m0)/Math.log(m1/m0);return Math.exp(Math.log(v0)+k*Math.log(v1/v0));}return t[t.length-1][1];}
function kColor(K){const t=K/100;let r,g,b;if(t<=66){r=255;g=99.47*Math.log(t)-161.12;b=t<=19?0:138.52*Math.log(t-10)-305.04;}else{r=329.7*Math.pow(t-60,-.1332);g=288.12*Math.pow(t-60,-.0755);b=255;}
 return new T.Color().setRGB(clamp(r,0,255)/255,clamp(g,0,255)/255,clamp(b,0,255)/255,T.SRGBColorSpace);}
const sig=(v)=>Number(v.toPrecision(2));
function fmtMass(m){return String(Number(m.toFixed(2)));}
function fmtYears(y){return y>=1e12?`${sig(y/1e12)} trillion years`:y>=1e9?`${sig(y/1e9)} billion years`:`${sig(y/1e6)} million years`;}
function fmtLum(L){return L<.01?`about 1/${(Math.round(1/L/100)*100).toLocaleString('en-US')} of the Sun's`:L<1.5?`about ${sig(L)}× the Sun's`:`about ${sig(L).toLocaleString('en-US')}× the Sun's`;}
function fmtK(K){return `${(Math.round(K/100)*100).toLocaleString('en-US')} K`;}

function buildNursery(){const W=newWorld('nursery'),s=W.scene;
 s.background=new T.Color(0x0f0a2c);s.fog=new T.Fog(0x0f0a2c,30,70);
 const hemi=new T.HemisphereLight(0xd9ccff,0x3a2a6a,1.4);s.add(hemi);const key=new T.DirectionalLight(0xfff1e6,1.1);key.position.set(6,14,10);s.add(key);
 const tt=tileTex();tt.repeat.set(8,7);const floor=mesh(new T.PlaneGeometry(16,14),TM({map:tt}),0,0,0,s);floor.rotation.x=-PI/2;
 const wallM=fmat(0x3b2d7a),H=4;
 solid(W,16.6,H,.4,wallM,0,-7.2,0,{fade:true});solid(W,.4,H,14.4,wallM,-8.2,0,0,{fade:true});solid(W,.4,H,14.4,wallM,8.2,0,0,{fade:true});
 solid(W,6.9,H,.4,wallM,-4.75,7.2,0,{fade:true});solid(W,6.9,H,.4,wallM,4.75,7.2,0,{fade:true});
 // glowing stripe and stars painted on the walls
 const stripe=new T.MeshBasicMaterial({color:0xff7fbf});mesh(new T.BoxGeometry(16.4,.12,.05),stripe,0,2.6,-6.98,s);mesh(new T.BoxGeometry(.05,.12,14),stripe,-7.98,2.6,0,s);mesh(new T.BoxGeometry(.05,.12,14),stripe,7.98,2.6,0,s);
 for(const [x,y,z] of [[-5,3.3,-6.95],[5,3.4,-6.95],[-2,3.5,-6.95],[2.5,3.25,-6.95]]){const st=glow(0xffe6a8,.6,.9);st.position.set(x,y,z);s.add(st);}
 // exit door
 for(const sx of[-1.35,1.35])mesh(new T.BoxGeometry(.3,3.2,.5),TM({color:0x45d6a6,emissive:0x45d6a6,emissiveIntensity:.6}),sx,1.6,7.2,s);
 const ex=mesh(new T.PlaneGeometry(2.4,3),new T.MeshBasicMaterial({color:0x8fb8ff,transparent:true,opacity:.35}),0,1.5,7.25,s);ex.rotation.y=PI;
 const exl=label('Exit',{border:'#45d6a6',h:.5});exl.position.set(0,3.6,6.9);s.add(exl);
 W.triggers.push({x0:-1.15,x1:1.15,z0:6.9,z1:8,go:'outdoor',ymax:3.4});
 W.spawn={x:0,z:5.4,f:PI};W.door={x:0,z:5.4,f:PI};W.entries={outdoor:W.spawn};W.camIn=.62;

 /* Star Forge chamber */
 const F={units:0,state:'idle',t:0,type:null,flows:[],lever:0,leverT:0,result:null,starMesh:null,hatchT:-1};
 const C={x:0,z:-2.2,y:2.1};F.C=C;
 mesh(new T.CylinderGeometry(2.5,2.7,.55,40),mat(0x6b4fd0),C.x,.27,C.z,s);mesh(new T.TorusGeometry(2.4,.09,8,48),new T.MeshBasicMaterial({color:0x7dffd2}),C.x,.56,C.z,s).rotation.x=PI/2;
 const glass=mesh(new T.CylinderGeometry(2.25,2.25,3.2,40,1,true),TM({color:0xbfe6ff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}),C.x,2.15,C.z,s);glass.renderOrder=3;
 mesh(new T.TorusGeometry(2.27,.1,8,48),mat(0x9aa3c2),C.x,3.78,C.z,s).rotation.x=PI/2;
 W.circles.push({x:C.x,z:C.z,r:2.55,top:9});
 const fl=label('Star Forge',{border:'#7dffd2',h:.55});fl.position.set(C.x,4.45,C.z);s.add(fl);
 // the gas cloud: particles inside the glass
 const N=520,base=new Float32Array(N*3),pos=new Float32Array(N*3);for(let i=0;i<N;i++){let x,y,z;do{x=Math.random()*2-1;y=Math.random()*2-1;z=Math.random()*2-1;}while(x*x+y*y+z*z>1);base[i*3]=x;base[i*3+1]=y*.8;base[i*3+2]=z;}
 const cg=new T.BufferGeometry();cg.setAttribute('position',new T.BufferAttribute(pos,3));
 const cloudMat=new T.PointsMaterial({color:0xd9a6ff,size:.16,transparent:true,opacity:.0,depthWrite:false,blending:T.AdditiveBlending,map:GLOW});
 const cloud=new T.Points(cg,cloudMat);const cloudG=new T.Group();cloudG.position.set(C.x,C.y,C.z);cloudG.add(cloud);s.add(cloudG);
 const core=glow(0xffc27a,.1,0);cloudG.add(core);
 F.cloud={N,base,pos,geo:cg,mat:cloudMat,g:cloudG,core,spin:0};
 // star light (off until a star forms)
 const sl=new T.PointLight(0xffffff,0,26,1.2);sl.position.set(C.x,C.y,C.z);s.add(sl);F.light=sl;F.hemi=hemi;
 // gauge screen
 const gc=document.createElement('canvas');gc.width=512;gc.height=300;const gtx=new T.CanvasTexture(gc);gtx.colorSpace=T.SRGBColorSpace;
 const scrG=new T.Group();scrG.position.set(4.4,2.5,-3.4);scrG.rotation.y=-.62;s.add(scrG);mesh(new T.BoxGeometry(3.7,2.2,.12),mat(0x2a1f66),0,0,0,scrG);mesh(new T.PlaneGeometry(3.5,2.05),new T.MeshBasicMaterial({map:gtx}),0,0,.07,scrG);
 mesh(new T.CylinderGeometry(.09,.09,1.4,8),mat(0x2a1f66),4.4,.7,-3.4,s);W.circles.push({x:4.4,z:-3.4,r:.4,top:9});
 F.gauge={c:gc,tex:gtx};
 // gas taps: pipes from the west wall into the chamber
 const tapZ=[-5,-2.2,.6];const tapCol=[0x9ad7ff,0xd9a6ff,0xff9ed2];
 TAPS.forEach((tp,i)=>{const x=-6.6,z=tapZ[i],g=new T.Group();g.position.set(x,0,z);s.add(g);
  const tankR=.35+i*.18;mesh(new T.CylinderGeometry(tankR,tankR,2.2+i*.3,20),mat(tapCol[i]),-.7,1.1+i*.15,0,g);
  mesh(new T.SphereGeometry(tankR,18,10,0,TAU,0,PI/2),mat(tapCol[i]),-.7,2.2+i*.3,0,g);
  const pipe=mesh(new T.CylinderGeometry(.09,.09,1,10),mat(0x9aa3c2),0,0,0,s);const px0=x-.1,px1=C.x-2.4,pz=z,pyy=.9;const L=Math.hypot(px1-px0,C.z-pz);
  pipe.scale.y=L;pipe.position.set((px0+px1)/2,pyy,(pz+C.z)/2);pipe.rotation.z=PI/2;pipe.rotation.y=Math.atan2(-(C.z-pz),px1-px0);
  const wheel=mesh(new T.TorusGeometry(.32,.07,8,20),mat(0xffd76a),.15,1.35,0,g);wheel.rotation.y=PI/2;
  mesh(new T.CylinderGeometry(.06,.06,.5,8),mat(0x9aa3c2),.0,1.1,0,g);
  const lb=label(`${tp.name}  +${fmtMass(tp.units*MSUN)}`,{border:'#'+tapCol[i].toString(16).padStart(6,'0'),h:.42});lb.position.set(-.2,3.2+i*.3,0);g.add(lb);
  W.circles.push({x:x-.7,z,r:tankR+.1,top:9});
  bake(g,[wheel]);tp.wheel=wheel;tp.from=new T.Vector3(x+.15,1.35,z);tp.color=tapCol[i];
  W.items.push({id:'tap-'+tp.id,x:x+.6,z,r:1.6,label:()=>F.state==='idle'?`Open the ${tp.name} (+${fmtMass(tp.units*MSUN)} Sun-masses of gas)`:F.state==='star'?'Clear the chamber first (red button)':'Wait…',
   ok:()=>F.state==='idle',act:()=>feedGas(F,tp,W)});});
 // gravity lever
 const lv=new T.Group();lv.position.set(1.9,0,1.5);s.add(lv);mesh(new T.BoxGeometry(.9,.6,.6),mat(0x2a1f66),0,.3,0,lv);
 const arm=new T.Group();arm.position.set(0,.6,0);lv.add(arm);mesh(new T.CylinderGeometry(.06,.06,1.1,8),mat(0x9aa3c2),0,.55,0,arm);mesh(new T.SphereGeometry(.16,12,10),TM({color:0xff7fbf,emissive:0xff7fbf,emissiveIntensity:.4}),0,1.1,0,arm);arm.rotation.x=-.6;
 const ll=label('Gravity lever',{border:'#ff7fbf',h:.42});ll.position.set(0,2.2,0);lv.add(ll);W.circles.push({x:1.9,z:1.5,r:.5,top:9});F.leverArm=arm;
 W.items.push({id:'lever',x:1.9,z:2.3,r:1.5,label:()=>F.state!=='idle'?(F.state==='star'?'Clear the chamber first (red button)':'Gravity is working…'):F.units?'Pull the Gravity lever: let the cloud collapse':'Add gas to the cloud first',ok:()=>F.state==='idle'&&F.units>0,act:()=>pullLever(F,W)});
 // clear button
 const vb=new T.Group();vb.position.set(-1.9,0,1.5);s.add(vb);mesh(new T.CylinderGeometry(.35,.4,.8,16),mat(0x2a1f66),0,.4,0,vb);const btn=mesh(new T.CylinderGeometry(.28,.28,.14,20),TM({color:0xff5a6a,emissive:0xff5a6a,emissiveIntensity:.5}),0,.86,0,vb);
 const vl=label('Clear',{border:'#ff5a6a',h:.42});vl.position.set(0,1.6,0);vb.add(vl);W.circles.push({x:-1.9,z:1.5,r:.45,top:9});F.btn=btn;
 W.items.push({id:'clear',x:-1.9,z:2.3,r:1.5,label:()=>F.state==='star'?'Clear the chamber (make another star)':F.units?'Vent the gas and start over':'The chamber is empty',ok:()=>(F.state==='idle'&&F.units>0)||F.state==='star',act:()=>clearForge(F,W)});
 // star log shelf (east wall): one pedestal per star type, grey until you make it
 F.shelf=[];ORDER.forEach((k,i)=>{const z=-4.6+i*2.1,x=7.3;mesh(new T.CylinderGeometry(.35,.42,1,14),mat(0x2a1f66),x,.5,z,s);
  const m=DYN(mesh(new T.SphereGeometry(.28,18,12),new T.MeshBasicMaterial({color:0x555070}),x,1.32,z,s));const g=glow(0xffffff,1.1,0);g.position.set(x,1.32,z);s.add(g);
  const lb=label('?',{border:'#9aa3c2',h:.36});lb.position.set(x-.2,1.95,z);s.add(lb);W.circles.push({x,z,r:.45,top:9});F.shelf.push({k,m,g,lb,x,z});});
 const sh=label('Star Log',{border:'#ffd76a',h:.5});sh.position.set(7.2,3.2,0);s.add(sh);
 W.items.push({id:'log',x:6.2,z:0,r:1.4,label:()=>'Read the Star Log',ok:()=>true,act:()=>showLog()});
 // egg on a warming pad
 const pad=mesh(new T.CylinderGeometry(.75,.85,.25,24),TM({color:0xffb05a,emissive:0xff8a3a,emissiveIntensity:.3}),4.6,.12,2.2,s);W.circles.push({x:4.6,z:2.2,r:.8,top:.25});
 const egg=new T.Group();egg.position.set(4.6,.25,2.2);s.add(egg);const em=mesh(new T.SphereGeometry(.38,20,16),mat(0xfff6e6),0,.45,0,egg);em.scale.set(1,1.3,1);
 for(const [x,y,z] of [[.2,.6,.28],[-.25,.35,.25],[.05,.75,-.3],[-.2,.62,-.22]])mesh(new T.SphereGeometry(.07,8,6),mat(0xff9ed2),x,y,z,egg).scale.set(1,1,.4);
 const el=label('Cold egg',{border:'#ffb05a',h:.38});el.position.set(0,1.5,0);egg.add(el);F.egg=egg;F.eggLabel=el;
 W.items.push({id:'egg',x:4.6,z:3.2,r:1.4,label:()=>SAVE.hatched?'The egg already hatched':'Feel the egg: it is cold. Maybe starlight could warm it?',ok:()=>!SAVE.hatched,act:()=>{toast('Brrr. The egg is cold. A real star could warm it up.');}});
 if(SAVE.hatched)egg.visible=false;
 // decorations: plants and a nebula lamp
 for(const [x,z] of [[-7.2,-6.2],[7.2,6.2],[-7.2,6.2]]){mesh(new T.CylinderGeometry(.35,.28,.6,12),mat(0x6b4fd0),x,.3,z,s);for(let k=0;k<3;k++)mesh(new T.SphereGeometry(.32-k*.06,10,8),mat(0x45d6a6),x+(k-1)*.18,.8+k*.3,z,s);W.circles.push({x,z,r:.4,top:9});}
 bake(lv,[arm]);bake(vb,[btn]);bake(egg);
 W.forge=F;drawGauge(F);updateShelf(F);
 return W;}

/* ---------- Star Forge logic ---------- */
function drawGauge(F){const g=F.gauge.c.getContext('2d'),w=512,h=300,m=F.units*MSUN;
 g.fillStyle='#120b33';g.fillRect(0,0,w,h);g.fillStyle='#cfc3ff';g.font='700 30px system-ui,sans-serif';g.textAlign='left';g.fillText('Gas cloud',24,44);
 g.fillStyle='#ffffff';g.font='800 64px system-ui,sans-serif';g.fillText(F.units?fmtMass(m):'0',24,118);const tw=g.measureText(F.units?fmtMass(m):'0').width;g.font='700 28px system-ui,sans-serif';g.fillStyle='#cfc3ff';g.fillText('Sun-masses',34+tw,116);
 // log bar 0.05..60 with discovered zones
 const x0=24,x1=488,y=170,bh=34,lx=v=>x0+(Math.log10(v)-Math.log10(.04))/(Math.log10(60)-Math.log10(.04))*(x1-x0);
 const zones=[['bd',.04,.08,'#8a5a4a'],['rd',.08,.6,'#ff7a4a'],['sun',.6,1.6,'#ffe08a'],['white',1.6,8,'#e8f0ff'],['blue',8,60,'#7ab0ff']];
 for(const [k,a,b,c] of zones){g.fillStyle=SAVE.stars[k]?c:'#3a3270';g.fillRect(lx(a),y,lx(b)-lx(a)-2,bh);if(!SAVE.stars[k]){g.fillStyle='#8a80c0';g.font='800 24px system-ui';g.textAlign='center';g.fillText('?',(lx(a)+lx(b))/2,y+26);}}
 g.textAlign='left';g.fillStyle='#cfc3ff';g.font='600 20px system-ui';g.fillText('0.05',x0,y+bh+24);g.textAlign='right';g.fillText('60',x1,y+bh+24);g.textAlign='center';g.fillText('1 (our Sun)',lx(1),y+bh+24);
 if(F.units){const mx=lx(Math.max(.045,m));g.fillStyle='#ffffff';g.beginPath();g.moveTo(mx,y-4);g.lineTo(mx-12,y-24);g.lineTo(mx+12,y-24);g.closePath();g.fill();}
 g.textAlign='left';g.fillStyle=F.state==='star'?'#7dffd2':'#cfc3ff';g.font='700 22px system-ui';g.fillText(F.state==='star'?`Made: ${TYPES[F.type].name}`:F.state==='collapsing'?'Collapsing…':F.units?'Ready: pull the Gravity lever':'Open a gas tap',x0,h-16);
 F.gauge.tex.needsUpdate=true;}
function updateShelf(F){F.shelf.forEach(p=>{const got=SAVE.stars[p.k];if(got&&!p.done){p.done=true;const c=kColor(tab(TEMP,p.k==='bd'?.06:p.k==='rd'?.25:p.k==='sun'?1:p.k==='white'?3:20));
  if(p.k==='bd')c.setRGB(.55,.27,.2);p.m.material=new T.MeshBasicMaterial({color:c});p.g.material.color=c;p.g.material.opacity=p.k==='bd'?.25:.8;
  p.lb.parent.remove(p.lb);p.lb=label(TYPES[p.k].name,{border:'#ffd76a',h:.32});p.lb.position.set(p.x-.2,1.95,p.z);p.m.parent.add(p.lb);}});
 $('#stars').textContent=`${ORDER.filter(k=>SAVE.stars[k]).length}/5`;}
function feedGas(F,tp,W){if(F.state!=='idle')return;if(F.units+tp.units>MAXU){toast('The chamber is full. This model stops at 60 Sun-masses.');return;}
 F.state='filling';SFX.gas();const n=24;const fl={tp,t:0,dur:1.1,units:tp.units,parts:[]};
 for(let i=0;i<n;i++){const p=glow(tp.color,.45,.9);p.position.copy(tp.from);W.scene.add(p);fl.parts.push({p,d:i/n*.5});}F.flows.push(fl);hint(false);}
function stepForge(F,W,dt,t){const C=F.C,cl=F.cloud;
 for(const fl of F.flows.slice()){fl.t+=dt;fl.tp.wheel.rotation.x+=dt*8;let done=true;for(const q of fl.parts){const k=clamp((fl.t-q.d)/(fl.dur-.5),0,1);if(k<1)done=false;
   const a=fl.tp.from,mid=new T.Vector3((a.x+C.x)/2,3.6,(a.z+C.z)/2),b=new T.Vector3(C.x,C.y,C.z),u=1-k;q.p.position.set(u*u*a.x+2*u*k*mid.x+k*k*b.x,u*u*a.y+2*u*k*mid.y+k*k*b.y,u*u*a.z+2*u*k*mid.z+k*k*b.z);q.p.visible=k>0&&k<1;}
  if(done){fl.parts.forEach(q=>W.scene.remove(q.p));F.flows.splice(F.flows.indexOf(fl),1);F.units+=fl.units;F.state='idle';drawGauge(F);}}
 // cloud look
 const m=F.units*MSUN,R0=F.units?.6+1.0*clamp(Math.log10(m/.05)/Math.log10(60/.05),0,1):0;let R=R0,flat=1,spin=.25;
 if(F.state==='collapsing'){F.t+=dt;const k=ease(clamp(F.t/3.4,0,1));R=R0*lerp(1,.05,k);flat=lerp(1,.12,k);spin=clamp(.25/((R/Math.max(R0,1e-3))**2),0,30);
  cl.core.material.opacity=k;const cs=lerp(.2,1.6,k);cl.core.scale.set(cs,cs,1);F.leverArm.rotation.x=lerp(F.leverArm.rotation.x,.7,.2);if(F.t>=3.4)ignite(F,W);}
 if(F.state!=='star'){cl.spin+=spin*dt;cl.g.rotation.y=cl.spin;for(let i=0;i<cl.N;i++){const j=i*3,bx=cl.base[j],by=cl.base[j+1],bz=cl.base[j+2],w=.04*Math.sin(t*1.3+i);
   cl.pos[j]=bx*R*(1+w);cl.pos[j+1]=by*R*flat;cl.pos[j+2]=bz*R*(1+w);}cl.geo.attributes.position.needsUpdate=true;
  cl.mat.opacity=F.units?clamp(.55+.35*m/2,0,.9):0;cl.mat.size=.12+.08*clamp(R0,0,1.6);}
 if(F.state==='idle'&&F.leverArm.rotation.x>-.6)F.leverArm.rotation.x=Math.max(-.6,F.leverArm.rotation.x-dt*2);
 if(F.starMesh){const s=F.starMesh;s.rotation.y+=dt*.5;const p=1+.03*Math.sin(t*4);s.scale.setScalar(s.userData.r*p);if(s.userData.halo){const h=s.userData.halo;const hs=s.userData.hs*(1+.06*Math.sin(t*2.3));h.scale.set(hs,hs,1);}
  if(s.userData.flash>0){s.userData.flash-=dt;const f=s.userData.flashS;f.material.opacity=clamp(s.userData.flash/.8,0,1);const fs=lerp(14,3,clamp(s.userData.flash/.8,0,1));f.scale.set(fs,fs,1);}}
 // egg hatching
 if(F.hatchT>=0){F.hatchT+=dt;const e=F.egg;e.rotation.z=Math.sin(F.hatchT*18)*.12*clamp(F.hatchT,0,1.5);if(F.hatchT>2.2){F.hatchT=-1;e.visible=false;hatchStarling(F,W);}}}
function pullLever(F,W){if(F.state!=='idle'||!F.units)return;F.state='collapsing';F.t=0;SFX.lever();hint(false);drawGauge(F);
 setTimeout(()=>{if(F.state==='collapsing')toast('Gravity pulls the gas inward. Watch it spin faster as it shrinks!');},400);}
function ignite(F,W){const m=F.units*MSUN,k=typeOf(m),C=F.C;F.state='star';learnAct('star');F.type=k;const cl=F.cloud;cl.mat.opacity=0;cl.core.material.opacity=0;
 const K=k==='bd'?2000:tab(TEMP,m),L=k==='bd'?.00005:tab(LUM,m),col=k==='bd'?new T.Color().setRGB(.55,.25,.16,T.SRGBColorSpace):kColor(K);
 const r=k==='bd'?.32:clamp(.42*Math.pow(m,.36),.3,1.55);
 const sm=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshBasicMaterial({color:col}));sm.position.set(C.x,C.y,C.z);sm.userData.r=r;sm.scale.setScalar(r);W.scene.add(sm);F.starMesh=sm;
 if(k!=='bd'){const h=glow(col,r*4.2,.9);sm.parent.add(h);h.position.copy(sm.position);sm.userData.halo=h;sm.userData.hs=r*4.2;const f=glow(0xffffff,10,1);f.position.copy(sm.position);sm.parent.add(f);sm.userData.flash=.8;sm.userData.flashS=f;
  F.light.color.copy(col);F.light.intensity=clamp(14+9*Math.log10(L*100+1),12,70);F.hemi.color.copy(col).lerp(new T.Color(0xd9ccff),.55);SFX.ignite();}
 else{const h=glow(0x8a3a20,r*2.4,.45);sm.parent.add(h);h.position.copy(sm.position);sm.userData.halo=h;sm.userData.hs=r*2.4;F.light.color.setRGB(.6,.2,.1);F.light.intensity=4;SFX.fizzle();}
 const first=!SAVE.stars[k];SAVE.stars[k]=(SAVE.stars[k]||0)+1;let dust=first?25:5;const all=ORDER.every(x=>SAVE.stars[x]);const allNow=first&&all;if(allNow)dust+=100;
 SAVE.dust+=dust;$('#dust').textContent=SAVE.dust;const willHatch=k!=='bd'&&!SAVE.hatched;if(willHatch){F.hatchT=0;SAVE.hatched=true;SAVE.starlingColor='#'+col.getHexString(T.SRGBColorSpace);F.eggLabel.visible=false;}
 persist();updateShelf(F);drawGauge(F);petCheer();
 // turn the camera so the new star is straight ahead of the captain
 cam.focusYaw=Math.atan2(P.x-C.x,P.z-C.z);cam.focusT=1.4;
 F.result={type:k,mass:m,K,L,life:k==='bd'?null:tab(LIFE,m),first,dust,allNow,willHatch};
 // let the player see the star ignite first, then explain what happened
 const rr=F.result;setTimeout(()=>{if(F.result===rr&&F.state==='star')showResult(rr);},TEST?50:1600);}
function clearForge(F,W){if(F.state==='star'){const s=F.starMesh;if(s){if(s.userData.halo)s.parent.remove(s.userData.halo);if(s.userData.flashS)s.parent.remove(s.userData.flashS);s.parent.remove(s);s.geometry.dispose();}
  F.starMesh=null;F.light.intensity=0;F.hemi.color.set(0xd9ccff);}
 F.units=0;F.state='idle';F.type=null;F.t=0;F.cloud.core.material.opacity=0;F.cloud.core.scale.set(.1,.1,1);SFX.vent();F.btn.position.y=.8;setTimeout(()=>F.btn.position.y=.86,200);drawGauge(F);hideCard();}

/* ---------- result card (short first; deeper "why" is optional) ---------- */
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function showResult(r){const m=fmtMass(r.mass),T_=fmtK(r.K),Lt=fmtLum(r.L);let h,p,why;
 if(r.type==='bd'){h='Fizzle! A brown dwarf';p=`Gravity squeezed your ${m} Sun-mass cloud, but its core never got hot enough to fuse hydrogen. It just glows dimly and cools. <b>Try more gas:</b> fusion needs about 0.08 Sun-masses.`;
  why=`A collapsing cloud heats up as gravity squeezes it. Hydrogen fusion needs a core of several million kelvins, and only a clump of at least about 0.08 Sun-masses (about 80 times Jupiter's mass) can squeeze that hard. Smaller clumps become brown dwarfs: warm, dim objects that fade over billions of years. (The heavier ones briefly fuse a little deuterium, a rare kind of hydrogen.)`;}
 else{const life=fmtYears(r.life);const names={rd:r.mass<.45?'A red dwarf!':'An orange dwarf!',sun:'A star like our Sun!',white:'A bright white star!',blue:'A blue giant!'};h=names[r.type];
  const lead={rd:`Your ${m} Sun-mass star fuses hydrogen slowly, so it's cool and ${r.mass<.45?'red':'orange-red'}.`,sun:`Your ${m} Sun-mass star fuses hydrogen at a steady pace, like our Sun.`,white:`More mass squeezes the core harder, so your ${m} Sun-mass star burns hotter and brighter.`,blue:`So much mass! Your ${m} Sun-mass star's core burns ferociously.`}[r.type];
  const tail={rd:`It will shine for about ${life}, far longer than the universe has existed so far.`,sun:`It will shine for about ${life}.`,white:`It uses up its fuel in only about ${life}.`,blue:`It will live only about ${life}, then explode as a supernova.`}[r.type];
  p=`${lead} ${tail}`;
  why=`A bigger cloud means stronger gravity, which squeezes the core harder and makes it hotter. A hotter core fuses hydrogen much faster, so the star is brighter and bluer, but it also runs out of fuel sooner. That is why the biggest stars live only a few million years while small red dwarfs last trillions.`;}
 const stats=r.type==='bd'?`<span>Mass ${m} Sun</span><span>Surface about 2,000 K, cooling</span><span>Brightness under 1/10,000 of the Sun's</span><span>No hydrogen fusion</span>`
  :`<span>Mass ${m} Sun</span><span>Surface ${T_}</span><span>Brightness ${Lt}</span><span>Lifetime ${fmtYears(r.life)}</span>`;
 const rew=[r.first?`New in your Star Log: ${TYPES[r.type].name}! +${r.dust} ✦`:`+${r.dust} ✦`,r.willHatch?'Your starlight is warming the egg on the pad…':'',r.allNow?'All five star types! You are a Star Forger. +100 ✦ bonus':''].filter(Boolean).map(x=>`<p class="reward">${esc(x)}</p>`).join('');
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>${esc(h)}</h2><p>${p}</p><div class="stats">${stats}</div>${rew}
 <details><summary>Why does that happen?</summary><p>${why}</p><p class="model"><b>Model vs real sky:</b> real stars form inside clouds thousands of times bigger, which break into many clumps and make whole clusters, mostly small red dwarfs. Collapse takes hundreds of thousands of years, not 3 seconds. The numbers here are rounded textbook values for a star of that mass.</p></details>
 <div class="row"><button class="act" data-c="close">Keep exploring</button></div>`);}
function showLog(){const rows=ORDER.map(k=>`<p>${SAVE.stars[k]?'★':'☆'} ${SAVE.stars[k]?esc(TYPES[k].name)+` <span class="proto">made ${SAVE.stars[k]}×</span>`:'??? (not made yet)'}</p>`).join('');
 const next=ORDER.find(k=>!SAVE.stars[k]);const tip=!next?'You have made every type. Try to beat your brightest star!':next==='bd'?'Tip: what happens with a really tiny cloud?':next==='blue'?'Tip: what happens with a really huge cloud?':'Tip: try a cloud size you haven\'t tried yet.';
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Star Log ${ORDER.filter(k=>SAVE.stars[k]).length}/5</h2>${rows}<p class="model">${esc(tip)}</p><div class="row"><button class="act" data-c="close">OK</button></div>`);}
function cardOpen(html){$('#toast').classList.remove('on');const c=$('#card');c.innerHTML=html;c.classList.add('on');}
function hideCard(){$('#card').classList.remove('on');}
$('#card').addEventListener('click',e=>{if(e.target.closest('[data-c=close]'))hideCard();const c=e.target.closest('[data-cmp]');if(c&&W.lab){const [a,b]=c.dataset.cmp.split(',');compareRocks(W,a,b);}if(e.target.closest('[data-log]'))showRockLog();});

/* ---------- toast and hints ---------- */
// a hint that never covers another message: it waits until nothing else is showing (and gives up after a while)
function softToast(t,ms,done,tries=0){setTimeout(()=>{if($('#toast').classList.contains('on')||LX||busy){if(tries<12)softToast(t,ms,done,tries+1);return;}toast(t,ms);if(done)done();},tries?2500:3000);}
let toastTimer=0;function toastPlace(){const bc=$('#benchCard'),ob=$('#obs'),up=bc.classList.contains('on')?bc:ob&&ob.classList.contains('on')?ob:null;$('#toast').style.top=up?Math.round(up.getBoundingClientRect().bottom+8)+'px':'';}   // a message sits under the station card, never behind it
function toast(t,ms=3800){const el=$('#toast');el.textContent=t;toastPlace();el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),ms);}
let hintOn=false;function hint(on){hintOn=on;}

/* ---------- Moon Base: a low-gravity playground and the Lunar Drop Tower ---------- */
const GRAV_HOME=24;          // the neighbourhood's (game-tuned) gravity, m/s²
const GRAV_MOON=GRAV_HOME/6; // the Moon pulls 1/6 as hard, like the real Moon (1.62 vs 9.81 m/s²)
function moonTex(){const t=softTex('#9796a8',[['rgba(205,203,220,.35)',24,16,44],['rgba(70,68,88,.28)',22,12,38]],[['rgba(255,255,255,.35)',30,1.1],['rgba(60,58,75,.3)',30,1.5]]);
 // a few soft craterlets painted into the regolith
 const g=t.image.getContext('2d');let sd=3;const r=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};for(let i=0;i<7;i++){const x=r()*256,y=r()*256,rad=5+r()*12;g.lineWidth=2.5;g.strokeStyle='rgba(70,68,88,.35)';g.beginPath();g.arc(x,y,rad,0,TAU);g.stroke();g.strokeStyle='rgba(230,228,240,.35)';g.beginPath();g.arc(x-1.2,y-1.2,rad,Math.PI*.9,Math.PI*1.7);g.stroke();}t.needsUpdate=true;return t;}
function crater(W,x,z,r){const s=W.scene,rim=mesh(new T.TorusGeometry(r,Math.max(.25,r*.12),8,40),mat(0x9d9cae),x,0,z,s);rim.rotation.x=PI/2;rim.scale.z=.6;
 const fl=mesh(new T.CircleGeometry(r*.96,36),mat(0x6f6e82),x,.014,z,s);fl.rotation.x=-PI/2;}
function crystal(W,id,x,y,z){const g=new T.Group();g.position.set(x,y,z);W.scene.add(g);
 const st=mesh(new T.OctahedronGeometry(.42,0),new T.MeshBasicMaterial({color:0x7dffd2}),0,0,0,g);st.scale.y=1.5;g.add(glow(0x7dffd2,2.2,.9));
 const beam=mesh(new T.CylinderGeometry(.07,.07,y,8,1,true),new T.MeshBasicMaterial({color:0x7dffd2,transparent:true,opacity:.28,depthWrite:false,blending:T.AdditiveBlending}),x,y/2,z,W.scene);
 const got=SAVE.moon.got.includes(id);g.visible=!got;beam.visible=!got;W.sparkles.push({g,st,beam,x,z,y,got,id,kind:'crystal'});}
function makeHammer(){const g=new T.Group();mesh(new T.BoxGeometry(.36,.17,.17),TM({color:0x8c96aa}),0,.085,0,g);
 mesh(new T.CylinderGeometry(.045,.045,.62,10),mat(0xa0522d),0,.48,0,g);g.userData={m:1.32,name:'hammer'};return g;}
function makeFeather(){const g=new T.Group();mesh(new T.CylinderGeometry(.012,.02,.62,6),mat(0xf2f0f8),0,.31,0,g);
 const v=mesh(new T.SphereGeometry(.5,14,10),TM({color:0xfff6e6,side:T.DoubleSide}),0,.4,0,g);v.scale.set(.2,.48,.03);
 const tip=mesh(new T.SphereGeometry(.5,10,8),mat(0xc9a27a),0,.62,0,g);tip.scale.set(.12,.12,.025);g.userData={m:.03,name:'feather'};return g;}
function buildMoon(){const W=newWorld('moon'),s=W.scene;W.grav=GRAV_MOON;
 sky(W,0x04030c,0x0b0a1a,48,130);
 s.add(new T.HemisphereLight(0xb8bdd8,0x1c1a26,.9));const sun=new T.DirectionalLight(0xffffff,2.7);sun.position.set(-26,20,12);s.add(sun);
 // Earth hanging in the black sky
 const earth=mesh(new T.SphereGeometry(10,32,20),new T.MeshBasicMaterial({color:0x3d8bff,fog:false}),55,42,-115,s);
 for(const [a,b,r] of [[.3,.2,4],[-.4,-.1,3.2],[.1,-.5,2.6]]){const l=mesh(new T.SphereGeometry(r,16,12),new T.MeshBasicMaterial({color:0x5fd18a,fog:false}),55+Math.sin(a)*9.2,42+Math.sin(b)*9.2,-115+8.6,s);l.scale.z=.25;}
 const eg=glow(0x7fb8ff,34,.45);eg.material.fog=false;eg.position.set(55,42,-115);s.add(eg);
 const gt=moonTex();gt.repeat.set(16,16);const ground=mesh(new T.PlaneGeometry(130,130),TM({map:gt}),0,0,0,s);ground.rotation.x=-PI/2;
 const rockM=TM({color:0x9a98aa,flatShading:true}),darkRock=TM({color:0x7a788c,flatShading:true});
 // craters (the big one has a central peak you can climb)
 for(const [x,z,r] of [[-10,-5,6.5],[4,-9,2.6],[-3,-19,3.4],[20,-14,2],[-20,-14,2.8],[7,11,1.6]])crater(W,x,z,r);
 const peak=mesh(new T.CylinderGeometry(1.3,2.3,2.4,7),darkRock,-10,1.2,-5,s);W.circles.push({x:-10,z:-5,r:1.5,top:2.4});
 // a flat-topped mesa and a hop path of rock pillars
 solid(W,4.4,5,4.4,rockM,9,1,0,{fade:true});
 const pil=[[13.5,-5.5,2],[16,-10,3.5],[15,-15,5],[11.5,-19,6.5]];pil.forEach(([x,z,t])=>solid(W,2.2,t,2.2,rockM,x,z,0,{fade:true}));
 // low rocks to scramble on
 for(const [x,z,t,w] of [[3,4,.6,1.6],[-3,-2,1.2,1.4],[6,-3,.8,1.2],[-15,-1,1.4,1.6]])solid(W,w,t,w,darkRock,x,z);
 // boulder ring (one instanced mesh = one draw call)
 const bg=new T.DodecahedronGeometry(1,0),ring=new T.InstancedMesh(bg,rockM,40),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
 for(let i=0;i<40;i++){const a=i/40*TAU,r=32+((i*7)%3),sz=1.5+((i*13)%10)/6;e.set(i,i*2,0);q.setFromEuler(e);m4.compose(new T.Vector3(Math.cos(a)*r,sz*.55,Math.sin(a)*r),q,new T.Vector3(sz,sz,sz));ring.setMatrixAt(i,m4);}s.add(ring);
 const sm=new T.InstancedMesh(bg,darkRock,11);const rocks=[[-2,19,.5],[5,16,.4],[-14,-10,.6],[-1,-12,.45],[20,-2,.7],[2,-24,.5],[-12,18,.4],[-7,-22,.5],[-25,-6,.5],[9,-25,.6],[24,-8,.5]];
 rocks.forEach(([x,z,sz],i)=>{e.set(i,i*3,0);q.setFromEuler(e);m4.compose(new T.Vector3(x,sz*.5,z),q,new T.Vector3(sz,sz,sz));sm.setMatrixAt(i,m4);W.circles.push({x,z,r:sz*.85,top:sz*.9});});s.add(sm);
 W.bound={x:0,z:0,r:29};
 // habitat dome and solar panels (scenery)
 const dome=mesh(new T.SphereGeometry(2.6,24,14,0,TAU,0,PI/2),fmat(0xeef0f8),10,0,21.5,s);W.fade.push(dome);W.circles.push({x:10,z:21.5,r:2.6,top:9});
 for(const a of[3.5,4.4,5.3]){const w=mesh(new T.CircleGeometry(.32,14),new T.MeshBasicMaterial({color:0xffe6a8}),10+Math.cos(a)*2.55,1.4,21.5+Math.sin(a)*2.55,s);w.lookAt(10+Math.cos(a)*9,1.4,21.5+Math.sin(a)*9);}
 for(let i=0;i<3;i++){const px=4,pz=21+i*2.2;mesh(new T.CylinderGeometry(.06,.06,1.2,6),mat(0x9aa3c2),px,.6,pz,s);const pnl=mesh(new T.BoxGeometry(1.8,.06,1.1),mat(0x2b4a9a),px,1.25,pz,s);pnl.rotation.z=.5;W.circles.push({x:px,z:pz,r:.6,top:9});}
 // landing pad and the rocket home
 mesh(new T.CylinderGeometry(2.4,2.5,.3,32),mat(0x9aa3c2),-6,.15,17,s);W.circles.push({x:-6,z:17,r:2.4,top:.3});
 makeRocket(W,-6,17);const hl=label('🚀 Home',{border:'#45d6a6',h:.5});hl.position.set(-6,5,17);s.add(hl);
 W.items.push({id:'rocket',x:-6,z:17,size:2.4,reach:1.6,cue:true,top:5.6,label:()=>'Board the rocket home to the neighbourhood',ok:()=>true,act:()=>travel('outdoor')});
 // three Moon crystals: on the mesa, at the top of the pillar path, and high above the crater's peak
 crystal(W,'mA',9,5.9,1);crystal(W,'mB',11.5,7.4,-19);crystal(W,'mC',-10,11.6,-5);
 // Lunar Drop Tower: a hammer (1.32 kg) and a feather (0.03 kg) released together from 6 m
 const tx=-5,tz=5,H=8,post=mat(0x5a5f78);
 for(const sx of[-1.4,1.4]){mesh(new T.BoxGeometry(.25,H,.25),post,tx+sx,H/2,tz,s);W.circles.push({x:tx+sx,z:tz,r:.25,top:9});}
 mesh(new T.BoxGeometry(3.3,.25,.4),post,tx,H,tz,s);mesh(new T.BoxGeometry(3.6,.1,1.6),mat(0x3a3f58),tx,.05,tz,s);
 for(let m=0;m<=6;m++)mesh(new T.BoxGeometry(.35,.04,.05),new T.MeshBasicMaterial({color:m%3===0?0xffd76a:0xcfc3ff}),tx+1.4,.1+m,tz+.15,s);
 const l6=label('6 m',{border:'#ffd76a',h:.34});l6.position.set(tx+2.05,6.1,tz);s.add(l6);const l0=label('0 m',{border:'#ffd76a',h:.34});l0.position.set(tx+2.05,.35,tz+.3);s.add(l0);
 const tl=label('Lunar Drop Tower',{border:'#ffd76a',h:.5});tl.position.set(tx,9.4,tz);s.add(tl);
 const hm=makeHammer(),fe=makeFeather(),y0=6.1,floor=.1;hm.scale.setScalar(1.8);fe.scale.setScalar(1.8);hm.position.set(tx-.55,y0,tz);fe.position.set(tx+.55,y0,tz);s.add(hm,fe);
 const lh=label('Hammer 1.32 kg',{border:'#9aa3c2',h:.3}),lf=label('Feather 0.03 kg',{border:'#9aa3c2',h:.3});lh.position.set(tx-.8,8.75,tz+.2);lf.position.set(tx+.8,8.75,tz+.2);s.add(lh,lf);
 const clamps=[];for(const ox of[-.55,.55]){const c=DYN(mesh(new T.BoxGeometry(.3,.12,.3),mat(0xff7fbf),tx+ox,H-.18,tz,s));clamps.push(c);}
 const con=new T.Group();con.position.set(tx,0,tz+2.4);s.add(con);mesh(new T.BoxGeometry(1.1,1,.6),mat(0x2a1f66),0,.5,0,con);
 const btn=mesh(new T.CylinderGeometry(.22,.22,.12,18),TM({color:0x45d6a6,emissive:0x45d6a6,emissiveIntensity:.5}),0,1.06,0,con);W.circles.push({x:tx,z:tz+2.4,r:.6,top:9});
 bake(con,[btn]);
 const D={state:'ready',t:0,objs:[hm,fe],y0,floor,tx,tz,clamps,btn,height:y0-floor,landT:null,clampY:H-.18};W.drop=D;
 W.items.push({id:'drop',x:tx,z:tz+2.4,size:.6,reach:1.5,cue:true,top:2.2,label:()=>D.state==='ready'?'Release the hammer (1.32 kg) and the feather (0.03 kg) together':D.state==='landed'?'Lift them back to the top (free, try again)':D.state==='falling'?'Watch them fall…':'Lifting…',
  ok:()=>D.state==='ready'||D.state==='landed',act:()=>D.state==='ready'?dropRelease(W):dropLift(W)});
 // the optional "why" sign
 mesh(new T.CylinderGeometry(.08,.08,1.8,8),mat(0x5a5f78),tx+3.4,.9,tz+2.6,s);W.circles.push({x:tx+3.4,z:tz+2.6,r:.15,top:9});
 const ws=label('Why? (optional)',{border:'#9ad7ff',h:.42});ws.position.set(tx+3.4,2.1,tz+2.6);s.add(ws);
 W.items.push({id:'why',x:tx+3.4,z:tz+2.6,size:.2,reach:1.4,cue:true,top:2.7,label:()=>'Read why they land together (optional)',ok:()=>true,act:()=>showDropWhy(W)});
 // WORLDv3: things to do here
 /* the field (r 7.4) covers the whole impact pad */ buildGravityPlayground(W,15,11,7.4);buildRocks(W);buildApollo(W);buildFootprints(W);
 const sp=new T.Group();sp.position.set(2.2,0,11.2);s.add(sp);mesh(new T.CylinderGeometry(.07,.07,2.6,6),mat(0x5a5f78),0,1.3,0,sp);W.circles.push({x:2.2,z:11.2,r:.12,top:9});
 [['Gravity Playground →',2.6],['Sample Lab ↓',2.15],['← Apollo Evidence Trail',1.7]].forEach(([t,y])=>{const l=label(t,{border:'#9ad7ff',h:.34});l.position.set(2.2,y,11.2);s.add(l);});
 W.spawn={x:0,z:13.5,f:PI};W.entries={outdoor:W.spawn};
 return W;}
function puff(W,x,y,z,c=0xcfcbd8){const g=glow(c,.6,.8);g.position.set(x,y,z);W.scene.add(g);W.fx.push({g,t:0});}
function dropRelease(W){const D=W.drop;if(D.state!=='ready')return;D.state='falling';
 // turn and lift the camera to watch the whole fall
 cam.focusYaw=Math.atan2(P.x-D.tx,P.z-D.tz);cam.focusT=1.2;cam.watchT=3.2;cam.watchY=3.4;D.t=0;D.landT=null;D.objs.forEach(o=>{o.userData.vy=0;o.userData.done=0;});D.clamps.forEach(c=>c.position.y+=.12);SFX.release();D.btn.position.y=1;setTimeout(()=>D.btn.position.y=1.06,180);}
function dropLift(W){const D=W.drop;if(D.state!=='landed')return;D.state='lifting';D.t=0;SFX.lift();}
function stepDrop(W,dt){const D=W.drop;if(!D)return;
 if(D.state==='falling'){D.t+=dt;let landed=0;
  for(const o of D.objs){if(o.userData.done){landed++;continue;}const F=o.userData.m*W.grav,a=F/o.userData.m; // weight ÷ mass: the same pull per kilogram for both
   o.userData.vy-=a*dt;o.position.y+=o.userData.vy*dt;if(o.position.y<=D.floor){o.position.y=D.floor;o.userData.done=D.t;landed++;puff(W,o.position.x,D.floor+.2,o.position.z);}}
  if(landed===D.objs.length){D.state='landed';const ts=D.objs.map(o=>o.userData.done);D.landT=ts;D.objs.forEach(o=>o.userData.done=0);SFX.thunk();SAVE.moon.drops++;persist();learnAct('drop');
   const t=Math.max(...ts);toast(`Thunk! The hammer and the feather landed at the same moment: 6 m in ${t.toFixed(1)} s.`,5000);}}
 else if(D.state==='lifting'){D.t+=dt;const k=ease(clamp(D.t/.9,0,1));D.objs.forEach(o=>o.position.y=lerp(D.floor,D.y0,k));if(k>=1){D.state='ready';D.clamps.forEach(c=>c.position.y=D.clampY);}}
}
function showDropWhy(W){const D=W.drop,h=D.height,tGame=Math.sqrt(2*h/GRAV_MOON),tHome=Math.sqrt(2*h/GRAV_HOME),tReal=Math.sqrt(2*h/1.62);
 cardOpen(`<button class="x" aria-label="Close" data-c="close">✕</button><h2>Why do they land together?</h2>
 <p>Gravity pulls harder on the heavy hammer, but the hammer is also harder to get moving, by exactly the same amount. So without air, every object speeds up at the same rate.</p>
 <p>On Earth, air pushes up on a feather and it drifts down slowly. The Moon has almost no air, so nothing slows the feather.</p>
 <details><summary>Model vs reality</summary><p class="model">Apollo 15 commander David Scott did this on the real Moon in 1971 with a hammer and a falcon feather. He let go from about 1.6 m (chest height), and they landed together. This tower is 6 m tall so the fall is easier to watch.</p>
 <p class="model">Real Moon gravity is 1.62 m/s², about 1/6 of Earth's 9.81. This game uses stronger, game-tuned gravity so things stay snappy, but the Moon Base pulls exactly 1/6 as hard as the neighbourhood. Here the 6 m drop takes ${tGame.toFixed(1)} s, it would take ${tHome.toFixed(1)} s with neighbourhood gravity, and about ${tReal.toFixed(1)} s on the real Moon.</p>
 <p class="model">Your jumps follow the same 1/6 rule, so they go about 6 times higher here. (In both places the captain falls a little faster than he rises: a game-feel tweak, kept the same on the Moon.)</p></details>
 <div class="row"><button class="act" data-c="close">OK</button></div>`);}
