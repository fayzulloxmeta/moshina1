'use strict';
/* ===== TURBO SAYOHAT ===== */
const $=i=>document.getElementById(i),qa=s=>document.querySelectorAll(s);
const R=16,CELL=76,N=10,CITY=N*CELL+R,TAU=Math.PI*2,V3=THREE.Vector3;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angd=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a};
const CARS=[
{n:'Chevrolet Cobalt',pr:0,v:42,ac:16,hd:1.0,c:'#d8d8d8',L:4.5,H:1.3,sp:0,f:105},
{n:'Chevrolet Malibu',pr:3000,v:47,ac:18,hd:1.0,c:'#1b3a6b',L:4.8,H:1.35,sp:0,f:95},
{n:'Toyota Supra',pr:8000,v:56,ac:23,hd:1.15,c:'#e8791a',L:4.4,H:1.2,sp:1,f:125},
{n:'BMW M5',pr:10000,v:58,ac:24,hd:1.1,c:'#2a6cff',L:4.9,H:1.4,sp:0,f:115},
{n:'Nissan GT-R',pr:14000,v:62,ac:27,hd:1.15,c:'#c9c9d2',L:4.7,H:1.3,sp:1,f:135},
{n:'Porsche 911',pr:16000,v:63,ac:27,hd:1.25,c:'#f2c200',L:4.5,H:1.25,sp:1,f:150},
{n:'Mercedes-Benz AMG',pr:18000,v:64,ac:28,hd:1.1,c:'#252525',L:4.8,H:1.35,sp:0,f:120},
{n:'Ferrari',pr:25000,v:70,ac:31,hd:1.3,c:'#e10600',L:4.6,H:1.2,sp:1,f:170},
{n:'Lamborghini Aventador',pr:30000,v:74,ac:33,hd:1.25,c:'#9be000',L:4.8,H:1.1,sp:1,f:160}];
const COLS=['#e10600','#ff7a00','#f2c200','#9be000','#00b86b','#00a3ff','#2a3cff','#7a2aff','#ff2a9d','#ffffff','#111111','#888888'];
let S=null;try{S=JSON.parse(localStorage.getItem('ts_save'))}catch(e){}
S=S||{coins:1500,sel:0,own:{0:{c:CARS[0].c,w:0,r:'#cccccc',n:0,s:0}},day:'',streak:0,pk:0};
const save=()=>{try{localStorage.setItem('ts_save',JSON.stringify(S))}catch(e){}};
const opt={day:true,wx:0,mus:true,snd:true};
const K={},T={};
let mode='menu',G={},tm=0,camMode=0,aiList=[],coins=[],traffic=[],peds=[];

/* ---------- Three setup ---------- */
const rd=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true});
rd.setPixelRatio(Math.min(devicePixelRatio||1,1.5));rd.shadowMap.enabled=true;rd.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.1,1400);
const hemi=new THREE.HemisphereLight(0xffffff,0x445566,.7),sun=new THREE.DirectionalLight(0xffffff,1.1);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const s=sun.shadow.camera;s.left=s.bottom=-80;s.right=s.top=80;s.near=1;s.far=400}
sc.add(hemi,sun,sun.target);
const orb=new THREE.Mesh(new THREE.SphereGeometry(30,16,12),new THREE.MeshBasicMaterial({fog:false}));sc.add(orb);
function resize(){rd.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const ground=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshStandardMaterial({color:0x2c2e33,roughness:.95}));
ground.rotation.x=-Math.PI/2;ground.position.set(CITY/2,0,CITY/2);ground.receiveShadow=true;sc.add(ground);
const city=new THREE.Group(),trG=new THREE.Group(),pedG=new THREE.Group(),coG=new THREE.Group(),arenaG=new THREE.Group(),garG=new THREE.Group();
sc.add(city,trG,pedG,coG,arenaG,garG);arenaG.visible=garG.visible=false;
const bmats=[],blk=[],statics=[],gas=[];
const P={x:0,z:0,h:0,v:0,st:0,nit:100,fuel:100,cd:0,foot:0,m:null,d:CARS[0],o:S.own[0],top:40,k:0};

/* weather particles */
const WN=1600,wg=new THREE.BufferGeometry(),wa=new Float32Array(WN*3);
for(let i=0;i<WN;i++){wa[i*3]=rnd(-40,40);wa[i*3+1]=rnd(0,40);wa[i*3+2]=rnd(-40,40)}
wg.setAttribute('position',new THREE.BufferAttribute(wa,3));
const wm=new THREE.PointsMaterial({size:.2,transparent:true,opacity:.85,color:0x9fc0ff}),wxp=new THREE.Points(wg,wm);
wxp.frustumCulled=false;wxp.visible=false;sc.add(wxp);

function env(){
  const d=opt.day,w=opt.wx,c=new THREE.Color(d?(w?0x9aa6b2:0x87ceeb):(w?0x0b0f1a:0x050914));
  sc.background=c;sc.fog=new THREE.Fog(c,w?30:150,w==1?250:w==2?320:700);
  hemi.intensity=d?.75:.3;sun.intensity=d?(w?.6:1.15):.28;sun.color.set(d?0xfff1d6:0x8aa0ff);
  orb.material.color.set(d?0xfff4c0:0xdde6ff);orb.visible=!w;
  bmats.forEach(m=>m.emissiveIntensity=d?0:1);
  if(P.m&&P.m.userData.hl)P.m.userData.hl.visible=!d;
  wxp.visible=w>0&&mode!='garage';wm.size=w==1?.18:.4;wm.color.set(w==1?0x9fc0ff:0xffffff);
  $('oDay').textContent=d?'☀️ Kunduz':'🌙 Tun';$('oWx').textContent='🌦 '+['Ochiq','Yomg‘ir','Qor'][w];
  $('oMus').textContent='🎵 Musiqa: '+(opt.mus?'ON':'OFF');$('oSnd').textContent='🔊 Ovoz: '+(opt.snd?'ON':'OFF');
}

/* ---------- Car model ---------- */
function makeCar(d,o,lite,hl){
  const g=new THREE.Group(),M=(c,m,r,e)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,emissive:e||0});
  const col=M(o.c,.7,.25),gl=M(0x1a2a3a,.9,.1),W=1.9,bh=d.H*.4,y0=.4;
  const add=(w,h,l,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),m);b.position.set(x,y,z);b.castShadow=true;g.add(b);return b};
  add(W,bh,d.L,col,0,y0+bh/2,0);
  const cl=d.L*(d.sp?.45:.52),cz=d.sp?-.2:-.3;
  add(W*.86,d.H*.38,cl,gl,0,y0+bh+d.H*.19,cz);
  add(W*.84,.07,cl*.85,col,0,y0+bh+d.H*.38,cz);
  if(!lite){
    const hm=M(0xffffee,0,.3,0xffffaa),tl=M(0xff1111,0,.3,0xff0000);
    [-.7,.7].forEach(x=>{add(.45,.16,.1,hm,x,y0+bh*.6,d.L/2);add(.5,.14,.1,tl,x,y0+bh*.6,-d.L/2)});
    if(d.sp){add(W*.9,.07,.4,col,0,y0+bh+.38,-d.L/2+.25);[-.6,.6].forEach(x=>add(.06,.3,.1,col,x,y0+bh+.2,-d.L/2+.25))}
  }
  const wi=o.w||0,wr=[.34,.37,.42][wi],wd=[.26,.3,.34][wi],tm_=M(0x0a0a0a,0,.9),rm=M(o.r||'#ccc',.9,.2);
  g.userData.wh=[];
  [[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([sx,sz])=>{
    const p=new THREE.Group(),s=new THREE.Group();p.position.set(sx*(W/2-.05),wr,sz*d.L*.31);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(wr,wr,wd,16),tm_);t.rotation.z=Math.PI/2;t.castShadow=true;s.add(t);
    if(!lite){const r=new THREE.Mesh(new THREE.CylinderGeometry(wr*.7,wr*.7,wd+.02,wi==1?6:wi==2?10:12),rm);r.rotation.z=Math.PI/2;s.add(r)}
    p.add(s);g.add(p);g.userData.wh.push({p,s,f:sz>0,r:wr});
  });
  if(hl){const sp=new THREE.SpotLight(0xfff2cc,1.6,90,.55,.5);sp.position.set(0,1,2);sp.target.position.set(0,0,22);g.add(sp,sp.target);g.userData.hl=sp;sp.visible=!opt.day}
  return g;
}
function animWheels(m,v,st,dt){m.userData.wh.forEach(w=>{w.s.rotation.x+=v*dt/w.r;if(w.f)w.p.rotation.y=st})}

/* ---------- City ---------- */
function winTex(em){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.fillStyle=em?'#000':'#9aa3ad';x.fillRect(0,0,64,64);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){x.fillStyle=em?(Math.random()<.6?'#ffd98a':'#000'):'#1d2733';x.fillRect(i*16+4,j*16+4,9,9)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
const LA=new THREE.MeshBasicMaterial({color:0x00ff44}),LB=new THREE.MeshBasicMaterial({color:0xff2222});
function box(w,h,d,m,x,y,z,p){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;(p||city).add(o);return o}
function buildCity(){
  let s0=7;const rs=()=>(s0=(s0*16807)%2147483647)/2147483647;
  const wmap=winTex(0),wem=winTex(1),Mt=(c,r)=>new THREE.MeshStandardMaterial({color:c,roughness:r||.9});
  const sw=Mt(0x8a8d92),grass=Mt(0x2f7a3a),lot=Mt(0x3b3f48),trunk=Mt(0x5a3a1e),leaf=Mt(0x1f8f3a),white=Mt(0xeeeeee),red=Mt(0xd62020),line=new THREE.MeshBasicMaterial({color:0xffffff});
  for(let cx=0;cx<N;cx++){blk[cx]=[];for(let cz=0;cz<N;cz++){
    const t=(cx*3+cz*5+cx*cz)%9,x0=cx*CELL+R,z0=cz*CELL+R,s=CELL-R,mx=x0+s/2,mz=z0+s/2;
    blk[cx][cz]=t<6?0:t;
    box(s,.3,s,t==6?grass:t==8?lot:sw,mx,.15,mz);
    if(t<6){
      const w=s-4-rs()*3,d=s-4-rs()*3,h=18+rs()*70;
      const m=new THREE.MeshStandardMaterial({map:wmap,emissiveMap:wem,emissive:0xffffff,emissiveIntensity:0,color:new THREE.Color().setHSL(rs(),.15,.62)});bmats.push(m);
      const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;
      for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/12,u.getY(i)*h/12);
      const o=new THREE.Mesh(g,m);o.position.set(mx,h/2+.3,mz);o.castShadow=o.receiveShadow=true;city.add(o);
    }else if(t==6){
      for(let i=0;i<10;i++){const x=x0+4+rs()*(s-8),z=z0+4+rs()*(s-8);box(.5,3,.5,trunk,x,1.8,z);
        const l=new THREE.Mesh(new THREE.SphereGeometry(2.4,8,6),leaf);l.position.set(x,5,z);l.castShadow=true;city.add(l);statics.push({x,z,r:.8})}
    }else if(t==7){
      gas.push({x:mx,z:mz});box(24,.5,14,white,mx,5.5,mz);
      [-1,1].forEach(i=>[-1,1].forEach(j=>box(.6,5.5,.6,white,mx+i*10,3,mz+j*5)));
      [-1,1].forEach(i=>{box(.9,1.6,.9,red,mx+i*5,1.1,mz);statics.push({x:mx+i*5,z:mz,r:1})});
      box(.4,10,.4,white,mx+20,5,mz+20);box(5,2.5,.4,red,mx+20,10,mz+20);
    }else{
      for(let k=0;k<4;k++){const x=x0+10+k*12,z=z0+12,dd=CARS[(rs()*9)|0],m=makeCar(dd,{c:COLS[(rs()*12)|0],w:0},1);
        m.position.set(x,.3,z);city.add(m);statics.push({x,z:z-1.3,r:1.2},{x,z:z+1.3,r:1.2})}
      for(let k=0;k<6;k++)box(.2,.02,6,line,x0+4+k*10,.32,z0+12);
    }
  }}
  // lane dashes
  const pts=[];for(let i=0;i<=N;i++)for(let p=4;p<CITY;p+=9){if(p%CELL<R)continue;pts.push([p,i*CELL+R/2,1],[i*CELL+R/2,p,0])}
  const dg=new THREE.PlaneGeometry(.35,3.5);dg.rotateX(-Math.PI/2);
  const di=new THREE.InstancedMesh(dg,new THREE.MeshBasicMaterial({color:0xe8e8d0}),pts.length),dm=new THREE.Object3D();
  pts.forEach((q,i)=>{dm.position.set(q[0],.03,q[1]);dm.rotation.y=q[2]?Math.PI/2:0;dm.updateMatrix();di.setMatrixAt(i,dm.matrix)});city.add(di);
  // poles, lights, signs
  const sc2=document.createElement('canvas');sc2.width=sc2.height=64;const cx2=sc2.getContext('2d');
  cx2.fillStyle='#fff';cx2.beginPath();cx2.arc(32,32,31,0,TAU);cx2.fill();cx2.strokeStyle='#d00';cx2.lineWidth=7;cx2.beginPath();cx2.arc(32,32,26,0,TAU);cx2.stroke();
  cx2.fillStyle='#000';cx2.font='bold 28px sans-serif';cx2.textAlign='center';cx2.fillText('50',32,42);
  const n2=(N+1)*(N+1),PI=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.12,6,6),Mt(0x555555),n2*4),
    LI=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.9,.5),LA,n2),LJ=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.9,.5),LB,n2),
    SI=new THREE.InstancedMesh(new THREE.CircleGeometry(.7,16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc2),side:THREE.DoubleSide}),n2*2);
  let pi=0,li=0,si=0;const ob=new THREE.Object3D(),put=(I,i,x,y,z,ry)=>{ob.position.set(x,y,z);ob.rotation.y=ry||0;ob.updateMatrix();I.setMatrixAt(i,ob.matrix)};
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){
    const cx=i*CELL+R/2,cz=j*CELL+R/2,o=R/2+1;
    put(PI,pi++,cx+o,3,cz+o);put(PI,pi++,cx-o,3,cz-o);put(PI,pi++,cx+o,3,cz-o);put(PI,pi++,cx-o,3,cz+o);
    put(LI,li,cx+o,6.2,cz+o);put(LJ,li,cx-o,6.2,cz-o);li++;
    put(SI,si++,cx+o,5.5,cz-o,((i+j)%2)*Math.PI/2);put(SI,si++,cx-o,5.5,cz+o,((i+j)%2)*Math.PI/2);
  }
  city.add(PI,LI,LJ,SI);
  // start / finish line
  const fc=document.createElement('canvas');fc.width=64;fc.height=16;const f=fc.getContext('2d');
  for(let i=0;i<16;i++)for(let j=0;j<4;j++){f.fillStyle=(i+j)%2?'#fff':'#000';f.fillRect(i*4,j*4,4,4)}
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(4,R),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(fc)}));
  fl.rotation.x=-Math.PI/2;fl.position.set(WP[0][0],.05,WP[0][1]);city.add(fl);
  bakeMap();
}
const WP=[[1,1],[8,1],[8,8],[1,8]].map(([i,j])=>[i*CELL+R/2,j*CELL+R/2]);
const mm=document.createElement('canvas');mm.width=mm.height=140;
function bakeMap(){
  const x=mm.getContext('2d'),k=140/CITY;x.fillStyle='#2b2e36';x.fillRect(0,0,140,140);
  for(let cx=0;cx<N;cx++)for(let cz=0;cz<N;cz++){const t=blk[cx][cz];x.fillStyle=t==0?'#5a6070':t==6?'#2f6b3a':t==7?'#d4a017':'#444a58';x.fillRect((cx*CELL+R)*k,(cz*CELL+R)*k,(CELL-R)*k,(CELL-R)*k)}
}

/* ---------- Traffic & pedestrians ---------- */
function buildTraffic(){
  for(let i=0;i<16;i++){
    const d=CARS[(Math.random()*9)|0],m=makeCar(d,{c:COLS[(Math.random()*12)|0],w:0},1);trG.add(m);
    const a={m,ax:i%2,dir:Math.random()<.5?1:-1,line:1+((Math.random()*(N-1))|0),p:rnd(0,CITY),v:rnd(10,18),x:0,z:0,h:0};traffic.push(a);
  }
  for(let i=0;i<24;i++){
    const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,1.3,8),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(Math.random(),.6,.5)}));
    b.position.y=.8;const h=new THREE.Mesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshStandardMaterial({color:0xe0b090}));h.position.y=1.65;g.add(b,h);pedG.add(g);
    peds.push({m:g,ax:i%2,dir:Math.random()<.5?1:-1,line:(Math.random()*N)|0,p:rnd(0,CITY),sp:rnd(1.2,2)});
  }
}
function updTraffic(dt){
  traffic.forEach(a=>{
    a.p+=a.dir*a.v*dt;if(a.p>CITY)a.p=0;if(a.p<0)a.p=CITY;
    const c=a.line*CELL+R/2;
    if(a.ax==0){a.x=a.p;a.z=c+a.dir*4;a.h=a.dir>0?Math.PI/2:-Math.PI/2}else{a.z=a.p;a.x=c-a.dir*4;a.h=a.dir>0?0:Math.PI}
    a.m.position.set(a.x,0,a.z);a.m.rotation.y=a.h;animWheels(a.m,a.v,0,dt);
  });
  peds.forEach(a=>{
    a.p+=a.dir*a.sp*dt;if(a.p>CITY)a.p=0;if(a.p<0)a.p=CITY;
    const e=a.line*CELL+R+1.5;a.m.position.set(a.ax?e:a.p,Math.abs(Math.sin(tm*6+a.p))*.06,a.ax?a.p:e);a.m.rotation.y=a.ax?(a.dir>0?0:Math.PI):(a.dir>0?Math.PI/2:-Math.PI/2);
  });
}

/* ---------- Audio ---------- */
const A={ctx:null};
function initAudio(){
  if(A.ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  const c=A.ctx=new AC();A.master=c.createGain();A.master.gain.value=opt.snd?.8:0;A.master.connect(c.destination);
  A.mg=c.createGain();A.mg.gain.value=.1;A.mg.connect(A.master);
  A.o1=c.createOscillator();A.o1.type='sawtooth';A.o2=c.createOscillator();A.o2.type='square';
  A.lp=c.createBiquadFilter();A.lp.type='lowpass';A.lp.frequency.value=500;A.eg=c.createGain();A.eg.gain.value=0;
  A.o1.connect(A.lp);A.o2.connect(A.lp);A.lp.connect(A.eg);A.eg.connect(A.master);A.o1.start();A.o2.start();
  const b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const nz=(fq,q,ty)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const f=c.createBiquadFilter();f.type=ty||'bandpass';f.frequency.value=fq;f.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(A.master);s.start();return g};
  A.skid=nz(1800,3);A.nitro=nz(3000,.7,'highpass');A.rain=nz(4500,.4);
}
function tone(f,d,ty,v,del,mus){
  if(!A.ctx)return;const c=A.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+(del||0);
  o.type=ty||'sine';o.frequency.value=f;g.gain.setValueAtTime(v||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g);g.connect(mus?A.mg:A.master);o.start(t);o.stop(t+d+.05);
}
const sCoin=()=>{tone(988,.08,'sine',.25);tone(1319,.25,'sine',.25,.08)},sHorn=()=>{tone(415,.5,'square',.15);tone(523,.5,'square',.15)},
  sThud=()=>tone(70,.25,'sawtooth',.5),sBeep=(f,d)=>tone(f,d||.2,'square',.2);
let ms=0;setInterval(()=>{
  if(!A.ctx||!opt.mus)return;const root=[110,87.3,98,82.4][(ms>>4)&3],ar=[1,1.5,2,3,2,1.5,2,2.5];
  if(ms%4==0)tone(root,.5,'triangle',.7,0,1);tone(root*2*ar[ms&7],.18,'square',.22,0,1);ms++;
},230);
function engSound(th,sk,nit,on){
  if(!A.ctx)return;const t=A.ctx.currentTime;
  if(!on){A.eg.gain.setTargetAtTime(0,t,.1);A.skid.gain.setTargetAtTime(0,t,.1);A.nitro.gain.setTargetAtTime(0,t,.1);return}
  const r=clamp(Math.abs(P.v)/(P.top*1.1),0,1),gr=Math.min(4,Math.floor(r*5)),fr=r*5-gr,f=P.d.f*(.55+gr*.13+fr*.9);
  A.o1.frequency.setTargetAtTime(f,t,.05);A.o2.frequency.setTargetAtTime(f*.5,t,.05);
  A.lp.frequency.setTargetAtTime(350+th*1400+r*600,t,.08);A.eg.gain.setTargetAtTime(.06+th*.1,t,.08);
  A.skid.gain.setTargetAtTime(sk?.18:0,t,.05);A.nitro.gain.setTargetAtTime(nit?.15:0,t,.05);
  A.rain.gain.setTargetAtTime(opt.wx==1?.05:0,t,.3);
}

/* ---------- UI helpers ---------- */
const scr=id=>{qa('.scr').forEach(s=>s.classList.add('hide'));if(id)$(id).classList.remove('hide')};
let tT=0;function toast(t,ms_){const e=$('toast');e.textContent=t;e.classList.add('s');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('s'),ms_||1500)}
function updCoins(){qa('.cn').forEach(e=>e.textContent=Math.floor(S.coins))}
const touchy=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
function showHud(on){$('hud').classList.toggle('hide',!on);$('touch').classList.toggle('hide',!(on&&touchy))}

/* ---------- Player ---------- */
const fp={m:null,x:0,z:0,h:0};
{const g=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,1.3,8),new THREE.MeshStandardMaterial({color:0xff6600})),h=new THREE.Mesh(new THREE.SphereGeometry(.27,8,6),new THREE.MeshStandardMaterial({color:0xe0b090}));
  b.position.y=.8;h.position.y=1.7;b.castShadow=true;g.add(b,h);g.visible=false;sc.add(g);fp.m=g}
function spawnP(x,z,h){
  if(P.m)sc.remove(P.m);const d=CARS[S.sel],o=S.own[S.sel];
  P.d=d;P.o=o;P.m=makeCar(d,o,0,true);sc.add(P.m);P.m.visible=true;
  Object.assign(P,{x,z,h,v:0,st:0,nit:100,fuel:100,cd:0,foot:0,k:0,top:d.v*(1+.04*o.s)});fp.m.visible=false;env();
}
const inp=()=>({g:K.KeyW||K.ArrowUp||T.gas,b:K.KeyS||K.ArrowDown||T.br,l:K.KeyA||K.ArrowLeft||T.l,r:K.KeyD||K.ArrowRight||T.r,hb:K.Space,n:K.ShiftLeft||K.ShiftRight||T.nit});
function hitB(p){
  const cx=Math.floor(p.x/CELL),cz=Math.floor(p.z/CELL);
  if(cx<0||cz<0||cx>=N||cz>=N||blk[cx][cz])return 0;
  const lx=p.x-cx*CELL,lz=p.z-cz*CELL;if(lx<R+2||lz<R+2)return 0;
  const d=[lx-R-2,CELL-lx,lz-R-2,CELL-lz],m=Math.min(...d),i=d.indexOf(m);
  if(i==0)p.x-=m+.1;else if(i==1)p.x+=m+.1;else if(i==2)p.z-=m+.1;else p.z+=m+.1;return 1;
}
function dyn(){
  const l=mode=='park'?G.obs||[]:statics.slice();
  if(mode=='free')traffic.forEach(a=>{l.push({x:a.x+Math.sin(a.h)*1.3,z:a.z+Math.cos(a.h)*1.3,r:1.1},{x:a.x-Math.sin(a.h)*1.3,z:a.z-Math.cos(a.h)*1.3,r:1.1})});
  if(mode=='race')aiList.forEach(a=>l.push({x:a.x,z:a.z,r:1.5}));
  return l;
}
function collide(o,obs){
  let hit=0;
  for(const k of [-1.6,0,1.6]){
    const q={x:o.x+Math.sin(o.h)*k,z:o.z+Math.cos(o.h)*k},qx=q.x,qz=q.z;
    if(mode!='park'&&hitB(q)){o.x+=q.x-qx;o.z+=q.z-qz;hit=1}
    for(const c of obs){const dx=q.x-c.x,dz=q.z-c.z,dd=Math.hypot(dx,dz),rr=c.r+1;if(dd<rr&&dd>.001){const f=(rr-dd)/dd;o.x+=dx*f;o.z+=dz*f;q.x+=dx*f;q.z+=dz*f;hit=1}}
  }
  const lim=mode=='park'?[AC_.x-66,AC_.x+66,AC_.z-66,AC_.z+66]:[3,CITY-3,3,CITY-3];
  if(o.x<lim[0]||o.x>lim[1]||o.z<lim[2]||o.z>lim[3]){o.x=clamp(o.x,lim[0],lim[1]);o.z=clamp(o.z,lim[2],lim[3]);hit=1}
  return hit;
}
const AC_={x:-180,z:80};
function drive(dt){
  const I=inp(),d=P.d,o=P.o,lock=G.lock||P.foot;
  const g=I.g&&!lock&&(mode!='free'||P.fuel>0),br=I.b&&!lock,sx=lock?0:(I.l?1:0)-(I.r?1:0);
  const nitro=!!(I.n&&g&&o.n>0&&P.nit>0),top=P.top*(nitro?1.25:1),ac=d.ac*(nitro?1.5+.12*o.n:1);
  if(g)P.v+=ac*(1-clamp(P.v,0,1e9)/top)*dt*(P.v<0?2:1);
  else if(!br)P.v-=P.v*.25*dt+Math.sign(P.v)*1.5*dt;
  if(br){if(P.v>.5)P.v-=45*dt;else P.v=Math.max(P.v-ac*.45*dt,-14)}
  if(I.hb&&!lock)P.v-=P.v*1.6*dt;
  if(!g&&!br&&Math.abs(P.v)<.4)P.v=0;
  if(nitro)P.nit-=30*dt;else P.nit=Math.min(100,P.nit+(5+o.n*2)*dt);
  P.st+=(sx*.5/(1+Math.abs(P.v)/14)-P.st)*Math.min(1,dt*9);
  P.h+=P.v*Math.tan(P.st)/2.7*d.hd*(I.hb?1.5:1)*dt;
  P.x+=Math.sin(P.h)*P.v*dt;P.z+=Math.cos(P.h)*P.v*dt;
  if(mode=='free')P.fuel=Math.max(0,P.fuel-(.05+Math.abs(P.v)*.006)*dt);
  P.cd-=dt;G.pcd-=dt;
  if(collide(P,dyn())){
    if(P.cd<=0&&Math.abs(P.v)>1){P.cd=.4;sThud();P.v*=-.35;
      if(mode=='park'&&G.pcd<=0&&!G.done){G.pcd=1;G.pen++;G.t-=3;S.coins=Math.max(0,S.coins-30);save();toast('To‘qnashuv! −3s −30🪙',900)}}
    else P.v*=.92;
  }
  const sk=(br&&Math.abs(P.v)>15)||(I.hb&&Math.abs(P.v)>10)||(Math.abs(P.st)>.12&&Math.abs(P.v)>25);
  engSound(g?1:0,sk,nitro,mode!='menu'&&mode!='garage'&&!P.foot);
  P.m.position.set(P.x,0,P.z);P.m.rotation.y=P.h;animWheels(P.m,P.v,P.st,dt);
  return nitro;
}
function walk(dt){
  const I=inp();fp.h+=((I.l?1:0)-(I.r?1:0))*2.2*dt;
  const v=I.g?6:I.b?-3:0;fp.x+=Math.sin(fp.h)*v*dt;fp.z+=Math.cos(fp.h)*v*dt;hitB(fp);
  fp.x=clamp(fp.x,3,CITY-3);fp.z=clamp(fp.z,3,CITY-3);
  fp.m.position.set(fp.x,Math.abs(v)>0?Math.abs(Math.sin(tm*9))*.08:0,fp.z);fp.m.rotation.y=fp.h;
}
function toggleFoot(){
  if(mode!='free'||!P.m)return;
  if(!P.foot){if(Math.abs(P.v)>3)return toast('Avval to‘xtang');P.foot=1;P.v=0;fp.x=P.x-Math.cos(P.h)*2.6;fp.z=P.z+Math.sin(P.h)*2.6;fp.h=P.h;fp.m.visible=true;toast('Piyoda · E — mashinaga chiqish')}
  else if(Math.hypot(fp.x-P.x,fp.z-P.z)<5){P.foot=0;fp.m.visible=false}else toast('Mashinaga yaqinroq boring');
}

/* ---------- Coins ---------- */
const coGeo=new THREE.CylinderGeometry(.7,.7,.15,16);coGeo.rotateX(Math.PI/2);
const coM=new THREE.MeshStandardMaterial({color:0xffc400,metalness:1,roughness:.2,emissive:0x553300});
function coinAt(x,z){const m=new THREE.Mesh(coGeo,coM);m.position.set(x,1.2,z);coG.add(m);coins.push(m);return m}
function rcoin(m){const j=(Math.random()*(N+1))|0,p=rnd(10,CITY-10),o=rnd(-5,5);if(Math.random()<.5)m.position.set(p,1.2,j*CELL+R/2+o);else m.position.set(j*CELL+R/2+o,1.2,p)}
function clearCoins(){coins.forEach(c=>coG.remove(c));coins=[]}
function updCoinsWorld(dt){
  const tx=P.foot?fp.x:P.x,tz=P.foot?fp.z:P.z;
  coins.forEach(c=>{
    if(!c.visible)return;c.rotation.y+=dt*3;c.position.y=1.2+Math.sin(tm*3+c.position.x)*.15;
    if(Math.hypot(c.position.x-tx,c.position.z-tz)<3.5){
      S.coins+=10;G.gain+=10;sCoin();save();updCoins();$('gain').textContent='+'+G.gain;
      if(mode=='free')rcoin(c);else c.visible=false;
    }
  });
}

/* ---------- Game modes ---------- */
function toMenu(){
  mode='menu';G={};scr('menu');showHud(false);city.visible=trG.visible=pedG.visible=ground.visible=true;arenaG.visible=garG.visible=false;
  clearCoins();aiList.forEach(a=>sc.remove(a.m));aiList=[];if(P.m)P.m.visible=false;fp.m.visible=false;P.foot=0;engSound(0,0,0,false);env();updCoins();
}
function start(m,lv){
  scr(null);mode=m;G={lock:0,gain:0,pen:0,lv:lv||0,pcd:0};$('gain').textContent='';
  city.visible=m!='park';arenaG.visible=m=='park';trG.visible=pedG.visible=m=='free';garG.visible=false;ground.visible=true;
  clearCoins();aiList.forEach(a=>sc.remove(a.m));aiList=[];showHud(true);$('mini').style.display=m=='park'?'none':'block';
  $('fb').parentNode.style.display=m=='free'?'block':'none';
  if(m=='free'){spawnP(5*CELL+R/2,5*CELL+R/2+4,Math.PI/2);for(let i=0;i<60;i++)rcoin(coinAt(0,0))}
  else if(m=='race')startRace();else startPark(lv);
  env();
}
function startRace(){
  G.lap=2;G.t=0;G.cd=4;G.lc=9;G.fin=0;G.lock=1;
  const row=i=>[WP[0][0]-12-Math.floor(i/2)*9,WP[0][1]+(i%2?-3.6:3.6)],r1=row(1);
  spawnP(r1[0],r1[1],Math.PI/2);
  const pool=CARS.filter((_,i)=>i!=S.sel);
  [0,2,3].forEach((slot,n)=>{
    const d=pool[(Math.random()*pool.length)|0],m=makeCar(d,{c:COLS[(Math.random()*12)|0],w:0},1),r=row(slot);sc.add(m);
    aiList.push({m,d,x:r[0],z:r[1],h:Math.PI/2,v:0,k:0,top:d.v*[.82,.88,.93][n],name:d.n,fin:0});
  });
  for(let s=0;s<4;s++){const a=WP[s],b=WP[(s+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let d=60;d<L-40;d+=38){const f=d/L,o=rnd(-4,4),x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;coinAt(x+(a[0]==b[0]?o:0),z+(a[1]==b[1]?o:0))}}
}
const prog=o=>o.k+1-clamp(Math.hypot(WP[(o.k+1)%4][0]-o.x,WP[(o.k+1)%4][1]-o.z)/532,0,1);
function raceUpd(dt){
  if(G.cd>0){
    G.cd-=dt;const c=Math.ceil(G.cd);
    if(c!=G.lc){G.lc=c;if(c>0&&c<4){sBeep(440);toast(String(c),900)}else if(c<=0){sBeep(880,.7);toast('GO!',900)}}
    if(G.cd<=0)G.lock=0;
  }else if(!G.fin)G.t+=dt;
  if(!G.fin&&G.cd<=0){const t=WP[(P.k+1)%4];if(Math.hypot(t[0]-P.x,t[1]-P.z)<26){P.k++;if(P.k>=4*G.lap)finishRace()}}
  if(G.cd<=0)aiList.forEach(a=>{
    if(a.fin){a.v=Math.max(0,a.v-20*dt)}else{
      const t=WP[(a.k+1)%4],dx=t[0]-a.x,dz=t[1]-a.z,dd=Math.hypot(dx,dz);
      a.h+=clamp(angd(Math.atan2(dx,dz)-a.h),-2.2*dt,2.2*dt);
      const tv=a.top*(dd<45?.55:1);a.v+=clamp(tv-a.v,-30*dt,a.d.ac*.8*dt);
      if(dd<16){a.k++;if(a.k>=4*G.lap)a.fin=G.t}
    }
    a.x+=Math.sin(a.h)*a.v*dt;a.z+=Math.cos(a.h)*a.v*dt;
  });
  aiList.forEach(a=>{a.m.position.set(a.x,0,a.z);a.m.rotation.y=a.h;animWheels(a.m,a.v,0,dt)});
  if(!G.fin){
    const pos=1+aiList.filter(a=>a.fin||prog(a)>prog(P)).length;G.pos=pos;
    $('info').textContent=`🏁 O‘rin ${pos}/4 · Aylana ${Math.min(G.lap,Math.floor(P.k/4)+1)}/${G.lap} · ${G.t.toFixed(1)}s`;
  }
}
function finishRace(){
  G.fin=G.t;G.lock=1;
  const list=[{n:'Siz',t:G.t}];aiList.filter(a=>a.fin).forEach(a=>list.push({n:a.name,t:a.fin}));
  list.sort((a,b)=>a.t-b.t);
  aiList.filter(a=>!a.fin).sort((a,b)=>prog(b)-prog(a)).forEach(a=>list.push({n:a.name,t:null}));
  const place=list.findIndex(r=>r.n=='Siz')+1,rw=[1500,900,500,200][place-1];
  S.coins+=rw;save();updCoins();
  showRes(`🏁 ${place}-o‘rin!`,list.map((r,i)=>`${['🥇','🥈','🥉','4.'][i]} ${r.n} — ${r.t?r.t.toFixed(1)+'s':'—'}`).join('<br>')+`<br><b>Mukofot: +${rw} 🪙</b>${G.gain?`<br>Yig‘ilgan tangalar: +${G.gain} 🪙`:''}`,()=>start('race'),'Qayta poyga');
}
function startPark(L){
  G.L=L;G.t=Math.max(30,100-L*3.5);G.hold=0;G.done=0;G.obs=[];
  while(arenaG.children.length)arenaG.remove(arenaG.children[0]);
  let s0=L*9301+49297;const ra=(a,b)=>a+((s0=(s0*16807)%2147483647)/2147483647)*(b-a);
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(140,140),new THREE.MeshStandardMaterial({color:0x3d4048,roughness:.9}));
  fl.rotation.x=-Math.PI/2;fl.position.set(AC_.x,.04,AC_.z);fl.receiveShadow=true;arenaG.add(fl);
  const wm_=new THREE.MeshStandardMaterial({color:0xaa3333});
  [[0,-70,140,1],[0,70,140,1],[-70,0,1,140],[70,0,1,140]].forEach(([x,z,w,d])=>box(w,1.2,d,wm_,AC_.x+x,.6,AC_.z+z,arenaG));
  G.sx=AC_.x+ra(-45,45);G.sz=AC_.z+ra(-20,45);
  const gm=new THREE.MeshBasicMaterial({color:0x00ff66,transparent:true,opacity:.8});G.ring=gm;
  [[0,-3.1,3.4,.2],[0,3.1,3.4,.2],[-1.6,0,.2,6.2],[1.6,0,.2,6.2]].forEach(([x,z,w,d])=>box(w,.1,d,gm,G.sx+x,.1,G.sz+z,arenaG));
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,14,12,1,true),new THREE.MeshBasicMaterial({color:0x00ff66,transparent:true,opacity:.2,side:THREE.DoubleSide}));
  beam.position.set(G.sx,7,G.sz);arenaG.add(beam);
  const addCar=(x,z)=>{const m=makeCar(CARS[(ra(0,9))|0],{c:COLS[(ra(0,12))|0],w:0},1);m.position.set(x,0,z);arenaG.add(m);[-1.5,0,1.5].forEach(k=>G.obs.push({x,z:z+k,r:1}))};
  if(L>1){addCar(G.sx-3.6,G.sz);addCar(G.sx+3.6,G.sz)}
  const cm=new THREE.MeshStandardMaterial({color:0xff6a00});
  for(let i=0,n=3+Math.floor(L*1.3);i<n;i++){
    let x,z,t=0;do{x=AC_.x+ra(-62,62);z=AC_.z+ra(-62,62);t++}while((Math.hypot(x-G.sx,z-G.sz)<7||Math.hypot(x-AC_.x,z-(AC_.z-55))<10)&&t<30);
    const c=new THREE.Mesh(new THREE.ConeGeometry(.45,.9,10),cm);c.position.set(x,.45,z);c.castShadow=true;arenaG.add(c);G.obs.push({x,z,r:.2});
  }
  for(let i=0,n=L>8?2*Math.floor((L-6)/4):0;i<n;i++){
    const x=AC_.x+ra(-50,50),z=AC_.z+ra(-30,30);if(Math.hypot(x-G.sx,z-G.sz)<10)continue;
    box(6,1,.6,wm_,x,.5,z,arenaG);for(let k=-2;k<=2;k+=1.5)G.obs.push({x:x+k,z,r:.5});
  }
  spawnP(AC_.x,AC_.z-55,0);
}
function parkUpd(dt){
  if(G.done)return;G.t-=dt;G.ring.opacity=.5+.4*Math.sin(tm*5);
  const ok=Math.abs(P.x-G.sx)<.75&&Math.abs(P.z-G.sz)<1.4&&Math.abs(Math.sin(P.h))<.22&&Math.abs(P.v)<1.5;
  G.hold=ok?G.hold+dt:0;if(ok)toast('Ushlab turing…',300);
  $('info').textContent=`🅿️ ${G.L}-vazifa · ⏱ ${Math.max(0,G.t).toFixed(1)}s · Jarima: ${G.pen}`;
  if(G.hold>.9){
    G.done=1;G.lock=1;const rw=250+G.L*70+Math.floor(G.t*5);S.coins+=rw;S.pk=Math.max(S.pk,G.L);save();updCoins();
    showRes('✅ Parkovka bajarildi!',`Qolgan vaqt: ${G.t.toFixed(1)}s<br>Jarima: ${G.pen}<br><b>Mukofot: +${rw} 🪙</b>`,()=>G.L<20?start('park',G.L+1):toMenu(),G.L<20?'Keyingi vazifa':'Menyu');
  }else if(G.t<=0){G.done=1;G.lock=1;showRes('⏱ Vaqt tugadi',`${G.L}-vazifa bajarilmadi`,()=>start('park',G.L),'Qayta urinish')}
}
let resCb=null;
function showRes(t,h,cb,lbl){$('rt').textContent=t;$('rb').innerHTML=h;$('rok').textContent=lbl||'Davom etish';resCb=cb;scr('res')}

/* ---------- Garage ---------- */
let gi=0,gAng=0,gcar=null;
{const fl=new THREE.Mesh(new THREE.CylinderGeometry(6,6,.3,48),new THREE.MeshStandardMaterial({color:0x222836,metalness:.6,roughness:.3}));fl.position.y=-.15;fl.receiveShadow=true;garG.add(fl)}
function gShow(){
  mode='garage';scr('garage');showHud(false);city.visible=trG.visible=pedG.visible=ground.visible=arenaG.visible=false;garG.visible=true;wxp.visible=false;
  if(P.m)P.m.visible=false;gi=S.sel;sc.background=new THREE.Color(0x14161f);sc.fog=null;hemi.intensity=.9;sun.intensity=1.2;orb.visible=false;renderG();
}
function renderG(){
  const d=CARS[gi],o=S.own[gi],oo=o||{c:d.c,w:0,r:'#cccccc',n:0,s:0};
  if(gcar)garG.remove(gcar);gcar=makeCar(d,oo,0);garG.add(gcar);
  $('gname').textContent=d.n+(S.sel==gi?' ✔':'');
  $('gstat').innerHTML=[['Tezlik',d.v*(1+.04*oo.s)/80],['Tezlanish',d.ac/35],['Boshqaruv',d.hd/1.4]].map(([a,v])=>`<div class="st">${a}<i style="width:${Math.min(100,v*100)}%"></i></div>`).join('');
  const sw=a=>COLS.map(c=>`<span data-a="${a}" data-v="${c}" style="background:${c}"></span>`).join('');
  $('gopt').innerHTML=!o?`<button data-a="buy" class="${S.coins<d.pr?'dis':''}">🔓 Sotib olish — 🪙${d.pr}</button>`:
    `<button data-a="sel">${S.sel==gi?'Tanlangan ✔':'Tanlash'}</button>
    <p>Rang</p><div class="sw">${sw('col')}<input type="color" value="${o.c}" data-a="col2"></div>
    <p>G‘ildirak</p><div class="rw">${['Standart','Sport','Katta'].map((n,i)=>`<button data-a="wh" data-v="${i}" class="${o.w==i?'on':''}">${n}</button>`).join('')}</div>
    <p>Disk rangi</p><div class="sw">${sw('rim')}</div>
    <button data-a="nit" class="${o.n>=5?'dis':''}">⚡ Nitro ${o.n?'Lv'+o.n:'o‘rnatish'} → 🪙${400*(o.n+1)}</button>
    <button data-a="spd" class="${o.s>=5?'dis':''}">🏎 Tezlik Lv${o.s} → 🪙${800*(o.s+1)}</button>`;
  updCoins();
}
function gAct(a,v){
  const d=CARS[gi],o=S.own[gi];
  if(a=='buy'){if(S.coins<d.pr)return toast2('Tanga yetmaydi!');S.coins-=d.pr;S.own[gi]={c:d.c,w:0,r:'#cccccc',n:0,s:0};S.sel=gi}
  else if(!o)return;
  else if(a=='sel')S.sel=gi;
  else if(a=='col'||a=='col2')o.c=v;
  else if(a=='rim')o.r=v;
  else if(a=='wh')o.w=+v;
  else if(a=='nit'||a=='spd'){const k=a=='nit'?'n':'s',c=(a=='nit'?400:800)*(o[k]+1);if(o[k]>=5)return;if(S.coins<c)return toast2('Tanga yetmaydi!');S.coins-=c;o[k]++}
  save();renderG();
}
function toast2(t){const b=$('gname');const o=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=o,1200)}

/* ---------- Camera / HUD / main loop ---------- */
const CAMS=[[8,3.6],[4.6,1.7],[15,10]];
function updCam(dt){
  const T0=P.foot?fp:P,[dd,hh]=P.foot?[5,2.6]:CAMS[camMode],fx=Math.sin(T0.h),fz=Math.cos(T0.h);
  const tgt=new V3(T0.x-fx*dd,hh,T0.z-fz*dd);cam.position.lerp(tgt,1-Math.exp(-dt*6));
  cam.lookAt(T0.x+fx*6,1.2,T0.z+fz*6);
  const f=60+Math.min(25,Math.abs(P.v)*.25)+(G.nit?8:0);cam.fov+=(f-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix();
}
function drawMini(){
  const x=$('mini').getContext('2d'),k=140/CITY;x.drawImage(mm,0,0);
  const tx=P.foot?fp:P;
  if(mode=='free'){
    x.fillStyle='#ffc400';coins.forEach(c=>x.fillRect(c.position.x*k-1,c.position.z*k-1,2,2));
    let best=null,bd=1e9;gas.forEach(g=>{const d=Math.hypot(g.x-tx.x,g.z-tx.z);if(d<bd){bd=d;best=g}});
    if(best){x.strokeStyle='#0ff';x.lineWidth=2;x.beginPath();x.moveTo(tx.x*k,tx.z*k);x.lineTo(best.x*k,best.z*k);x.stroke();
      $('info').textContent=`🌆 Sayohat · ⛽ ${Math.round(bd)} m · GPS faol`}
  }else if(mode=='race'){
    x.fillStyle='#f33';WP.forEach(w=>x.fillRect(w[0]*k-2,w[1]*k-2,4,4));
    x.fillStyle='#0f0';aiList.forEach(a=>x.fillRect(a.x*k-2,a.z*k-2,4,4));
  }
  x.save();x.translate(tx.x*k,tx.z*k);x.rotate(Math.PI-tx.h);x.fillStyle='#fff';x.beginPath();x.moveTo(0,-6);x.lineTo(4,5);x.lineTo(-4,5);x.fill();x.restore();
}
let lastL=0;
function update(dt){
  tm+=dt;
  const ph=Math.floor(tm/7)%2;if(ph!=lastL){lastL=ph;LA.color.set(ph?0xff2222:0x00ff44);LB.color.set(ph?0x00ff44:0xff2222)}
  if(opt.wx>0){const a=wg.attributes.position.array,sp=opt.wx==1?45:5;
    for(let i=0;i<WN;i++){a[i*3+1]-=sp*dt;if(opt.wx==2)a[i*3]+=Math.sin(tm+i)*dt;if(a[i*3+1]<0)a[i*3+1]=40}
    wg.attributes.position.needsUpdate=true;wxp.position.set(cam.position.x,0,cam.position.z)}
  if(mode=='garage'){
    gAng+=dt*.6;if(gcar)gcar.rotation.y=gAng;cam.fov=50;cam.updateProjectionMatrix();cam.position.set(7,2.8,8);cam.lookAt(0,.8,0);
    sun.position.set(20,40,20);sun.target.position.set(0,0,0);return;
  }
  if(mode=='menu'||!P.m){
    updTraffic(dt);const a=tm*.1;cam.position.set(CITY/2+Math.cos(a)*300,110,CITY/2+Math.sin(a)*300);cam.lookAt(CITY/2,10,CITY/2);
    sun.position.set(CITY/2+60,100,CITY/2+40);sun.target.position.set(CITY/2,0,CITY/2);orb.position.copy(cam.position).add(new V3(540,900,360));return;
  }
  if(mode=='free')updTraffic(dt);
  if(mode=='race')raceUpd(dt);
  if(mode=='park')parkUpd(dt);
  G.nit=drive(dt);if(P.foot)walk(dt);
  if(mode=='free'){
    gas.forEach(g=>{if(Math.hypot(P.x-g.x,P.z-g.z)<16&&Math.abs(P.v)<10&&P.fuel<100&&S.coins>=1){
      const a=Math.min(100-P.fuel,dt*40,S.coins);P.fuel+=a;S.coins-=a*.8;updCoins();toast('⛽ Yoqilg‘i quyilmoqda…',400)}});
    if(P.fuel<=0)toast('⛽ Benzin tugadi! Shoxobchaga boring',500);
    const tx=P.foot?fp:P;peds.forEach(p=>{const q=p.m.position;if(Math.hypot(q.x-tx.x,q.z-tx.z)<1.6&&!P.foot&&Math.abs(P.v)>2){P.v*=.5;S.coins=Math.max(0,S.coins-20);save();toast('Piyodaga ehtiyot bo‘ling! −20🪙',900);p.p=Math.random()*CITY}});
  }
  updCoinsWorld(dt);updCam(dt);
  sun.position.set(P.x+60,100,P.z+40);sun.target.position.set(P.x,0,P.z);orb.position.copy(cam.position).add(new V3(540,900,360));
  $('spd').textContent=Math.round(Math.abs(P.v)*3.6);$('nb').style.width=P.nit+'%';$('fb').style.width=P.fuel+'%';
  $('nb').parentNode.style.opacity=P.o.n?1:.25;
  if(mode!='park')drawMini();
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-last)/1000);last=now;try{update(dt)}catch(e){console.error(e)}rd.render(sc,cam)}

/* ---------- Input & events ---------- */
addEventListener('keydown',e=>{
  initAudio();K[e.code]=1;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code=='KeyC')camMode=(camMode+1)%3;
  if(e.code=='KeyH')sHorn();
  if(e.code=='KeyE')toggleFoot();
  if(e.code=='KeyT'){opt.day=!opt.day;env()}
  if(e.code=='KeyR'){opt.wx=(opt.wx+1)%3;env()}
  if(e.code=='Escape'&&mode!='menu'){mode=='garage'||$('levels').classList.contains('hide')==false?toMenu():toMenu()}
});
addEventListener('keyup',e=>K[e.code]=0);
addEventListener('blur',()=>{for(const k in K)K[k]=0});
addEventListener('pointerdown',initAudio);
qa('#touch [data-k]').forEach(b=>{
  const k=b.dataset.k,on=e=>{e.preventDefault();T[k]=1},off=e=>{e.preventDefault();T[k]=0};
  b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,off));
});
$('tcam').onclick=()=>camMode=(camMode+1)%3;$('thorn').onclick=sHorn;$('tex').onclick=toggleFoot;
$('mbtn').onclick=toMenu;$('rmenu').onclick=toMenu;$('rok').onclick=()=>{const f=resCb;resCb=null;f&&f()};
qa('[data-m]').forEach(b=>b.onclick=()=>{
  initAudio();const m=b.dataset.m;
  if(m=='park'){
    const g=$('lvgrid');g.innerHTML='';
    for(let i=1;i<=20;i++){const x=document.createElement('button');x.textContent=i<=S.pk?'✔'+i:i;if(i>S.pk+1)x.classList.add('dis');
      x.onclick=()=>{if(i<=S.pk+1)start('park',i)};g.appendChild(x)}
    scr('levels');
  }else if(m=='garage')gShow();else start(m);
});
qa('.back').forEach(b=>b.onclick=toMenu);
$('gprev').onclick=()=>{gi=(gi+8)%9;renderG()};$('gnext').onclick=()=>{gi=(gi+1)%9;renderG()};
$('gopt').addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t&&t.dataset.a!='col2')gAct(t.dataset.a,t.dataset.v)});
$('gopt').addEventListener('input',e=>{if(e.target.dataset.a=='col2')gAct('col2',e.target.value)});
$('bonus').onclick=()=>{
  const today=new Date().toDateString(),y=new Date(Date.now()-864e5).toDateString();
  if(S.day==today)return $('bonus').textContent='✔ Bugun olingan';
  S.streak=S.day==y?S.streak+1:1;S.day=today;const b=300+Math.min(S.streak,7)*100;S.coins+=b;save();updCoins();sCoin();
  $('bonus').textContent=`🎁 +${b}🪙 (${S.streak}-kun)`;
};
$('oDay').onclick=()=>{opt.day=!opt.day;env()};
$('oWx').onclick=()=>{opt.wx=(opt.wx+1)%3;env()};
$('oMus').onclick=()=>{opt.mus=!opt.mus;env()};
$('oSnd').onclick=()=>{opt.snd=!opt.snd;if(A.master)A.master.gain.value=opt.snd?.8:0;env()};

buildCity();buildTraffic();toMenu();requestAnimationFrame(loop);