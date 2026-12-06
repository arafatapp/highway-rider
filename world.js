/* Highway Rider — world: maps, sky, time of day, rain, light and shadows */
(function(){
'use strict';
const T=THREE,C=HRM.C;
const LEN=720,ZC=-LEN/2+60,ROAD_W=14,TILE=24;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
/* ---------- curved road: every vertex ahead of the bike is shifted sideways and up/down ----------
   The bike stays at z=0 on a straight local road; the world ahead bends to follow the track.
   13 samples, 40 m apart (from 40 m behind to 440 m ahead), smoothed in the shader. */
const BEND={uBX:{value:new Float32Array(13)},uBY:{value:new Float32Array(13)},uBendOn:{value:1}};
let BEND_OFF=false;const BENT=new Set(),ALLM=new Set();/* safe graphics turns the bend off on phones that cannot draw it */
const BEND_GLSL='uniform float uBX[13];uniform float uBY[13];uniform float uBendOn;\n'+
 /* Catmull-Rom weights in a fixed loop: no dynamic array indexing, so it compiles on every phone GPU */
 'float hrW(float x){x=abs(x);return x<1.0?(1.5*x-2.5)*x*x+1.0:(x<2.0?((-0.5*x+2.5)*x-4.0)*x+2.0:0.0);}\n'+
 'vec2 hrBend(float z){if(uBendOn<0.5)return vec2(0.0);float f=clamp(1.0-z/40.0,0.0,11.999);vec2 o=vec2(0.0);'+
 'for(int k=0;k<13;k++){float w=hrW(f-float(k));if(k==0)w+=hrW(f+1.0);if(k==12)w+=hrW(f-13.0);o+=w*vec2(uBX[k],uBY[k]);}return o;}\n';
const PV='#include <project_vertex>',WV='#include <worldpos_vertex>',SV='vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );';
const PV2='vec4 mvPosition = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nmvPosition = instanceMatrix * mvPosition;\n#endif\nvec4 hrW = modelMatrix * mvPosition;vec2 hrB = hrBend(hrW.z);hrW.x += hrB.x;hrW.y += hrB.y;\nmvPosition = viewMatrix * hrW;\ngl_Position = projectionMatrix * mvPosition;\n';
const WV2='#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP )\nvec4 worldPosition = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\nworldPosition = instanceMatrix * worldPosition;\n#endif\nworldPosition = modelMatrix * worldPosition;\nvec2 hrB2 = hrBend(worldPosition.z);worldPosition.x += hrB2.x;worldPosition.y += hrB2.y;\n#endif\n';
const SV2='vec4 hrC = modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );vec2 hrB = hrBend(hrC.z);hrC.x += hrB.x;hrC.y += hrB.y;vec4 mvPosition = viewMatrix * hrC;';
T.Material.prototype.onBeforeCompile=function(sh){ALLM.add(this);if(BEND_OFF||(this.userData&&this.userData.noBend))return;BENT.add(this);let v=sh.vertexShader;if(!v.includes(PV)&&!v.includes(SV))return;
 sh.vertexShader=BEND_GLSL+v.replace(PV,PV2).replace(WV,WV2).replace(SV,SV2);Object.assign(sh.uniforms,BEND);};
T.Material.prototype.customProgramCacheKey=function(){return BEND_OFF||(this.userData&&this.userData.noBend)?'hr-flat':'hr-bend';};
const noBend=o=>o.traverse(m=>{if(m.material)[].concat(m.material).forEach(x=>{if(!x.userData.noBend){x.userData.noBend=true;x.needsUpdate=true;}});});

/* track: straights, curves, sharp S-curves, and now and then a mountain road with climbs and drops */
/* same seed = same road for both racers in a versus race */
const seeded=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function makeTrack(){
 const st=4,TK={};let R=Math.random;const rr=(a,b)=>a+R()*(b-a);let kx,HX,X,Y,sec,pos,nextMt,bumps;
 const clampH=()=>HX.length?HX[HX.length-1]:0;
 function push(k,sc){const h=(HX.length?HX[HX.length-1]:0)+k*st,x=(X.length?X[X.length-1]:0)+h*st;kx.push(k);HX.push(h);X.push(x);sec.push(sc);
  const s=(kx.length-1)*st;let y=0;for(const b of bumps)if(s>b.s0&&s<b.s0+b.L)y+=b.A*.5*(1-Math.cos(2*Math.PI*(s-b.s0)/b.L));Y.push(y);}
 function curve(R,dir,sc,maxTurn){const k=dir/R,ramp=Math.round(rr(60,100)/st);let turn=Math.min(maxTurn||.5,rr(.25,.55));
  const hold=Math.max(0,Math.round((turn*R-ramp*st)/st));
  for(let i=0;i<ramp;i++)push(k*(i+.5)/ramp,sc);for(let i=0;i<hold;i++)push(k,sc);for(let i=0;i<ramp;i++)push(k*(1-(i+.5)/ramp),sc);}
 function straight(len,sc){for(let i=0;i<Math.round(len/st);i++)push(0,sc);}
 const pickDir=()=>{const h=clampH();return Math.abs(h)>.22?-Math.sign(h):(R()<.5?-1:1);};
 function plan(){const p=kx.length*st;
  if(p>=nextMt){/* mountain road: tight bends, climbs and drops for about 1.4 km */
   const end=p+rr(1200,1600);let s0=p+60,up=true;while(s0<end-200){const L=rr(220,360);bumps.push({s0,L,A:up?rr(12,24):-rr(7,14)});s0+=L+rr(0,60);up=!up;}
   while(kx.length*st<end){if(R()<.25)straight(rr(40,110),2);else curve(rr(140,260),pickDir(),2,.55);}
   straight(rr(120,220),0);nextMt=kx.length*st+rr(3200,4600);return;}
  const r=R();
  if(r<.28)straight(rr(140,380),0);
  else if(r<.55){const d=pickDir(),R=rr(150,230);curve(R,d,1,.42);straight(rr(10,50),1);curve(R*rr(.9,1.15),-d,1,.42);}
  else curve(rr(230,480),pickDir(),0,.5);}
 TK.reset=seed=>{R=seed?seeded(seed):Math.random;kx=[];HX=[];X=[];Y=[];sec=[];bumps=[];nextMt=rr(1800,2600);straight(260,0);};
 TK.ensure=s=>{while(kx.length*st<s+700)plan();};
 const at=(arr,s)=>{if(s<=0)return arr[0]||0;const f=s/st,i=Math.floor(f),t=f-i;if(i+1>=arr.length)return arr[arr.length-1];return arr[i]+(arr[i+1]-arr[i])*t;};
 TK.X=s=>at(X,s);TK.Y=s=>at(Y,s);TK.HX=s=>at(HX,s);TK.K=s=>at(kx,s);TK.sec=s=>sec[Math.max(0,Math.min(sec.length-1,Math.floor(s/st)))]||0;
 TK.HY=s=>(at(Y,s+st)-at(Y,Math.max(0,s-st)))/(s>st?2*st:st);
 TK.reset();return TK;}

const lam=(h,o)=>{const m=new T.MeshLambertMaterial(o||{});m.color=C(h);return m;};
function ctex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.encoding=T.sRGBEncoding;return t;}
function noiseFill(g,w,h,base,n,cols,sz){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=pick(cols);const s=sz?rnd(sz[0],sz[1]):2;g.fillRect(Math.random()*w,Math.random()*h,s,s*(sz&&sz[2]?rnd(1,sz[2]):1));}}
const hexMix=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k);

/* ---------- time of day ---------- */
const ATM={
 day:   {top:0x3d7fd6,mid:0x8bbbe8,hor:0xd9e6ef,fog:0xd2dee8,fogN:70,fogF:340,hs:0xe4f0ff,hg:0x7a6a55,hi:.9,sc:0xfff4e2,si:2.0,el:52,az:150,disc:0xffffff,ds:.0,glow:.35,exp:1.0,stars:0,lamps:0,win:.06,haze:.35,cloud:0xffffff,cloudO:.9,head:0},
 sunset:{top:0x23185a,mid:0xb44c74,hor:0xf28c5e,fog:0xee8a62,fogN:50,fogF:270,hs:0xffc9a4,hg:0x3b2246,hi:.85,sc:0xffc48a,si:1.5,el:7,az:12,disc:0xffd690,ds:.03,glow:1.3,exp:1.05,stars:0,lamps:.7,win:.6,haze:.55,cloud:0xffb08a,cloudO:.85,head:.7},
 night: {top:0x03060f,mid:0x0a1226,hor:0x17233f,fog:0x111a2e,fogN:25,fogF:210,hs:0x4a5a8a,hg:0x080810,hi:.5,sc:0xa8b8ff,si:.45,el:62,az:-25,disc:0xe9eeff,ds:.012,glow:.3,exp:1.2,stars:1,lamps:1,win:1,haze:.65,cloud:0x2a3550,cloudO:.55,head:1}};
const RAIN={day:{top:0x5d6670,mid:0x7d8790,hor:0x9aa3ab,fog:0x8d969f,cloud:0x6b737c},sunset:{top:0x2a2433,mid:0x5a4652,hor:0x8a6a62,fog:0x7d6460,cloud:0x4a3c44},night:{top:0x020308,mid:0x070a14,hor:0x10151f,fog:0x0c111a,cloud:0x151a24}};

/* ---------- maps ---------- */
const MAPS={
 city:  {name:'City Highway',  sky:'#f28c5e',ground:'#5c7a3a',road:0xffffff,shoulder:0x6a6470,rails:['metal','metal'],thumb:'linear-gradient(180deg,#f2a06a 0 45%,#4a3a5a 45% 62%,#3d3644 62% 100%)'},
 hills: {name:'Mountain Pass', sky:'#9fc3e8',ground:'#64753f',road:0xe8e8ea,shoulder:0x5d5650,rails:['metal','metal'],thumb:'linear-gradient(180deg,#9fc3e8 0 30%,#f4f6f8 30% 36%,#56606c 36% 55%,#3f5a33 55% 100%)'},
 desert:{name:'Desert Run',    sky:'#f6c88a',ground:'#d6ae73',road:0xfff0e0,shoulder:0xc9a56c,rails:[],thumb:'linear-gradient(180deg,#f6c88a 0 42%,#b5552f 42% 55%,#d6ae73 55% 100%)'},
 coast: {name:'Coastal Road',  sky:'#7fc6f0',ground:'#6a8a45',road:0xf4f4f6,shoulder:0x8a8378,rails:['wall','metal'],thumb:'linear-gradient(90deg,#1c6f9a 0 38%,#e8d3a0 38% 46%,#3c3a40 46% 74%,#5f8a40 74% 100%)'}};

function create(renderer,scene){
 const W={maps:MAPS,map:'city',time:'sunset',rain:false,q:'medium',grip:1,dark:0};
 const disp=[];
 /* lights */
 const hemi=new T.HemisphereLight(0xffffff,0x444444,.8);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffffff,1.5);sun.shadow.camera.left=-30;sun.shadow.camera.right=30;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;sun.shadow.camera.near=1;sun.shadow.camera.far=220;sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
 const spot=new T.SpotLight(0xfff0d0,0,75,.42,.6,1.1);scene.add(spot,spot.target);W.spot=spot;
 scene.fog=new T.Fog(0xffffff,40,240);
 const sunDir=new T.Vector3();
 /* sky */
 const skyG=new T.Group();scene.add(skyG);W.skyG=skyG;
 const U={top:{value:new T.Color()},mid:{value:new T.Color()},hor:{value:new T.Color()},sunDir:{value:sunDir},sunCol:{value:new T.Color()},ds:{value:.02},glow:{value:1},flash:{value:0}};
 const skyMat=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top,mid,hor,sunDir,sunCol;uniform float ds,glow,flash;varying vec3 vP;void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=mix(hor,mid,smoothstep(0.0,0.22,h));c=mix(c,top,smoothstep(0.18,0.75,h));float s=max(dot(d,sunDir),0.0);c+=sunCol*(pow(s,8.0)*0.25+pow(s,90.0)*0.6)*glow;if(ds>0.0)c=mix(c,sunCol,smoothstep(1.0-ds,1.0-ds*0.55,s));c=mix(c,vec3(0.85,0.88,1.0),flash);gl_FragColor=vec4(c,1.0);}'});
 const sky=new T.Mesh(new T.SphereGeometry(520,40,20),skyMat);sky.renderOrder=-2;skyG.add(sky);
 const starGeo=new T.BufferGeometry(),sp=[];for(let i=0;i<800;i++){const u=Math.random()*Math.PI*2,v=rnd(.06,1);const r=470;sp.push(Math.cos(u)*Math.sqrt(1-v*v)*r,v*r,Math.sin(u)*Math.sqrt(1-v*v)*r);}
 starGeo.setAttribute('position',new T.Float32BufferAttribute(sp,3));
 const starMat=new T.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false,toneMapped:false});
 const stars=new T.Points(starGeo,starMat);skyG.add(stars);
 const cloudTex=ctex(256,128,(g,w,h)=>{for(let i=0;i<14;i++){const x=rnd(50,w-50),y=rnd(45,h-35),r=rnd(22,46);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}});
 const clouds=[];for(let i=0;i<14;i++){const m=new T.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,toneMapped:false});const s=new T.Sprite(m);const a=rnd(-1.4,1.4);s.position.set(Math.sin(a)*430,rnd(35,120),-Math.cos(a)*430);const k=rnd(90,180);s.scale.set(k,k*.45,1);skyG.add(s);clouds.push(s);}
 /* environment reflections */
 const envMat=new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexShader:skyMat.vertexShader,
  fragmentShader:'uniform vec3 top,mid,hor,sunDir,sunCol;uniform float ds,glow,flash;varying vec3 vP;void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=mix(hor,mid,smoothstep(0.0,0.22,h));c=mix(c,top,smoothstep(0.18,0.75,h));if(h<0.0)c=mix(hor,hor*0.35,smoothstep(0.0,-0.3,h));float s=max(dot(d,sunDir),0.0);c+=sunCol*pow(s,24.0)*glow*0.5;c=pow(max(c,vec3(0.0)),vec3(2.2));gl_FragColor=linearToOutputTexel(vec4(c,1.0));}'});
 const pmrem=new T.PMREMGenerator(renderer);const envScene=new T.Scene();envScene.add(new T.Mesh(new T.SphereGeometry(40,32,16),envMat));let envRT=null;
 /* glow sprite texture */
 W.glowTex=ctex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
 const poolTex=ctex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,210,140,.9)');gr.addColorStop(.6,'rgba(255,190,110,.25)');gr.addColorStop(1,'rgba(255,180,100,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
 const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
 const lampGlow=new T.SpriteMaterial({map:W.glowTex,color:0xffe2a8,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false});
 const lampHead=new T.MeshBasicMaterial({toneMapped:false});
 /* road */
 const roadTex=ctex(256,512,(g,w,h)=>{noiseFill(g,w,h,'#3e3a44',4200,['rgba(20,16,24,.35)','rgba(160,150,170,.16)','rgba(90,84,96,.3)']);
  const X=m=>m/ROAD_W*w,Y=m=>m/TILE*h;g.fillStyle='#f2efe8';g.fillRect(X(.25),0,X(.2),h);g.fillRect(X(ROAD_W-.45),0,X(.2),h);
  for(const lx of[3.5,7,10.5])for(const y0 of[1,13])g.fillRect(X(lx-.09),Y(y0),X(.18),Y(4.5));
  g.fillStyle='rgba(0,0,0,.10)';for(const lx of[1.6,5.3,8.7,12.4])g.fillRect(X(lx-.5),0,X(1),h);},1,LEN/TILE);
 roadTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const roadMat=new T.MeshStandardMaterial({map:roadTex,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 const road=new T.Mesh(new T.PlaneGeometry(ROAD_W,LEN,1,180),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,.03,ZC);road.receiveShadow=true;scene.add(road);
 const shoulderMat=new T.MeshStandardMaterial({roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const shoulder=new T.Mesh(new T.PlaneGeometry(17,LEN,1,180),shoulderMat);shoulder.rotation.x=-Math.PI/2;shoulder.position.set(0,.015,ZC);shoulder.receiveShadow=true;scene.add(shoulder);
 const railTex=()=>ctex(64,32,(g,w)=>{g.fillStyle='#5f566a';g.fillRect(2,9,6,23);g.fillStyle='#dcd6e0';g.fillRect(0,5,w,10);g.fillStyle='#9d95a8';g.fillRect(0,12,w,3);},LEN/4,1);
 const rtL=railTex(),rtR=railTex();
 /* per-map content */
 let mapG=null,movers=[],scrollTex=[],sea=null,ridges=[];
 const G={};// shared geometries
 const geo=(k,f)=>G[k]||(G[k]=f());
 function mover(o,span,re){mapG.add(o);movers.push({o,span,re});return o;}
 function shadowy(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return o;}
 function flatPlane(w,x,y,mat,len){const m=new T.Mesh(new T.PlaneGeometry(w,len||LEN,1,Math.ceil((len||LEN)/5)),mat);m.rotation.x=-Math.PI/2;m.position.set(x,y,ZC);m.receiveShadow=true;mapG.add(m);return m;}
 function scrolling(t,per){scrollTex.push({t,per});}
 function rails(kinds){kinds.forEach((k,i)=>{const s=i?1:-1;if(!k)return;
  if(k==='metal'){const t=s<0?rtL:rtR;const m=new T.Mesh(geo('railG',()=>new T.PlaneGeometry(LEN,1,180,1)),new T.MeshLambertMaterial({map:t,alphaTest:.5,side:T.DoubleSide}));m.rotation.y=-s*Math.PI/2;m.position.set(s*7.7,.5,ZC);m.receiveShadow=true;mapG.add(m);}
  else{const m=new T.Mesh(new T.BoxGeometry(.5,.8,LEN,1,1,180),lam(0xb8b2aa));m.position.set(s*8.0,.4,ZC);m.receiveShadow=true;m.castShadow=true;mapG.add(m);}});}
 function lamps(sides){for(let i=0;i<12;i++)for(const s of sides){const g=new T.Group();
  const p=new T.Mesh(geo('pole',()=>new T.CylinderGeometry(.08,.12,7,8)),geo('poleM',()=>lam(0x4a4652)));p.position.y=3.5;p.castShadow=true;
  const arm=new T.Mesh(geo('arm',()=>new T.BoxGeometry(1.7,.12,.12)),G.poleM);arm.position.set(-s*.8,6.95,0);arm.castShadow=true;
  const hd=new T.Mesh(geo('lhead',()=>new T.BoxGeometry(.75,.14,.34)),lampHead);hd.position.set(-s*1.45,6.86,0);
  const gl=new T.Sprite(lampGlow);gl.position.set(-s*1.45,6.7,0);gl.scale.set(3.2,3.2,1);
  const pool=new T.Mesh(geo('poolG',()=>{const q=new T.PlaneGeometry(11,11);q.rotateX(-Math.PI/2);return q;}),poolMat);pool.position.set(-s*2.6,.06-6.8+6.8,0);pool.position.y=.06;
  g.add(p,arm,hd,gl,pool);g.position.set(s*8.4,0,-i*30-(s>0?15:0));mover(g,360);}}
 function ridgeMesh(z,pts,col){const s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);const m=new T.Mesh(new T.ShapeGeometry(s),new T.MeshBasicMaterial({fog:false,toneMapped:false}));m.position.z=z;m.userData.base=col;skyG.add(m);ridges.push(m);return m;}
 function ridgeLine(x0,x1,step,fy){const p=[[x0,-30]];for(let x=x0;x<=x1;x+=step())p.push([x,fy(x)]);p.push([x1,fy(x1)],[x1,-30]);return p;}
 function buildMap(id){
  if(mapG){scene.remove(mapG);mapG.traverse(o=>{if(o.isMesh&&o.geometry&&!Object.values(G).includes(o.geometry))o.geometry.dispose();});}
  ridges.forEach(r=>{skyG.remove(r);r.geometry.dispose();});ridges=[];
  disp.forEach(d=>d.dispose());disp.length=0;movers=[];scrollTex=[];sea=null;
  mapG=new T.Group();scene.add(mapG);W.winMats=[];W.foam=null;
  const mp=MAPS[id];W.map=id;roadMat.color=C(mp.road);shoulderMat.color=C(mp.shoulder);rails(mp.rails);
  if(id==='city'){
   const gt=ctex(128,128,(g,w,h)=>noiseFill(g,w,h,'#5c7a3a',1300,['rgba(38,56,26,.5)','rgba(150,160,90,.3)','rgba(90,110,50,.4)'],[1,3,3]),60,LEN/10);disp.push(gt);scrolling(gt,10);
   flatPlane(600,0,0,new T.MeshLambertMaterial({map:gt}));lamps([-1,1]);
   const crown=geo('crown',()=>new T.IcosahedronGeometry(1.7,1)),trunk=geo('trunk',()=>new T.CylinderGeometry(.18,.26,2.2,6));
   const leaf=[0x4a7a3a,0x5c8a3c,0x3f6b33].map(c=>lam(c)),bark=lam(0x5a3b2e);
   for(let i=0;i<14;i++)for(const s of[-1,1]){const g=new T.Group();const t=new T.Mesh(trunk,bark);t.position.y=1.1;const c=new T.Mesh(crown,pick(leaf));c.position.y=3.0;c.scale.set(1,rnd(.9,1.25),1);g.add(t,c);const k=rnd(.8,1.3);g.scale.set(k,k,k);g.position.set(s*rnd(10.5,16),0,-i*28-rnd(0,14));shadowy(g);mover(g,392,o=>o.position.x=s*rnd(10.5,16));}
   const fac=ctex(64,64,(g,w,h)=>{g.fillStyle='#8a8494';g.fillRect(0,0,w,h);g.fillStyle='#2c3546';for(let y=0;y<2;y++)for(let x=0;x<2;x++)g.fillRect(x*32+6,y*32+7,20,17);});
   const lit=ctex(64,64,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let y=0;y<2;y++)for(let x=0;x<2;x++){if(Math.random()<.55){g.fillStyle=pick(['#ffd27a','#ffb35c','#fff0c0']);g.fillRect(x*32+6,y*32+7,20,17);}}});
   disp.push(fac,lit);
   const bm=[0x9a94a6,0x7d8596,0xa89c8e,0x6f6a7a].map(c=>{const m=new T.MeshLambertMaterial({map:fac,emissiveMap:lit,emissive:new T.Color(0xffffff)});m.color=C(c);return m;});W.winMats=bm;
   for(let i=0;i<12;i++)for(const s of[-1,1]){const w=rnd(14,28),h=rnd(16,60),dp=rnd(14,24);const g=new T.BoxGeometry(w,h,dp);const uv=g.attributes.uv;
    const fw=[dp,dp,w,w,w,w],fh=[h,h,dp,dp,h,h];for(let f=0;f<6;f++)for(let v=0;v<4;v++){const k=f*4+v;uv.setXY(k,uv.getX(k)*Math.round(fw[f]/7),uv.getY(k)*Math.round(fh[f]/7));}
    const m=new T.Mesh(g,pick(bm));m.position.set(s*rnd(32,90),h/2,-i*32-rnd(0,16));m.castShadow=true;m.receiveShadow=true;mover(m,384);}
   const ads=[['RXV TOUR','#ff6b35','#241230'],['SPEED FM 98.1','#2fd6ff','#0b1a33'],['MOON NOODLES','#ffd166','#5a1020'],['HIGHWAY RIDER','#ffffff','#ff4b2b'],['NIGHT MARKET','#ff5fa2','#1a0f2e'],['ZOOM FUEL','#9dff3a','#102010']];
   for(let i=0;i<3;i++)for(const s of[-1,1]){const ad=ads[(i*2+(s>0?1:0))%ads.length];const tx=ctex(256,96,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,ad[2]);gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle=ad[1];g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ad[0],w/2,h/2+2);g.strokeStyle=ad[1];g.lineWidth=4;g.strokeRect(5,5,w-10,h-10);});disp.push(tx);
    const g=new T.Group();const post=new T.Mesh(geo('bpost',()=>new T.CylinderGeometry(.25,.3,9,8)),G.poleM);post.position.y=4.5;const brd=new T.Mesh(geo('board',()=>new T.BoxGeometry(9,3.4,.3)),new T.MeshLambertMaterial({map:tx,emissiveMap:tx,emissive:new T.Color(0xffffff)}));brd.position.y=9.5;brd.rotation.y=s*.25;W.winMats.push(brd.material);
    g.add(post,brd);shadowy(g);g.position.set(s*15,0,-i*128-40-(s>0?64:0));mover(g,384);}
   const sk=[];let r=7;const R=()=>(r=(r*9301+49297)%233280)/233280;
   for(const [z,col,hmin,hmax] of [[-440,0x7c6a8e,30,95],[-400,0x5a4a6e,15,60]]){const p=[[-760,-30]];let x=-760;while(x<760){const w=12+R()*30,h=hmin+R()*(hmax-hmin);p.push([x,h],[x+w,h]);x+=w+R()*8;}p.push([760,-30]);ridgeMesh(z,p,col);}
  }
  else if(id==='hills'){
   const gt=ctex(128,128,(g,w,h)=>noiseFill(g,w,h,'#64753f',1400,['rgba(110,110,100,.55)','rgba(40,55,28,.5)','rgba(160,160,110,.35)'],[1,3,2]),60,LEN/10);disp.push(gt);scrolling(gt,10);
   flatPlane(600,0,0,new T.MeshLambertMaterial({map:gt}));
   const cone=geo('pine',()=>new T.ConeGeometry(1.6,3.2,8)),trunk=geo('ptrunk',()=>new T.CylinderGeometry(.15,.22,1.4,6));const pm=[0x2f4a2c,0x36532f,0x2a4128].map(c=>lam(c)),bark=lam(0x4a3326);
   for(let i=0;i<30;i++)for(const s of[-1,1]){const g=new T.Group();const t=new T.Mesh(trunk,bark);t.position.y=.7;g.add(t);const m=pick(pm);for(let k=0;k<3;k++){const c=new T.Mesh(cone,m);c.position.y=2+k*1.25;c.scale.setScalar(1-k*.22);g.add(c);}
    const sc=rnd(.8,1.7);g.scale.set(sc,sc*rnd(.9,1.3),sc);g.position.set(s*rnd(10,46),0,-i*13-rnd(0,8));shadowy(g);mover(g,390,o=>o.position.x=s*rnd(10,46));}
   const rock=geo('rock',()=>new T.DodecahedronGeometry(1,0)),rm=[0x67625b,0x77716a,0x55514c].map(c=>lam(c,{flatShading:true}));
   for(let i=0;i<8;i++)for(const s of[-1,1]){const m=new T.Mesh(rock,pick(rm));const k=rnd(.6,1.6);m.scale.set(k*rnd(1,1.6),k,k*rnd(1,1.4));m.rotation.y=rnd(0,3);m.position.set(s*rnd(9,14),k*.4,-i*48-rnd(0,20));m.castShadow=m.receiveShadow=true;mover(m,384,o=>o.position.x=s*rnd(9,14));}
   for(let i=0;i<10;i++){const m=new T.Mesh(rock,pick(rm));const k=rnd(7,14);m.scale.set(k*.8,k*rnd(1,1.6),k*1.2);m.position.set(-rnd(19,26),k*.5,-i*39);m.rotation.y=rnd(0,3);m.castShadow=m.receiveShadow=true;mover(m,390);}
   const mt=(x)=>40+Math.sin(x*.011)*28+Math.sin(x*.031+1)*16+Math.abs(Math.sin(x*.05))*12;
   let rr=3;const R=()=>(rr=(rr*9301+49297)%233280)/233280;
   const peaks=[[-760,-30]];for(let x=-760;x<=760;x+=40+R()*50){peaks.push([x,mt(x)*(.7+R()*.7)]);}peaks.push([760,30],[760,-30]);ridgeMesh(-440,peaks,0x6e7f96);
   for(let i=1;i<peaks.length-2;i++){const [x,y]=peaks[i];if(y>62){const sw=10+(y-62)*.5;ridgeMesh(-439,[[x-sw,y-sw*.7],[x,y],[x+sw,y-sw*.7],[x+sw*.4,y-sw*.5],[x,y-sw*.8],[x-sw*.5,y-sw*.45]],0xf4f6f8);}}
   ridgeMesh(-400,ridgeLine(-760,760,()=>30,x=>18+Math.sin(x*.02)*9+Math.sin(x*.07)*4),0x3f5a3a);
  }
  else if(id==='desert'){
   const gt=ctex(128,128,(g,w,h)=>{noiseFill(g,w,h,'#d6ae73',1600,['rgba(180,130,70,.35)','rgba(240,210,160,.4)','rgba(150,100,60,.25)'],[1,3,4]);g.strokeStyle='rgba(170,120,65,.25)';g.lineWidth=2;for(let i=0;i<8;i++){g.beginPath();const y=rnd(0,h);g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd(-14,14),w*.7,y+rnd(-14,14),w,y);g.stroke();}},50,LEN/12);disp.push(gt);scrolling(gt,12);
   flatPlane(600,0,0,new T.MeshLambertMaterial({map:gt}));
   const cact=lam(0x4f7a3a),ct=geo('cact',()=>new T.CylinderGeometry(.32,.38,1,10));
   for(let i=0;i<14;i++)for(const s of[-1,1]){const g=new T.Group();const h=rnd(3,6);const t=new T.Mesh(ct,cact);t.scale.y=h;t.position.y=h/2;g.add(t);const top=new T.Mesh(geo('ctop',()=>new T.SphereGeometry(.32,10,6)),cact);top.position.y=h;g.add(top);
    for(const sd of[-1,1]){if(Math.random()<.7){const ah=rnd(1,2),ay=rnd(1.4,h-1.2);const a1=new T.Mesh(ct,cact);a1.scale.set(.75,.8,.75);a1.rotation.z=sd*Math.PI/2;a1.position.set(sd*.55,ay,0);const a2=new T.Mesh(ct,cact);a2.scale.set(.7,ah,.7);a2.position.set(sd*.95,ay+ah/2,0);g.add(a1,a2);}}
    g.rotation.y=rnd(0,3);g.position.set(s*rnd(10,40),0,-i*28-rnd(0,14));shadowy(g);mover(g,392,o=>o.position.x=s*rnd(10,40));}
   const rock=geo('rock',()=>new T.DodecahedronGeometry(1,0)),rm=[0xb5602f,0xa0522d,0xc9774a].map(c=>lam(c,{flatShading:true}));
   for(let i=0;i<8;i++)for(const s of[-1,1]){const m=new T.Mesh(rock,pick(rm));const k=rnd(.5,1.8);m.scale.set(k*1.3,k*.8,k);m.position.set(s*rnd(9,30),k*.3,-i*48-rnd(0,20));m.castShadow=m.receiveShadow=true;mover(m,384,o=>o.position.x=s*rnd(9,30));}
   const pole=lam(0x6b4a30);for(let i=0;i<10;i++){const g=new T.Group();const p=new T.Mesh(geo('tpole',()=>new T.CylinderGeometry(.12,.16,9,6)),pole);p.position.y=4.5;const cb=new T.Mesh(geo('tbar',()=>new T.BoxGeometry(2.2,.14,.14)),pole);cb.position.y=8.4;g.add(p,cb);g.position.set(11,0,-i*38);shadowy(g);mover(g,380);}
   const mesaG=geo('mesa',()=>new T.CylinderGeometry(1,1.15,1,7));const mm=[0xb5552f,0xc4683a,0xa34a2a].map(c=>lam(c,{flatShading:true}));
   for(let i=0;i<5;i++)for(const s of[-1,1]){const m=new T.Mesh(mesaG,pick(mm));const r=rnd(18,36),h=rnd(14,32);m.scale.set(r,h,r*rnd(.6,1));m.position.set(s*rnd(75,150),h/2,-i*77-rnd(0,30));m.receiveShadow=true;mover(m,385,o=>o.position.x=s*rnd(75,150));}
   let rr=5;const R=()=>(rr=(rr*9301+49297)%233280)/233280;
   const p=[[-760,-30]];let x=-760;while(x<760){const w=30+R()*70,h=R()<.45?8+R()*10:22+R()*30;p.push([x,R()*4],[x+8,h],[x+w-8,h],[x+w,R()*4]);x+=w+R()*40;}p.push([760,-30]);ridgeMesh(-440,p,0xa85a3a);
   ridgeMesh(-400,ridgeLine(-760,760,()=>40,x=>6+Math.sin(x*.013)*4),0xc98a55);
  }
  else{ // coast
   const gt=ctex(128,128,(g,w,h)=>noiseFill(g,w,h,'#6a8a45',1300,['rgba(40,60,26,.5)','rgba(170,170,100,.3)'],[1,3,3]),30,LEN/10);disp.push(gt);scrolling(gt,10);
   flatPlane(300,158,0,new T.MeshLambertMaterial({map:gt}));
   const st=ctex(128,128,(g,w,h)=>noiseFill(g,w,h,'#e3cd98',1500,['rgba(190,160,110,.35)','rgba(255,245,220,.4)'],[1,2]),4,LEN/10);disp.push(st);scrolling(st,10);
   flatPlane(10,-12.6,0,new T.MeshLambertMaterial({map:st}));
   const wt=ctex(256,256,(g,w,h)=>{g.fillStyle='#1d6a96';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.strokeStyle=pick(['rgba(255,255,255,.22)','rgba(120,200,240,.3)','rgba(10,50,80,.3)']);g.lineWidth=rnd(1,2.5);g.beginPath();const x=rnd(0,w),y=rnd(0,h),l=rnd(10,40);g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-3,x+l,y);g.stroke();}},30,LEN/18);disp.push(wt);
   const seaMat=new T.MeshStandardMaterial({map:wt,roughness:.12,metalness:.15,envMapIntensity:1.2});sea=flatPlane(320,-177,-.25,seaMat);sea.userData.t=wt;
   const foam=ctex(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},1,LEN/30);disp.push(foam);
   const fm=flatPlane(3,-17.3,-.2,new T.MeshBasicMaterial({map:foam,transparent:true,depthWrite:false}));fm.userData.foam=foam;W.foam=foam;
   lamps([1]);
   const palmTrunk=lam(0x8a6a48),palmLeaf=[0x3f7a35,0x4d8a3a].map(c=>lam(c,{side:T.DoubleSide}));
   const leafG=geo('leaf',()=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(1.6,.75,3.6,-.9);s.quadraticCurveTo(1.7,-.35,0,0);const g=new T.ShapeGeometry(s,6);g.rotateX(-.95);return g;});
   const palm=(x,z)=>{const g=new T.Group();const h=rnd(5,8),bend=rnd(-.9,.9);const pts=[];for(let k=0;k<=5;k++)pts.push(new T.Vector3(bend*Math.pow(k/5,2),k/5*h,0));const tr=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.22,7),palmTrunk);g.add(tr);
    const top=pts[5];const lm=pick(palmLeaf);for(let k=0;k<7;k++){const l=new T.Mesh(leafG,lm);l.position.copy(top);l.rotation.y=k/7*Math.PI*2+rnd(-.2,.2);g.add(l);}g.position.set(x,0,z);shadowy(g);return g;};
   for(let i=0;i<8;i++)mover(palm(-rnd(10,14),-i*48-rnd(0,20)),384);
   for(let i=0;i<10;i++)mover(palm(rnd(10.5,22),-i*38-rnd(0,18)),380);
   const hc=[0xf2e6d0,0x9fd3e0,0xf3b5a5,0xf7e29a,0xbfe3b4].map(c=>lam(c)),roof=lam(0xb5553a);
   for(let i=0;i<8;i++){const g=new T.Group();const w=rnd(6,10),h=rnd(3.5,6),d=rnd(6,9);const b=new T.Mesh(geo('hbox',()=>new T.BoxGeometry(1,1,1)),pick(hc));b.scale.set(w,h,d);b.position.y=h/2;const r=new T.Mesh(geo('roof',()=>{const c=new T.ConeGeometry(.75,.6,4);c.rotateY(Math.PI/4);return c;}),roof);r.scale.set(w*1.05,h*.7,d*1.05);r.position.y=h+h*.2;g.add(b,r);g.position.set(rnd(22,42),0,-i*48-rnd(0,20));shadowy(g);mover(g,384,o=>o.position.x=rnd(22,42));}
   const hl=[[0,-30]];for(let x=0;x<=760;x+=30)hl.push([x,(x<60?x/60:1)*(22+Math.sin(x*.02)*12+Math.sin(x*.06)*5)]);hl.push([760,-30]);ridgeMesh(-430,hl,0x4f7a48);
   ridgeMesh(-420,[[-420,-2],[-400,6],[-370,9],[-340,4],[-330,-2]],0x5b7a72);ridgeMesh(-420,[[-250,-2],[-238,4],[-222,3],[-210,-2]],0x5b7a72);
  }
  applyAtmos();
 }
 /* rain */
 let rain=null,rainN=0;
 function makeRain(n){if(rain){scene.remove(rain);rain.geometry.dispose();}rainN=n;const p=new Float32Array(n*6);const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb8c4d6,transparent:true,opacity:.32,toneMapped:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  for(let i=0;i<n;i++)resetDrop(i,true);}
 function resetDrop(i,init){const p=rain.geometry.attributes.position.array,o=i*6;p[o]=rnd(-16,16);p[o+1]=init?rnd(0,16):rnd(10,16);p[o+2]=rnd(-45,6);p[o+3]=p[o];p[o+4]=p[o+1]+.6;p[o+5]=p[o+2]-.2;}
 /* apply time + weather */
 let flash=0,nextFlash=8;W.onThunder=null;
 function applyAtmos(){const a=ATM[W.time],r=W.rain?RAIN[W.time]:null;const v=k=>r&&r[k]!==undefined?r[k]:a[k];
  U.top.value.set(v('top'));U.mid.value.set(v('mid'));U.hor.value.set(v('hor'));U.sunCol.value.set(a.disc);U.ds.value=r?0:a.ds;U.glow.value=r?0:a.glow;
  scene.fog.color.set(v('fog'));scene.fog.near=r?Math.min(a.fogN,18):a.fogN;scene.fog.far=r?a.fogF*.6:a.fogF;
  const el=a.el*Math.PI/180,az=a.az*Math.PI/180;sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize();
  hemi.color=C(a.hs);hemi.groundColor=C(a.hg);hemi.intensity=a.hi*(r?.85:1);sun.color=C(a.sc);sun.intensity=a.si*(r?.35:1);
  renderer.toneMappingExposure=a.exp;W.exp=a.exp;W.baseHemi=hemi.intensity;
  starMat.opacity=r?0:a.stars;clouds.forEach(c=>{c.material.color=C(v('cloud'));c.material.opacity=r?.95:a.cloudO;c.scale.y=c.scale.x*(r?.7:.45);});
  const lampsL=r?Math.max(a.lamps,.4):a.lamps;W.lamps=lampsL;poolMat.opacity=lampsL*.55;lampGlow.opacity=lampsL;lampHead.color=C(lampsL>.1?0xfff1c8:0x9a96a0);
  (W.winMats||[]).forEach(m=>m.emissiveIntensity=r?Math.max(a.win,.3):a.win);
  W.head=r?Math.max(a.head,.6):a.head;W.dark=Math.max(a.stars,r?.5:0)+(W.time==='sunset'?.3:0);
  roadMat.roughness=r?.28:.88;roadMat.envMapIntensity=r?1.3:.25;roadMat.color=C(MAPS[W.map].road).multiplyScalar(r?.62:1);
  W.grip=r?.88:1;if(rain)rain.visible=!!r;
  ridges.forEach(m=>{const hz=v('hor'),k=a.haze*(r?1.35:1)*(m.position.z>-420?.7:1);m.material.color=C(hexMix(m.userData.base,hz,Math.min(.9,k)).getHex());if(W.time==='night'&&!r)m.material.color.multiplyScalar(.35);});
  if(envRT)envRT.dispose();envRT=pmrem.fromScene(envScene,.02);scene.environment=W.lite?null:envRT.texture;}
 function applyQuality(){const q=W.q,dpr=window.devicePixelRatio||1;
  renderer.setPixelRatio(q==='low'?1:q==='medium'?Math.min(dpr,1.5):Math.min(dpr,2));
  const sh=q!=='low';renderer.shadowMap.enabled=sh;renderer.shadowMap.type=q==='high'?T.PCFSoftShadowMap:T.PCFShadowMap;sun.castShadow=sh;
  const ms=q==='high'?2048:1024;if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}sun.shadow.mapSize.set(ms,ms);
  scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});
  makeRain(q==='low'?500:q==='medium'?1100:1800);if(rain)rain.visible=W.rain;W.shadows=sh;}
 W.setMap=id=>{if(!MAPS[id])id='city';buildMap(id);noBend(skyG);};
 /* the track under the bike */
 const TK=makeTrack();W.s=0;W.kx=0;W.section=0;let ridgeLift=1;
 W.resetTrack=seed=>{TK.reset(seed);W.s=0;W.kx=0;W.section=0;};
 W.rel=dd=>{if(BEND_OFF)return{x:0,y:0};const s=W.s;return{x:TK.X(s+dd)-TK.X(s)-TK.HX(s)*dd,y:TK.Y(s+dd)-TK.Y(s)-TK.HY(s)*dd};};
 W.bendOn=on=>{BEND.uBendOn.value=on&&!BEND_OFF?1:0;};
 /* safe graphics: 1 = straight-looking road; 2 = also no reflections and plain tone mapping (old phone GPUs) */
 W.safe=false;W.lite=false;W.setSafe=lv=>{lv=Number(lv)||0;BEND_OFF=lv>=1;W.safe=lv>=1;W.lite=lv>=2;BEND.uBendOn.value=BEND_OFF?0:1;
  renderer.toneMapping=W.lite?T.LinearToneMapping:T.ACESFilmicToneMapping;scene.environment=W.lite?null:(envRT?envRT.texture:null);
  ALLM.forEach(m=>{m.needsUpdate=true;});BENT.clear();scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>{m.needsUpdate=true;});});};
 function trackFrame(dt,d){W.s+=d;TK.ensure(W.s);const s=W.s,x0=TK.X(s),y0=TK.Y(s),hx=TK.HX(s),hy=TK.HY(s),bx=BEND.uBX.value,by=BEND.uBY.value;
  for(let j=0;j<13;j++){const dj=(j-1)*40,sj=Math.max(0,s+dj);bx[j]=TK.X(sj)-x0-hx*dj;by[j]=TK.Y(sj)-y0-hy*dj;}
  if(BEND_OFF){W.kx=0;W.section=0;skyG.rotation.y=0;for(const m of ridges)m.scale.y=1;return;}
  W.kx=TK.K(s);W.section=TK.sec(s);skyG.rotation.y=Math.atan(hx)*.4;
  const lt=W.section===2?1.75:1;ridgeLift+=(lt-ridgeLift)*Math.min(1,dt*.6);for(const m of ridges)m.scale.y=ridgeLift;}
 W.setAtmos=(time,rn)=>{W.time=ATM[time]?time:'sunset';W.rain=!!rn;applyAtmos();};
 W.setQuality=q=>{W.q=['low','medium','high'].includes(q)?q:'medium';applyQuality();};
 /* every frame */
 W.update=(dt,d,cam,px,t,speed)=>{
  trackFrame(dt,d);
  roadTex.offset.y=(roadTex.offset.y+d/TILE)%1;rtL.offset.x=(rtL.offset.x+d/4)%1;rtR.offset.x=((rtR.offset.x-d/4)%1+1)%1;
  for(const s of scrollTex)s.t.offset.y=(s.t.offset.y+d/s.per)%1;
  if(sea){const st=sea.userData.t;st.offset.y=(st.offset.y+d/18+dt*.01)%1;st.offset.x=(st.offset.x+dt*.004)%1;}
  if(W.foam)W.foam.offset.y=(W.foam.offset.y+d/30)%1;
  for(const m of movers){m.o.position.z+=d;if(m.o.position.z>14){m.o.position.z-=m.span;if(m.re)m.re(m.o);}}
  skyG.position.copy(cam.position);
  sun.target.position.set(px,0,-10);sun.position.copy(sun.target.position).addScaledVector(sunDir,100);
  if(W.rain&&rain){rain.position.set(cam.position.x,0,cam.position.z);const p=rain.geometry.attributes.position.array,fall=26*dt,dz=(speed*.7+4)*dt,sl=.05+speed*.012;
   for(let i=0;i<rainN;i++){const o=i*6;p[o+1]-=fall;p[o+4]-=fall;p[o+2]+=dz;p[o+5]=p[o+2]-sl;if(p[o+1]<0||p[o+2]>8)resetDrop(i);}rain.geometry.attributes.position.needsUpdate=true;
   if(W.time!=='day'){nextFlash-=dt;if(nextFlash<0){flash=.35;nextFlash=rnd(7,16);if(W.onThunder)setTimeout(W.onThunder,rnd(300,1200));}}}
  if(flash>0){flash=Math.max(0,flash-dt);const f=(flash>.25||(flash<.15&&flash>.08))?1:0;U.flash.value=f*.55;hemi.intensity=W.baseHemi+f*2.2;}
 };
 W.ROAD_W=ROAD_W;noBend(skyG);
 W.setQuality('medium');
 return W;}

window.HRW={create,MAPS,ATM};
})();
