/* Highway Rider — 3D models: bikes, riders and traffic.
   Everything is built from code (no model files), so the whole game stays small. */
(function(){
'use strict';
const T=THREE;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const C=h=>new T.Color(h).convertSRGBToLinear();
function std(h,o){const m=new T.MeshStandardMaterial(Object.assign({roughness:.5,metalness:.1},o||{}));m.color=C(h);return m;}
function glow(h){const m=new T.MeshBasicMaterial({toneMapped:false});m.color=C(h);return m;}

/* ---------- shop data ---------- */
const BIKES=[
 {id:'scout',  name:'Scout 150',   kind:'Commuter',  price:0,     top:52,acc:9.5, grip:13,  tank:.8, paints:[0xc62828,0x1e63c8,0x26262b,0xf2f0ea]},
 {id:'volt',   name:'Volt 250',    kind:'Street',    price:800,   top:58,acc:11,  grip:14,  tank:.9, paints:[0xffcf3a,0x8fd13c,0xff7a1a,0x6e7380]},
 {id:'blaze',  name:'Blaze R3',    kind:'Sport',     price:2000,  top:66,acc:10.5,grip:12.5,tank:1,  paints:[0xff4b2b,0x1f5fd6,0x1c1c22,0xf2f0ea]},
 {id:'fox',    name:'Desert Fox',  kind:'Adventure', price:3500,  top:61,acc:11.5,grip:15.5,tank:1.2,paints:[0xd9a85b,0xff7a1a,0xeeeeee,0x5d6b3a]},
 {id:'ghost',  name:'Ghost 900',   kind:'Tourer',    price:5000,  top:70,acc:10.5,grip:13,  tank:1.6,paints:[0xe9e6f2,0xa7adb8,0x1b2a4a,0x7a1f2b]},
 {id:'thunder',name:'Thunder V2',  kind:'Cruiser',   price:7500,  top:64,acc:13.5,grip:11.5,tank:1.2,paints:[0x141416,0x8b0f1a,0x0f6b6b,0xeadfc8]},
 {id:'viper',  name:'Viper 1000RR',kind:'Superbike', price:12000, top:80,acc:12,  grip:13.5,tank:1.2,paints:[0x2bd156,0xe0262f,0x1d4fd8,0x16161a]},
 {id:'mamba',  name:'Black Mamba', kind:'Supersport',price:16000, top:84,acc:13,  grip:14,  tank:1.3,paints:[0x18181c,0x34373d,0xf2f0ea,0x1d3fa8]},
 {id:'neon',   name:'Neon X',      kind:'Electric',  price:20000, top:88,acc:15,  grip:15,  tank:1.5,paints:[0x2fd6ff,0xff3ad0,0x9dff3a,0xffb020]}];
const RIDERS=[
 {id:'arafat',name:'Arafat',price:0,kind:'Creator',f:false,suit:'tee',second:0xeae5d8,visor:0x1a2030,glove:0x9c6b4c,boot:0x151518,extra:'face',tag:'ARAFAT',skin:0x9c6b4c,hair:0x120e0c,suits:[0x58595b,0x1d1d22,0xf2f0ea,0x24427a,0xa8262e,0x2d6b45,0x6b3f8e,0xd9792a],helms:[null,0x1d1d22,0xf2f0ea,0xc0392b,0x2f5fd0,0xf1c40f,0x16a085,0x7f8c8d],glb:'arafat.glb',noColors:true}];

/* ---------- shared materials ---------- */
const M={
 tyre:std(0x1b1a1f,{roughness:.92}), rim:std(0xb8b8c4,{metalness:.9,roughness:.22}), darkRim:std(0x2a2a30,{metalness:.7,roughness:.3}),
 chrome:std(0xf0f0f6,{metalness:1,roughness:.1}), alu:std(0xb9bcc4,{metalness:.85,roughness:.32}), black:std(0x1a1a1e,{roughness:.55}),
 carbon:std(0x24242a,{roughness:.3,metalness:.4}), seat:std(0x1c1a1f,{roughness:.85}), engine:std(0x3b3b44,{metalness:.75,roughness:.35}),
 glass:std(0xaad8ff,{transparent:true,opacity:.42,roughness:.04,metalness:.3}), tint:std(0x10131a,{roughness:.08,metalness:.7}),
 gold:std(0xd4a531,{metalness:1,roughness:.28}), red:std(0xd8202a,{roughness:.35}), orange:std(0xff7a1a,{roughness:.4}), white:std(0xf4f2ee,{roughness:.35}),
 head:glow(0xfff6e2), tail:glow(0xff2232), amber:glow(0xffa21a), plate:std(0xf2f2f2,{roughness:.6}), amberLens:std(0xffa21a,{roughness:.2,metalness:.1})};
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
(()=>{const tr=ctex(64,64,(g,w,h)=>{g.fillStyle='#1d1c22';g.fillRect(0,0,w,h);g.fillStyle='#0d0c10';
  for(const [y0,y1] of [[0,10],[54,64]])for(let x=0;x<w;x+=8){g.beginPath();g.moveTo(x,y0);g.lineTo(x+4,y0);g.lineTo(x+7,y1);g.lineTo(x+3,y1);g.fill();}
  g.fillStyle='#2a2930';g.fillRect(0,18,w,2);g.fillRect(0,44,w,2);});
 tr.wrapS=tr.wrapT=T.RepeatWrapping;tr.repeat.set(14,1);M.tyre.map=tr;})();
M.rotor=new T.MeshStandardMaterial({map:ctex(128,128,(g,w)=>{const c=w/2;g.clearRect(0,0,w,w);g.fillStyle='#c9ccd4';g.beginPath();g.arc(c,c,62,0,7);g.arc(c,c,34,0,7,true);g.fill();
  g.fillStyle='#8a8d96';g.beginPath();g.arc(c,c,34,0,7);g.arc(c,c,14,0,7,true);g.fill();g.globalCompositeOperation='destination-out';
  for(let k=0;k<24;k++){const a=k/24*Math.PI*2;for(const r of[44,54]){g.beginPath();g.arc(c+Math.cos(a+(r>50?.13:0))*r,c+Math.sin(a+(r>50?.13:0))*r,3.2,0,7);g.fill();}}
  for(let k=0;k<5;k++){const a=k/5*Math.PI*2;g.beginPath();g.arc(c+Math.cos(a)*24,c+Math.sin(a)*24,6,0,7);g.fill();}}),alphaTest:.5,metalness:.85,roughness:.35,side:T.DoubleSide});
const PLATES={};
function plateMat(txt){if(PLATES[txt])return PLATES[txt];const t=ctex(128,72,(g,w,h)=>{g.fillStyle='#f4f1e6';g.fillRect(0,0,w,h);g.strokeStyle='#222';g.lineWidth=4;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#16161a';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+2);});
 return PLATES[txt]=new T.MeshStandardMaterial({map:t,roughness:.45,metalness:.1});}
const accentOf=h=>{const c=new T.Color(h);return(.2126*c.r+.7152*c.g+.0722*c.b)>.55?0x1b1b21:0xf4f2ee;};

/* ---------- geometry helpers ---------- */
function mesh(geo,mat,parent,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;if(parent)parent.add(m);return m;}
function sideShape(pts){const s=new T.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){const p=pts[i];if(p.length===4)s.quadraticCurveTo(p[2],p[3],p[0],p[1]);else s.lineTo(p[0],p[1]);}return s;}
function smooth(g,deg){const pos=g.attributes.position,nor=g.attributes.normal,n=pos.count,cos=Math.cos((deg||48)*Math.PI/180),map=new Map(),keys=new Array(n),fn=new Array(n);
 for(let i=0;i<n;i++){const k=Math.round(pos.getX(i)*2e3)+'|'+Math.round(pos.getY(i)*2e3)+'|'+Math.round(pos.getZ(i)*2e3);keys[i]=k;fn[i]=V(nor.getX(i),nor.getY(i),nor.getZ(i));let a=map.get(k);if(!a)map.set(k,a=[]);a.push(i);}
 const out=new Float32Array(n*3),acc=V(0,0,0);
 for(let i=0;i<n;i++){acc.set(0,0,0);for(const j of map.get(keys[i]))if(fn[i].dot(fn[j])>cos)acc.add(fn[j]);acc.normalize();out[i*3]=acc.x;out[i*3+1]=acc.y;out[i*3+2]=acc.z;}
 g.setAttribute('normal',new T.BufferAttribute(out,3));return g;}
// side profile [[z,y],...] (z forward is negative), extruded across the bike to width w
function side(pts,w,bev){const b=bev==null?Math.min(.035,w*.22):bev;const d=Math.max(.002,w-2*b);
 const g=new T.ExtrudeGeometry(sideShape(pts),{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b*.8,bevelSegments:3,curveSegments:12});
 g.translate(0,0,-d/2);g.rotateY(-Math.PI/2);return smooth(g);}
function arcBand(ri,ro,a0,a1,w){const s=new T.Shape();s.absarc(0,0,ro,a0,a1,false);s.absarc(0,0,ri,a1,a0,true);
 const b=.012,g=new T.ExtrudeGeometry(s,{depth:w-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:24});g.translate(0,0,-(w-2*b)/2);g.rotateY(-Math.PI/2);return smooth(g);}
const UP=V(0,1,0);
function rod(parent,a,b,r1,r2,mat,seg){const d=V(0,0,0).subVectors(b,a),L=d.length();const m=mesh(new T.CylinderGeometry(r2==null?r1:r2,r1,L,seg||10),mat,parent);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(UP,d.normalize());return m;}
function pipe(parent,pts,r,mat){const c=new T.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],p[2])));return mesh(new T.TubeGeometry(c,Math.max(12,pts.length*8),r,10,false),mat,parent);}
function ball(parent,p,r,mat){return mesh(new T.SphereGeometry(r,16,12),mat,parent,p.x,p.y,p.z);}
function box(parent,w,h,d,mat,x,y,z){return mesh(new T.BoxGeometry(w,h,d),mat,parent,x,y,z);}
function disc(parent,r,w,mat,x,y,z,seg){const g=new T.CylinderGeometry(r,r,w,seg||24);g.rotateZ(Math.PI/2);return mesh(g,mat,parent,x,y,z);}
function lamp(parent,w,h,mat,x,y,z){const m=box(parent,w,h,.03,mat,x,y,z);m.castShadow=false;return m;}
function chain(b,pz,py,rz,R){disc(b,.12,.012,M.alu,-.1,R,rz,28);disc(b,.05,.02,M.black,-.1,py,pz,14);rod(b,V(-.1,py+.05,pz),V(-.1,R+.12,rz),.009,.009,M.black,5);rod(b,V(-.1,py-.05,pz),V(-.1,R-.12,rz),.009,.009,M.black,5);}
function mirror(b,a,c){rod(b,a,c,.009,.009,M.black,6);const m=mesh(new T.SphereGeometry(.05,14,10),M.black,b,c.x,c.y,c.z);m.scale.set(1.35,.78,.5);const gl=mesh(new T.CircleGeometry(.044,18),M.chrome,b,c.x,c.y,c.z+.026);gl.scale.set(1.3,.75,1);}
function mirrors(b,a,c){for(const s of[-1,1])mirror(b,V(s*a[0],a[1],a[2]),V(s*c[0],c[1],c[2]));}
function inds(b,x,y,z){for(const s of[-1,1]){const m=mesh(new T.SphereGeometry(.026,10,8),M.amberLens,b,s*x,y,z);m.scale.set(1,.7,1.5);}}
function plate(b,txt,y,z,tilt){const m=box(b,.2,.12,.012,plateMat(txt),0,y,z);m.rotation.x=tilt||0;rod(b,V(0,y+.05,z-.05),V(0,y+.1,z-.18),.012,.012,M.black,6);}
function topStripe(b,x0,y0,x1,y1,cy,w,mat,xs){const g=side([[x0,y0],[x1,y1,(x0+x1)/2,cy],[x1,y1+.014],[x0,y0+.014,(x0+x1)/2,cy+.014]],w,.003);for(const x of xs){const m=mesh(g,mat,b);m.position.x=x;m.castShadow=false;}}

/* wheel: returns a group to spin around x */
function wheel(parent,z,R,tw,style,rimMat,accent,pin){
 const g=new T.Group();g.position.set(0,R,z);parent.add(g);
 const tg=new T.TorusGeometry(R-tw*.5,tw*.5,12,40);tg.rotateY(Math.PI/2);tg.scale(tw>.15?1.35:1,1,1);mesh(tg,M.tyre,g);
 const rr=R-tw*.9;
 if(style==='neon'){mesh((()=>{const t=new T.TorusGeometry(rr,.014,8,48);t.rotateY(Math.PI/2);return t;})(),accent,g).castShadow=false;disc(g,rr-.01,.03,M.darkRim);disc(g,.06,.14,M.black);}
 else if(style==='spoke'){const ring=new T.TorusGeometry(rr,.012,6,40);ring.rotateY(Math.PI/2);mesh(ring,M.chrome,g);disc(g,.07,.12,M.alu);
  for(let k=0;k<16;k++){const a=k/16*Math.PI*2,s=k%2?.03:-.03;rod(g,V(s,0,0),V(0,Math.cos(a)*rr,Math.sin(a)*rr),.004,.004,M.chrome,4);}}
 else{disc(g,rr,.035,rimMat||M.rim,0,0,0,32);disc(g,rr*.55,.05,M.black);
  const sp=style==='y5'?5:style==='y6'?6:10;for(let k=0;k<sp;k++){const a=k/sp*Math.PI*2;const s=box(g,.05,rr*.95,.035,rimMat||M.rim,0,Math.cos(a)*rr*.5,Math.sin(a)*rr*.5);s.rotation.x=-a;}
  disc(g,.07,.12,M.alu);}
 if(pin){const pg=new T.TorusGeometry(rr-.008,.006,4,48);pg.rotateY(Math.PI/2);for(const x of[-.02,.02]){const p=mesh(pg,pin,g,x,0,0);p.castShadow=false;}}
 if(style!=='spoke'&&style!=='neon'){disc(g,R*.55,.008,M.rotor,.075,0,0,40);box(g,.05,.1,.09,accent===M.gold?M.gold:M.red,.085,R*.34,-R*.34);}
 else if(style==='spoke'){disc(g,R*.42,.008,M.rotor,.07,0,0,32);box(g,.04,.08,.07,M.alu,.08,R*.3,-R*.3);}
 return g;}
function fork(parent,axleZ,R,top,mat,spread){const s=spread||.1;for(const sx of[-s,s])rod(parent,V(sx,R,axleZ),V(sx,top[1],top[0]),.035,.04,mat);box(parent,s*2+.12,.05,.1,M.alu,0,top[1]+.01,top[0]);}
function swingarm(parent,pivot,axleZ,R,mat){for(const sx of[-.11,.11])rod(parent,V(sx,pivot[1],pivot[0]),V(sx,R,axleZ),.03,.025,mat||M.alu);}
function bars(parent,pts,grips){pipe(parent,pts,.016,M.chrome);for(const x of[-1,1]){const g=grips;rod(parent,V(x*g[0]-x*.06,g[1],g[2]),V(x*g[0]+x*.06,g[1],g[2]),.022,.022,M.black,8);}}

/* ---------- bikes ---------- */
let MAMBA_DECAL=null;
function mambaDecal(){if(MAMBA_DECAL)return MAMBA_DECAL;const t=ctex(512,150,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#c8ff1e';x.font='italic 400 112px "Russo One","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('MAMBA',w/2,h/2+4);});
 MAMBA_DECAL=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,emissive:C(0x1e2a00)});
 if(document.fonts&&document.fonts.load)document.fonts.load('400 112px "Russo One"').then(()=>{const c=t.image,x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle='#c8ff1e';x.font='italic 400 112px "Russo One","Arial Black",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('MAMBA',c.width/2,c.height/2+4);t.needsUpdate=true;}).catch(()=>{});
 return MAMBA_DECAL;}
/* ---------- Black Mamba: realistic supersport (lofted bodywork, real wheels, brakes and fork) ---------- */
const TAU=Math.PI*2;
function mono(k){const n=k.length,xs=k.map(q=>q[0]),ys=k.map(q=>q[1]),d=[],m=[];
 for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/(xs[i+1]-xs[i]));
 m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
 for(let i=0;i<n-1;i++){if(!d[i]){m[i]=m[i+1]=0;continue;}const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*d[i];m[i+1]=t*b*d[i];}}
 return x=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];let i=0;while(x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,t2=t*t,t3=t2*t;
  return(2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*ys[i+1]+(t3-t2)*h*m[i+1];};}
const sgp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
/* cross-section: superellipse between y0..y1, half width w. t=0 bottom, PI/2 right side, PI top, 3PI/2 left side */
/* sharp-edged section: s.poly = right half from bottom centre to top centre (x 0..1, y -1..1), optional s.poly2 blended by s.k */
function polyPts(s){const A=s.poly,B=s.poly2,k=s.k||0,h=(s.y1-s.y0)/2,yc=(s.y0+s.y1)/2;return A.map((p,i)=>{const x=B?p[0]+(B[i][0]-p[0])*k:p[0],y=B?p[1]+(B[i][1]-p[1])*k:p[1];return[x*s.w*(1+(s.tb||0)*y),yc+y*h];});}
function secXY(s,t){if(s.poly){const P=polyPts(s),m=P.length-1;let tt=((t%TAU)+TAU)%TAU,sd=1;if(tt>Math.PI){tt=TAU-tt;sd=-1;}
  const f=tt/Math.PI*m,i=Math.min(m-1,Math.floor(f)),u=f-i;return[(s.xo||0)+sd*(P[i][0]+(P[i+1][0]-P[i][0])*u),P[i][1]+(P[i+1][1]-P[i][1])*u];}
 const c=Math.cos(t),e=2/(c>0?(s.nb||s.n):s.n),sy=-sgp(c,e);return[(s.xo||0)+s.w*sgp(Math.sin(t),e)*(1+(s.tb||0)*sy),(s.y0+s.y1)/2+(s.y1-s.y0)/2*sy];}
function geoMerge(list){const P=[],N=[],U=[];
 for(const [g0,m] of list){const g=g0.index?g0.toNonIndexed():g0.clone();if(!g.attributes.normal)g.computeVertexNormals();if(m)g.applyMatrix4(m);
  const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv?g.attributes.uv.array:new Float32Array(p.length/3*2),o=m&&m.determinant()<0?[0,2,1]:[0,1,2];
  for(let i=0;i<p.length/9;i++)for(const k of o){const v=i*3+k;P.push(p[v*3],p[v*3+1],p[v*3+2]);N.push(n[v*3],n[v*3+1],n[v*3+2]);U.push(u[v*2],u[v*2+1]);}
  g.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));return g;}
/* merge every still mesh under root into one mesh per material (far fewer draw calls on phones) */
function mergeStatic(root){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),by=new Map(),dead=[];
 (function walk(o){for(const c of o.children){if(c.userData.own)continue;if(c.isMesh){if(!by.has(c.material))by.set(c.material,{l:[],ro:0});const e=by.get(c.material);e.l.push([c.geometry,new T.Matrix4().multiplyMatrices(inv,c.matrixWorld)]);e.ro=Math.max(e.ro,c.renderOrder);dead.push(c);}walk(c);}})(root);
 for(const c of dead){if(c.parent)c.parent.remove(c);c.geometry.dispose();}
 for(const [mat,e] of by){const m=new T.Mesh(geoMerge(e.l),mat);m.castShadow=!mat.isMeshBasicMaterial&&!mat.transparent;m.receiveShadow=true;m.renderOrder=e.ro;root.add(m);}}
function Loft(f,z0,z1,nz,nt,caps){const s0=f(z0);if(s0.poly){const m=s0.poly.length-1;nt=2*m*Math.max(1,Math.round(nt/(2*m)));}
 const L={f,z0,z1,pt(z,t,o){const q=secXY(f(z),t);return(o||V(0,0,0)).set(q[0],q[1],z);},
  nrm(z,t,o){const e=.003,a=this.pt(Math.max(z0,z-e),t),b=this.pt(Math.min(z1,z+e),t),c=this.pt(z,t-e),d=this.pt(z,t+e);return(o||V(0,0,0)).crossVectors(d.sub(c),b.sub(a)).normalize();}};
 const pos=[],uv=[],idx=[],nr=nt+1;
 for(let i=0;i<=nz;i++){const z=z0+(z1-z0)*i/nz,s=f(z);for(let j=0;j<=nt;j++){const q=secXY(s,TAU*j/nt);pos.push(q[0],q[1],z);uv.push(i/nz,j/nt);}}
 for(let i=0;i<nz;i++)for(let j=0;j<nt;j++){const a=i*nr+j,b=a+nr;idx.push(a,a+1,b,b,a+1,b+1);}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 if(s0.poly){g=g.toNonIndexed();g.computeVertexNormals();smooth(g,30);}
 else{const nn=g.attributes.normal;for(let i=0;i<=nz;i++){const a=i*nr,b=a+nt,x=nn.getX(a)+nn.getX(b),y=nn.getY(a)+nn.getY(b),z=nn.getZ(a)+nn.getZ(b),l=Math.hypot(x,y,z)||1;nn.setXYZ(a,x/l,y/l,z/l);nn.setXYZ(b,x/l,y/l,z/l);}}
 const parts=[[g]];
 for(const e of[0,1]){if(caps&&!caps[e])continue;const z=e?z1:z0,s=f(z),cp=[s.xo||0,(s.y0+s.y1)/2,z],ci=[],nm=[0,0,e?1:-1];
  for(let j=0;j<=nt;j++){const q=secXY(s,TAU*j/nt);cp.push(q[0],q[1],z);nm.push(0,0,e?1:-1);}
  for(let j=1;j<=nt;j++)e?ci.push(0,j,j+1):ci.push(0,j+1,j);
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cp,3));cg.setAttribute('normal',new T.Float32BufferAttribute(nm,3));cg.setIndex(ci);parts.push([cg]);}
 L.geo=parts.length>1?geoMerge(parts):g;return L;}
function yT(L,z,y,sd){const s=L.f(z);if(s.poly){const P=polyPts(s),m=P.length-1;let t=Math.PI;if(y<=P[0][1])t=0;else for(let i=0;i<m;i++){if(y<=P[i+1][1]){const d=P[i+1][1]-P[i][1];t=Math.PI*(i+(d>1e-9?(y-P[i][1])/d:0))/m;break;}}return sd<0?TAU-t:t;}
 const h=(s.y1-s.y0)/2,sy=Math.max(-.998,Math.min(.998,(y-(s.y0+s.y1)/2)/h));const c=sy<0?Math.pow(-sy,(s.nb||s.n)/2):-Math.pow(sy,s.n/2);const t=Math.acos(c);return sd<0?TAU-t:t;}
/* a piece laid on a loft surface (stripes, lights, decals, windscreen). map(a,b) -> [z,t] */
function patch(L,map,nu,nv,off,mat,par,uvf,renorm){const pos=[],nor=[],uv=[],idx=[],p=V(0,0,0),n=V(0,0,0);
 for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const a=i/nu,b=j/nv,q=map(a,b);L.pt(q[0],q[1],p);L.nrm(q[0],q[1],n);p.addScaledVector(n,typeof off==='function'?off(a,b):off);pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);const w=uvf?uvf(a,b):[a,b];uv.push(w[0],w[1]);}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const k=Math.floor(nu/2)*(nv+1)+Math.floor(nv/2),q=i=>V(pos[i*3],pos[i*3+1],pos[i*3+2]),A=q(k);
 if(V(0,0,0).crossVectors(q(k+nv+1).sub(A),q(k+1).sub(A)).dot(V(nor[k*3],nor[k*3+1],nor[k*3+2]))<0)for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 if(renorm)g.computeVertexNormals();const m=mesh(g,mat,par);if(mat.isMeshBasicMaterial)m.castShadow=false;return m;}
const py=(L,sd,map,nu,nv,off,mat,par,uvf)=>patch(L,(a,b)=>{const q=map(a,b);return[q[0],yT(L,q[0],q[1],sd)];},nu,nv,off,mat,par,uvf);
/* surface of revolution around x: prof = [[radius, x], ...] with x increasing */
function revolve(prof,seg){const np=prof.length,pos=[],uv=[],idx=[];
 for(let i=0;i<=seg;i++){const f=i/seg*TAU,c=Math.cos(f),s=Math.sin(f);for(let j=0;j<np;j++){const r=prof[j][0];pos.push(prof[j][1],r*c,r*s);uv.push(i/seg,j/(np-1));}}
 for(let i=0;i<seg;i++)for(let j=0;j<np-1;j++){const a=i*np+j,b=a+np;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 const nn=g.attributes.normal;for(let j=0;j<np;j++){const a=j,b=seg*np+j,x=nn.getX(a)+nn.getX(b),y=nn.getY(a)+nn.getY(b),z=nn.getZ(a)+nn.getZ(b),l=Math.hypot(x,y,z)||1;nn.setXYZ(a,x/l,y/l,z/l);nn.setXYZ(b,x/l,y/l,z/l);}
 return g;}
function tireProf(R,rimR,W,wb){const rc=rimR+(R-rimR)*.38,aU=R-rc,aD=rc-rimR,ax=W/2,g=Math.acos(Math.min(.97,wb/ax)),out=[],N=28;
 for(let k=0;k<=N;k++){const th=Math.PI+g-(Math.PI+2*g)*k/N,s=Math.sin(th),c=Math.cos(th);out.push([rc+(s>0?aU*Math.pow(s,.8):-aD*Math.pow(-s,1)),ax*sgp(c,.85)]);}
 return out;}
function spokeGeo(r0,r1){const s=new T.Shape(),rm=r0+(r1-r0)*.5;
 s.moveTo(-.024,r0);s.quadraticCurveTo(-.011,r0+(rm-r0)*.6,-.012,rm);s.quadraticCurveTo(-.03,rm+(r1-rm)*.55,-.046,r1);s.lineTo(-.026,r1+.002);
 s.quadraticCurveTo(-.012,rm+(r1-rm)*.5,0,rm+.035);s.quadraticCurveTo(.012,rm+(r1-rm)*.5,.026,r1+.002);s.lineTo(.046,r1);
 s.quadraticCurveTo(.03,rm+(r1-rm)*.55,.012,rm);s.quadraticCurveTo(.011,r0+(rm-r0)*.6,.024,r0);s.lineTo(-.024,r0);
 const g=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.005,bevelSize:.004,bevelSegments:2,curveSegments:4});g.translate(0,0,-.006);g.rotateY(Math.PI/2);return smooth(g,40);}
function sprocketGeo(){const s=new T.Shape(),n=42,ro=.1,ri=.091;
 for(let k=0;k<n;k++){const a=k/n*TAU,da=TAU/n;[[ri,a],[ro,a+da*.28],[ro,a+da*.5],[ri,a+da*.78]].forEach(([r,t],i)=>{const x=Math.cos(t)*r,y=Math.sin(t)*r;k||i?s.lineTo(x,y):s.moveTo(x,y);});}
 for(let k=0;k<5;k++){const a=k/5*TAU,h=new T.Path();h.absarc(Math.cos(a)*.062,Math.sin(a)*.062,.017,0,TAU,true);s.holes.push(h);}
 const h0=new T.Path();h0.absarc(0,0,.032,0,TAU,true);s.holes.push(h0);
 const g=new T.ExtrudeGeometry(s,{depth:.006,bevelEnabled:false,curveSegments:8});g.translate(0,0,-.003);g.rotateY(Math.PI/2);return g;}
let MT=null;
function mTex(){if(MT)return MT;MT={};
 MT.tire=ctex(1024,128,(g,w,h)=>{g.fillStyle='#141416';g.fillRect(0,0,w,h);g.fillStyle='#1a1a1d';g.fillRect(0,0,w,38);g.fillRect(0,h-38,w,38);
  g.strokeStyle='#08080a';g.lineWidth=3;for(let k=0;k<26;k++){const x=k*w/26;g.beginPath();g.moveTo(x,44);g.lineTo(x+24,58);g.stroke();g.beginPath();g.moveTo(x+20,h-44);g.lineTo(x+44,h-58);g.stroke();}
  g.fillStyle='#2c2c31';g.font='bold 11px sans-serif';g.textBaseline='middle';for(const y of[17,h-17])for(let k=0;k<2;k++)g.fillText('HR  SPORT  RADIAL      ZR17      TUBELESS',k*w/2+70,y);});
 MT.rotor=new T.MeshStandardMaterial({map:ctex(256,256,(g,w)=>{const c=w/2;g.clearRect(0,0,w,w);g.fillStyle='#b8bbc2';g.beginPath();
  for(let k=0;k<=360;k++){const a=k/360*TAU,r=123-4*(.5+.5*Math.cos(a*22)),x=c+Math.cos(a)*r,y=c+Math.sin(a)*r;k?g.lineTo(x,y):g.moveTo(x,y);}
  g.moveTo(c+84,c);g.arc(c,c,84,0,TAU,true);g.fill();
  g.strokeStyle='rgba(80,82,88,.45)';g.lineWidth=1;for(let r=88;r<119;r+=3){g.beginPath();g.arc(c,c,r,0,TAU);g.stroke();}
  g.globalCompositeOperation='destination-out';for(let k=0;k<30;k++){const a=k/30*TAU;for(const [r,o] of[[96,0],[109,.105]]){g.beginPath();g.arc(c+Math.cos(a+o)*r,c+Math.sin(a+o)*r,3.6,0,TAU);g.fill();}}
  g.globalCompositeOperation='source-over';g.fillStyle='#71747c';g.beginPath();g.arc(c,c,34,0,TAU);g.fill();
  for(let k=0;k<6;k++){g.save();g.translate(c,c);g.rotate(k/6*TAU);g.beginPath();g.moveTo(28,-7);g.lineTo(88,-4.5);g.lineTo(88,4.5);g.lineTo(28,7);g.fill();g.restore();}
  g.fillStyle='#e0e2e6';for(let k=0;k<12;k++){const a=k/12*TAU+.26;g.beginPath();g.arc(c+Math.cos(a)*86,c+Math.sin(a)*86,4.6,0,TAU);g.fill();}
  g.globalCompositeOperation='destination-out';g.beginPath();g.arc(c,c,17,0,TAU);g.fill();for(let k=0;k<6;k++){const a=k/6*TAU+.52;g.beginPath();g.arc(c+Math.cos(a)*30,c+Math.sin(a)*30,5,0,TAU);g.fill();}}),
  alphaTest:.5,metalness:.85,roughness:.3,side:T.DoubleSide});
 const cb=ctex(64,64,(g,w)=>{g.fillStyle='#121316';g.fillRect(0,0,w,w);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=((x+(y>>0))>>1)&1;const gr=g.createLinearGradient(x*8,y*8,x*8+(v?8:0),y*8+(v?0:8));gr.addColorStop(0,'#2e3035');gr.addColorStop(.5,'#18191c');gr.addColorStop(1,'#26282d');g.fillStyle=gr;g.fillRect(x*8+.5,y*8+.5,7,7);}});
 cb.wrapS=cb.wrapT=T.RepeatWrapping;cb.repeat.set(5,3);MT.carbon=cb;
 {const t=ctex(64,64,(g,w)=>{g.fillStyle='#2a2b30';g.fillRect(0,0,w,w);for(let y=0;y<w;y+=8){g.fillStyle='#4d5057';g.fillRect(0,y,w,3);g.fillStyle='#141518';g.fillRect(0,y+3,w,2);}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,10);MT.fins=t;}
 MT.heat=ctex(256,4,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'#cdb88c');gr.addColorStop(.25,'#b3824c');gr.addColorStop(.45,'#7c5b90');gr.addColorStop(.62,'#4e70aa');gr.addColorStop(1,'#90949c');g.fillStyle=gr;g.fillRect(0,0,w,h);});
 MT.dash=ctex(256,128,(g,w,h)=>{g.fillStyle='#04060a';g.fillRect(0,0,w,h);g.lineWidth=8;for(let k=0;k<30;k++){const a=Math.PI*1.1+k/30*Math.PI*.8;g.strokeStyle=k>24?'#ff3b3b':k>19?'#c8ff1e':'#d6e0ea';g.beginPath();g.arc(128,122,98,a,a+.065);g.stroke();}
  g.fillStyle='#c8ff1e';g.font='bold 44px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('N',128,82);g.fillStyle='#9aa6b2';g.font='bold 13px sans-serif';g.fillText('MAMBA  750',128,112);});
 return MT;}
function mWheel(par,z,R,W,front,mats){const g=new T.Group();g.position.set(0,R,z);g.userData.own=true;par.add(g);
 const rimR=.215,wb=front?.044:.072,wr=wb+.004;
 mesh(revolve(tireProf(R,rimR,W,wb),64),mats.tire,g);
 mesh(revolve([[rimR+.013,-wr],[rimR+.004,-wr+.003],[rimR-.004,-wr+.01],[rimR-.011,-wr*.45],[rimR-.013,0],[rimR-.011,wr*.45],[rimR-.004,wr-.01],[rimR+.004,wr-.003],[rimR+.013,wr]],64),mats.rim,g);
 const sg=spokeGeo(.045,rimR-.008);for(let k=0;k<5;k++){const q=sg.clone();q.rotateX(k*TAU/5+(front?0:.31));mesh(q,mats.rim,g);}sg.dispose();
 const hb=new T.CylinderGeometry(.05,.05,wb*1.6,24);hb.rotateZ(Math.PI/2);mesh(hb,mats.rim,g);
 const ax=new T.CylinderGeometry(.021,.021,wb*2+.07,16);ax.rotateZ(Math.PI/2);mesh(ax,M.alu,g);
 return g;}
function buildMamba(b,P,pm){
 const R=.31,fz=-.74,rz=.72,X=mTex();
 const LIME=new T.MeshPhysicalMaterial({roughness:.3,metalness:.12,clearcoat:.9,clearcoatRoughness:.1});LIME.color=C(0xc4ff1a);LIME.emissive=C(0x1c2900);
 const LIMEw=LIME.clone();LIMEw.side=T.DoubleSide;
 const TRIM=std(0x121215,{roughness:.62,metalness:.05}),GUN=std(0x31343a,{metalness:.85,roughness:.34}),ENG=std(0x26272c,{metalness:.7,roughness:.42}),
  TIN=std(0xd8a93c,{metalness:1,roughness:.2}),RUB=std(0x17171a,{roughness:.92}),LENS=std(0x2a2f38,{metalness:1,roughness:.05}),VENT=std(0x050506,{roughness:.85}),
  COV=std(0x5a5d65,{metalness:.85,roughness:.3}),ALU2=std(0x60646c,{metalness:.9,roughness:.3}),ENGF=new T.MeshStandardMaterial({map:X.fins,metalness:.6,roughness:.5}),MUF=std(0x141416,{metalness:.6,roughness:.45}),CHN=std(0x2c2c30,{metalness:.9,roughness:.45}),
  HDR=new T.MeshStandardMaterial({map:X.heat,metalness:.95,roughness:.28}),
  CARB=new T.MeshPhysicalMaterial({map:X.carbon,metalness:.3,roughness:.35,clearcoat:1,clearcoatRoughness:.06}),
  TIRE=new T.MeshStandardMaterial({map:X.tire,roughness:.86,metalness:0}),
  GLS=new T.MeshPhysicalMaterial({transparent:true,opacity:.6,roughness:.04,metalness:.2,clearcoat:1,side:T.DoubleSide,depthWrite:false}),
  DASH=new T.MeshBasicMaterial({map:X.dash,toneMapped:false});GLS.color=C(0x0a0d13);
 /* wheels, discs, sprocket */
 const mw={tire:TIRE,rim:LIMEw},W1=mWheel(b,fz,R,.12,true,mw),W2=mWheel(b,rz,R,.19,false,mw);
 for(const sx of[-1,1]){const d=new T.CircleGeometry(.155,48);d.rotateY(Math.PI/2);mesh(d,X.rotor,W1,sx*.066,0,0);}
 {const d=new T.CircleGeometry(.112,40);d.rotateY(Math.PI/2);mesh(d,X.rotor,W2,.088,0,0);mesh(sprocketGeo(),COV,W2,-.09,0,0);}
 P.wheels.push(W1,W2);
 for(const sx of[-1,1])mesh(arcBand(.112,.168,.42,1.06,.046),M.gold,b,sx*.066,R,fz);
 mesh(arcBand(.072,.116,3.45,3.95,.038),M.gold,b,.088,R,rz);
 mesh(arcBand(R+.012,R+.029,.62,2.42,.128),CARB,b,0,R,fz);
 mesh(arcBand(R+.014,R+.03,1.5,2.5,.2),TRIM,b,0,R,rz);
 /* upside-down fork: gold inner tubes, black outer tubes */
 const fd=V(0,.953,.303).normalize(),fp=(s,sx)=>V(sx*.104,R,fz).addScaledVector(fd,s);
 for(const sx of[-1,1]){rod(b,fp(-.035,sx),fp(.075,sx),.03,.033,TRIM,14);rod(b,fp(.06,sx),fp(.33,sx),.026,.026,TIN,18);rod(b,fp(.322,sx),fp(.345,sx),.039,.039,RUB,18);
  rod(b,fp(.34,sx),fp(.68,sx),.037,.037,GUN,18);rod(b,fp(.68,sx),fp(.705,sx),.023,.023,M.gold,12);}
 {const tc=box(b,.31,.024,.1,M.alu);tc.position.copy(fp(.665,0));tc.quaternion.setFromUnitVectors(UP,fd);const bc=box(b,.32,.04,.1,GUN);bc.position.copy(fp(.5,0));bc.quaternion.setFromUnitVectors(UP,fd);}
 /* clip-on bars, grips, levers */
 for(const sx of[-1,1]){const G=V(sx*.29,.95,-.39),base=fp(.615,sx),u=G.clone().sub(base).normalize(),fw=V(0,-.12,-1).normalize(),at=(k,f)=>G.clone().addScaledVector(u,k).addScaledVector(fw,f||0);
  rod(b,base.clone().addScaledVector(fd,-.02),base.clone().addScaledVector(fd,.02),.045,.045,GUN,14);rod(b,base,at(-.05),.0125,.0125,GUN,10);
  rod(b,at(-.055),at(.06),.0175,.0175,RUB,12);rod(b,at(.06),at(.082),.019,.017,M.alu,12);
  box(b,.045,.03,.035,TRIM,...at(-.085).add(V(0,.012,-.012)).toArray());rod(b,at(-.075,.035),at(.07,.06),.0055,.0045,M.alu,6);}
 rod(b,V(.2,.975,-.47),V(.2,1.012,-.47),.017,.017,TRIM,12);
 /* fairing: nose, side panels and belly in one smooth shell */
 const wc=z=>{const d=z-fz;return Math.abs(d)<.385?R+Math.sqrt(.148225-d*d):0;};
 const F1=mono([[-1.0,.845],[-.97,.875],[-.93,.915],[-.88,.955],[-.82,.985],[-.74,1.0],[-.66,.99],[-.6,.955],[-.55,.918],[-.48,.895],[-.36,.884],[-.28,.875],[-.2,.84],[-.12,.74],[-.06,.63],[-.02,.55]]),
  F0=mono([[-1.0,.825],[-.97,.79],[-.93,.755],[-.88,.72],[-.6,.40],[-.36,.272],[-.3,.256],[-.12,.248],[-.06,.27],[-.02,.36]]),
  FW=mono([[-1.0,.012],[-.97,.05],[-.93,.095],[-.88,.14],[-.82,.178],[-.74,.208],[-.6,.235],[-.45,.252],[-.3,.26],[-.14,.258],[-.06,.248],[-.02,.215]]),
  FN=mono([[-1.0,3.0],[-.85,3.1],[-.6,3.4],[0,3.6]]),FT=mono([[-1,0],[-.75,-.1],[-.45,-.15],[0,-.15]]);
 const FPA=[[0,-1],[.5,-1],[.82,-.8],[.98,-.35],[1,.12],[.93,.5],[.74,.76],[.42,.93],[0,1]],FPB=[[0,-1],[.35,-.92],[.66,-.7],[.9,-.35],[1,.05],[.9,.42],[.68,.72],[.36,.92],[0,1]],FK=mono([[-1,1],[-.9,.75],[-.78,0]]);
 const FA=Loft(z=>({y0:Math.max(F0(z),wc(z)),y1:F1(z),w:FW(z),poly:FPA,poly2:FPB,k:FK(z),tb:FT(z)}),-1.0,-.02,74,16);mesh(FA.geo,pm,b);
 patch(FA,(a,t)=>[-.865+a*.3,Math.PI+(t*2-1)*(.42+.62*a)],22,14,(a,t)=>.003+.2*Math.pow(a,1.15)*Math.pow(Math.sin(Math.PI*t),.55),GLS,b,null,true);
 {const db=box(b,.17,.085,.026,TRIM,0,.99,-.6);db.rotation.x=-.95;const sc=new T.Mesh(new T.PlaneGeometry(.152,.07),DASH);sc.position.z=.0135;db.add(sc);}
 const cl=(z,y)=>{const s=FA.f(z);return Math.max(s.y0+.012,Math.min(s.y1-.012,y));};
 const SY=mono([[-.88,.80],[-.74,.748],[-.6,.718],[-.47,.665],[-.37,.565],[-.24,.49],[-.06,.455]]),ST=mono([[-.88,.004],[-.8,.016],[-.6,.024],[-.4,.026],[-.2,.016],[-.06,.006]]);
 for(const sd of[-1,1]){
  const zf=a=>-.975+a*.1,lo=a=>.815+a*.08,hi=a=>.85+a*.085-.01*a*a;
  py(FA,sd,(a,t)=>{const z=zf(a);return[z,cl(z,lo(a)+(hi(a)-lo(a))*t)];},12,4,.0016,LENS,b);
  py(FA,sd,(a,t)=>{const z=zf(.04+a*.9);return[z,cl(z,hi(.04+a*.9)-.014+t*.009)];},12,1,.0026,M.head,b);
  py(FA,sd,(a,t)=>{const z=zf(.13+a*.17);return[z,cl(z,(lo(.2)+hi(.2))/2-.004+(t*2-1)*.012*Math.sin(Math.PI*(.15+a*.7)))];},6,4,.0028,M.head,b);
  py(FA,sd,(a,t)=>{const z=zf(.1+a*.55);return[z,cl(z,lo(.1+a*.55)+.006+t*.004)];},8,1,.0026,M.head,b);
  {const z=zf(.45);P.lights.push(FA.pt(z,yT(FA,z,(lo(.45)+hi(.45))/2,sd)));}
  py(FA,sd,(a,t)=>{const z=-.34+a*.16;return[z,cl(z,.30+a*.03+t*(.14-a*.03))];},8,4,.0016,VENT,b);
  for(let k=0;k<3;k++)py(FA,sd,(a,t)=>{const z=-.335+a*.15;return[z,cl(z,.33+a*.03+k*.035+t*.008)];},8,1,.0022,GUN,b);
  py(FA,sd,(a,t)=>{const z=-.88+a*.82;return[z,cl(z,SY(z)+(t*2-1)*ST(z))];},48,3,.0014,LIME,b);
  py(FA,sd,(a,t)=>{const z=-.70+a*.5;return[z,cl(z,SY(z)+.055+(t*2-1)*.0035)];},30,1,.0014,LIME,b);
  py(FA,sd,(a,t)=>[-.47+a*.29,.70+t*.085],12,4,.0018,mambaDecal(),b,(a,t)=>[sd>0?1-a:a,t]);
  for(let k=0;k<3;k++)py(FA,sd,(a,t)=>{const z=-.68+a*.1-t*.02+k*.014;return[z,cl(z,.79+k*.03+t*.015)];},6,1,.0016,VENT,b);
  py(FA,sd,(a,t)=>{const z=-.93+a*.37;return[z,cl(z,.835+.1*Math.sin(a*1.4)+(t-.5)*.003)];},16,1,.0012,VENT,b);
  py(FA,sd,(a,t)=>{const y=.6+a*.26,z=-.42-a*.05+(t-.5)*.003;return[z,cl(z,y)];},12,1,.0012,VENT,b);
 }
 patch(FA,(a,t)=>[-.992+a*.06,(t*2-1)*.85],8,8,.0018,VENT,b);
 patch(FA,(a,t)=>{const z=-.35+a*.33;return[z,(t*2-1)*yT(FA,z,.345,1)];},16,12,.0012,TRIM,b);
 /* tank, seat, tail */
 const T1=mono([[-.56,.90],[-.50,.975],[-.42,1.035],[-.30,1.068],[-.16,1.062],[-.04,1.03],[.03,.99],[.07,.95]]),TW=mono([[-.56,.14],[-.48,.195],[-.36,.215],[-.22,.214],[-.1,.196],[.0,.16],[.07,.11]]);
 const TA=Loft(z=>({y0:.80,y1:T1(z),w:TW(z),n:3.3,nb:2.8,tb:.12}),-.56,.07,40,40);mesh(TA.geo,pm,b);
 for(const sd of[-1,1])py(TA,sd,(a,t)=>[-.17+a*.2,.855+t*.1],8,6,.002,RUB,b);
 {const z=-.34,p=TA.pt(z,Math.PI),n=TA.nrm(z,Math.PI),m=mesh(new T.CylinderGeometry(.034,.036,.008,24),GUN,b);m.position.copy(p).addScaledVector(n,.002);m.quaternion.setFromUnitVectors(UP,n);}
 const S1=mono([[.0,.935],[.06,.957],[.2,.968],[.36,.976],[.46,.986]]),SW=mono([[.0,.10],[.08,.14],[.25,.146],[.4,.132],[.46,.11]]);
 const SE=Loft(z=>({y0:.85,y1:S1(z),w:SW(z),n:4.4,nb:3,tb:-.06}),0,.46,30,32);mesh(SE.geo,M.seat,b);
 for(const sd of[-1,1])py(SE,sd,(a,t)=>{const z=.05+a*.36,s=SE.f(z);return[z,s.y1-.02+t*.0025];},24,1,.0009,LIME,b);
 const L0=mono([[.34,.86],[.5,.89],[.7,.96],[.935,1.015]]),L1=mono([[.34,.952],[.41,.985],[.48,1.04],[.62,1.10],[.8,1.122],[.935,1.088]]),LW=mono([[.34,.15],[.46,.154],[.6,.14],[.76,.108],[.88,.07],[.935,.046]]);
 const TPA=[[0,-1],[.62,-1],[.95,-.55],[1,.05],[.9,.55],[.6,.88],[0,1]];
 const TL=Loft(z=>({y0:L0(z),y1:L1(z),w:LW(z),poly:TPA,tb:.12}),.34,.935,40,12);mesh(TL.geo,pm,b);
 for(const sd of[-1,1]){py(TL,sd,(a,t)=>{const z=.44+a*.47,s=TL.f(z);return[z,s.y0+(s.y1-s.y0)*(.3+t*.075)];},24,1,.0014,LIME,b);
  py(TL,sd,(a,t)=>{const z=.56+a*.14,s=TL.f(z);return[z,s.y0+(s.y1-s.y0)*(.5+t*.13)+a*.01];},6,2,.0014,VENT,b);}
 {const s=TL.f(.935),sh=new T.Shape();for(let j=0;j<=40;j++){const q=secXY(s,TAU*j/40);j?sh.lineTo(q[0],q[1]):sh.moveTo(q[0],q[1]);}
  mesh(new T.ShapeGeometry(sh),TRIM,b,0,0,.9362);const tl=mesh(new T.ShapeGeometry(sh),M.tail,b,0,(s.y0+s.y1)/2*.68+.006,.937);tl.scale.set(.84,.32,1);tl.castShadow=false;P.tails.push(V(0,(s.y0+s.y1)/2,.94));}
 plate(b,'HR 750',.85,.99,-.32);inds(b,.1,.93,.93);
 mesh(side([[.03,.86],[.42,.885],[.38,.75],[.22,.64],[.06,.64]],.2),std(0x1c1d21,{roughness:.7}),b);
 /* frame, swingarm, shock */
 const spar=(()=>{const sh=sideShape([[-.58,.95],[-.3,.905],[-.05,.855],[.08,.8],[.15,.68],[.18,.5],[.16,.4],[.05,.39],[.04,.56],[.0,.7],[-.1,.76],[-.3,.79],[-.58,.84]]),h=new T.Path();
  h.moveTo(.075,.47);h.lineTo(.13,.48);h.lineTo(.125,.64);h.lineTo(.07,.69);h.lineTo(.06,.55);sh.holes.push(h);
  const g=new T.ExtrudeGeometry(sh,{depth:.026,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:2,curveSegments:8});g.translate(0,0,-.013);g.rotateY(-Math.PI/2);return smooth(g);})();
 const SPR=std(0x484c54,{metalness:.9,roughness:.3}),pocket=side([[-.3,.893],[-.05,.843],[.07,.79],[.115,.74],[.03,.735],[-.08,.78],[-.3,.808]],.006,.002);
 for(const sx of[-1,1]){mesh(spar,SPR,b,sx*.2,0,0);mesh(pocket,std(0x1e2024,{metalness:.7,roughness:.45}),b,sx*.2135,0,0);}
 const sw=side([[.05,.5],[.12,.545],[.3,.51],[.55,.43],[.79,.36],[.8,.29],[.72,.265],[.5,.33],[.25,.39],[.08,.405]],.04);
 for(const sx of[-1,1]){mesh(sw,ALU2,b,sx*.137,0,0);disc(b,.028,.012,M.alu,sx*.164,.455,.1,16);disc(b,.024,.014,M.alu,sx*.164,R,rz,16);box(b,.012,.03,.05,M.alu,sx*.162,R,rz+.045);}
 rod(b,V(-.12,.47,.22),V(.12,.47,.22),.022,.022,GUN,10);
 {const s0=V(0,.405,.29),s1=V(0,.66,.16),ax=s1.clone().sub(s0),Lh=ax.length();ax.normalize();const pp=V(1,0,0),qq=V(0,0,0).crossVectors(ax,pp).normalize(),hp=[];
  for(let k=0;k<=120;k++){const f=k/120,an=f*TAU*8;hp.push(s0.clone().addScaledVector(ax,.04+f*(Lh-.08)).addScaledVector(pp,Math.cos(an)*.032).addScaledVector(qq,Math.sin(an)*.032));}
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hp),240,.0065,6,false),LIME,b);rod(b,s0,s1,.016,.02,ENG,10);}
 /* engine, exhaust */
 mesh(side([[-.42,.30],[-.38,.215],[.06,.215],[.14,.30],[.15,.50],[.07,.62],[-.16,.66],[-.42,.62]],.40),ENG,b);
 mesh(side([[-.46,.58],[-.40,.86],[-.18,.90],[-.12,.64]],.36),ENGF,b);
 mesh(side([[-.3,.6],[.06,.6],[.08,.76],[-.3,.82]],.3),ENGF,b);
 {const cc=new T.CylinderGeometry(.105,.11,.03,32);cc.rotateZ(Math.PI/2);mesh(cc,COV,b,.21,.40,-.02);{const r=new T.CylinderGeometry(.07,.07,.036,28);r.rotateZ(Math.PI/2);mesh(r,ENG,b,.21,.40,-.02);const k=new T.CylinderGeometry(.03,.03,.042,18);k.rotateZ(Math.PI/2);mesh(k,M.alu,b,.21,.40,-.02);}const sc=new T.CylinderGeometry(.068,.068,.03,20);sc.rotateZ(Math.PI/2);mesh(sc,TRIM,b,-.2,.415,.03);}
 for(const hx of[-.12,-.04,.04,.12])mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(hx,.64,-.40),V(hx,.5,-.425),V(hx*.85,.31,-.39),V(hx*.6,.2,-.26),V(hx*.3,.17,-.08),V(.02,.17,.02)]),40,.021,8,false),HDR,b);
 ball(b,V(.02,.17,.02),.045,MUF);
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(.02,.17,.02),V(.1,.19,.14),V(.19,.245,.28),V(.228,.30,.38)]),24,.03,10,false),MUF,b);
 const MU=Loft(z=>{const f=(z-.36)/.28;return{y0:.30+f*.13-.058,y1:.30+f*.13+.058,w:.047+.005*f,n:2.9,nb:2.9,tb:-.1,xo:.228};},.36,.64,18,24);mesh(MU.geo,MUF,b);
 patch(MU,(a,t)=>[.40+a*.18,Math.PI/2+(t*2-1)*.95],10,8,.003,CARB,b);
 patch(MU,(a,t)=>[.6+a*.04,t*TAU],4,24,.002,CARB,b);
 {const s=MU.f(.64),yc=(s.y0+s.y1)/2;for(const ox of[-.018,.018])mesh(new T.CircleGeometry(.014,16),VENT,b,.228+ox,yc,.6435);}
 /* chain, rear sets */
 rod(b,V(-.09,.46,.03),V(-.09,.41,.72),.0075,.0075,CHN,6);rod(b,V(-.09,.37,.03),V(-.09,.21,.72),.0075,.0075,CHN,6);
 for(const sx of[-1,1]){mesh(side([[.13,.57],[.21,.575],[.36,.47],[.35,.405],[.27,.405],[.12,.49]],.012,.003),M.alu,b,sx*.205,0,0);
  rod(b,V(sx*.2,.44,.30),V(sx*.285,.44,.30),.011,.011,RUB,8);rod(b,V(sx*.215,.43,.28),V(sx*.225,.398,.17),.006,.006,M.alu,6);rod(b,V(sx*.225,.398,.17),V(sx*.262,.398,.17),.008,.008,RUB,6);}
 /* mirrors with built-in indicators */
 for(const sx of[-1,1]){const z=-.735,p0=FA.pt(z,yT(FA,z,.965,sx)),p1=p0.clone().add(V(sx*.075,.04,.012));rod(b,p0,p1,.008,.006,TRIM,6);
  const h=mesh(new T.SphereGeometry(.05,18,10),TRIM,b,p1.x+sx*.04,p1.y+.012,p1.z);h.scale.set(1.55,.62,.6);
  const gl=mesh(new T.CircleGeometry(.045,20),M.chrome,b,p1.x+sx*.04,p1.y+.012,p1.z+.0305);gl.scale.set(1.45,.55,1);
  box(b,.07,.008,.004,M.amber,p1.x+sx*.05,p1.y+.01,p1.z-.031).castShadow=false;}
 for(const w of[W1,W2])mergeStatic(w);mergeStatic(b);
 Object.assign(P,{seat:V(0,.97,.24),grips:[V(-.29,.95,-.39),V(.29,.95,-.39)],pegs:[V(-.2,.44,.30),V(.2,.44,.30)],lean:.98,R,rz});}
function buildBike(id,paintHex){
 const g=new T.Group();const bike=new T.Group();g.add(bike);
 const mb=id==='mamba';/* Black Mamba: matte paint, neon-lime wheels and stripes */
 const pm=mb?new T.MeshPhysicalMaterial({roughness:.27,metalness:lum(paintHex)>.6?.15:.55,clearcoat:1,clearcoatRoughness:.04}):new T.MeshPhysicalMaterial({roughness:.3,metalness:.35,clearcoat:1,clearcoatRoughness:.07});pm.color=C(paintHex);
 const LIME=std(0xc8ff1e,{roughness:.32,metalness:.25});LIME.emissive=C(0x1e2a00);
 const am=mb?LIME:std(accentOf(paintHex),{roughness:.3,metalness:.2});const pin=std(paintHex,{roughness:.3,metalness:.4});
 const ac=std(0x16161b,{roughness:.32,metalness:.35});
 const P={wheels:[],lights:[],tails:[]};
 const head=(x,y,z,w,h)=>{lamp(bike,w,h,M.head,x,y,z);P.lights.push(V(x,y,z-.02));};
 const tail=(x,y,z,w,h)=>{lamp(bike,w,h,M.tail,x,y,z);P.tails.push(V(x,y,z+.02));};
 if(id==='scout'){
  const R=.30,fz=-.70,rz=.68;P.wheels.push(wheel(bike,fz,R,.09,'spoke'),wheel(bike,rz,R,.1,'spoke'));
  fork(bike,fz,R,[-.48,1.0],M.chrome,.085);swingarm(bike,[.10,.42],rz,R,M.black);
  mesh(arcBand(R+.02,R+.06,.35,2.6,.12),pm,bike,0,R,fz);mesh(arcBand(R+.02,R+.06,.2,2.3,.14),pm,bike,0,R,rz);
  mesh(side([[-.44,.80],[-.38,.98,-.47,.95],[-.06,1.0,-.2,1.03],[-.02,.86],[-.38,.80]],.34),pm,bike);
  mesh(side([[-.06,.90],[.60,.92],[.64,.99,.66,.95],[-.02,.99]],.32),M.seat,bike);
  mesh(side([[.0,.70],[.40,.70],[.46,.89],[.02,.89]],.30),pm,bike);
  box(bike,.26,.30,.36,M.engine,0,.48,-.05);
  const cyl=new T.Group();cyl.position.set(0,.64,-.22);cyl.rotation.x=-.35;bike.add(cyl);mesh(new T.CylinderGeometry(.08,.09,.26,14),M.engine,cyl);for(let k=0;k<4;k++)mesh(new T.CylinderGeometry(.12,.12,.012,16),M.alu,cyl,0,-.08+k*.055,0);
  rod(bike,V(-.15,.98,.55),V(-.13,.99,.86),.012,.012,M.chrome);rod(bike,V(.15,.98,.55),V(.13,.99,.86),.012,.012,M.chrome);rod(bike,V(-.13,.99,.86),V(.13,.99,.86),.012,.012,M.chrome);
  pipe(bike,[[.06,.62,-.30],[.12,.40,-.38],[.15,.26,-.12],[.18,.30,.30]],.03,M.chrome);rod(bike,V(.18,.30,.30),V(.2,.38,.74),.055,.05,M.chrome);
  const hl=new T.CylinderGeometry(.095,.08,.12,20);hl.rotateX(Math.PI/2);mesh(hl,M.chrome,bike,0,1.02,-.62);head(0,1.02,-.685,.13,.13);
  bars(bike,[[-.34,1.14,-.36],[-.2,1.12,-.44],[.2,1.12,-.44],[.34,1.14,-.36]],[.31,1.14,-.37]);
  tail(0,.98,.86,.14,.06);plate(bike,'HR 150',.86,.9,-.15);
  chain(bike,.08,.42,rz,R);mirrors(bike,[.28,1.13,-.40],[.33,1.36,-.42]);inds(bike,.17,1.0,-.62);inds(bike,.14,.95,.88);
  Object.assign(P,{seat:V(0,.99,.2),grips:[V(-.33,1.13,-.36),V(.33,1.13,-.36)],pegs:[V(-.2,.40,.12),V(.2,.40,.12)],lean:.28,R,rz});
 }
 else if(id==='volt'){
  const R=.31,fz=-.72,rz=.70;P.wheels.push(wheel(bike,fz,R,.11,'y5',null,null,pin),wheel(bike,rz,R,.15,'y5',null,null,pin));
  fork(bike,fz,R,[-.50,.98],M.gold);swingarm(bike,[.10,.42],rz,R);
  mesh(side([[-.48,.74],[-.44,1.0,-.53,.96],[-.04,1.07,-.24,1.11],[.08,.95],[.36,.97],[.70,1.07,.55,1.0],[.72,1.02],[.40,.86,.55,.88],[.12,.82]],.42),pm,bike);
  mesh(side([[-.52,.62],[-.36,.62],[-.30,.86],[-.48,.93]],.5),pm,bike);
  mesh(side([[.06,.95],[.40,.97],[.40,1.02],[.08,1.0]],.30),M.seat,bike);
  box(bike,.40,.30,.06,M.black,0,.64,-.40).rotation.x=.2;box(bike,.30,.36,.46,M.engine,0,.47,-.06);
  mesh(arcBand(R+.02,R+.05,.5,2.4,.12),ac,bike,0,R,fz);
  const hl=new T.CylinderGeometry(.1,.09,.09,24);hl.rotateX(Math.PI/2);mesh(hl,M.black,bike,0,.98,-.70);head(0,.98,-.75,.15,.15);
  bars(bike,[[-.36,1.10,-.43],[-.1,1.08,-.48],[.1,1.08,-.48],[.36,1.10,-.43]],[.33,1.10,-.43]);
  pipe(bike,[[.06,.30,-.28],[.12,.22,0],[.18,.30,.22]],.035,M.alu);rod(bike,V(.18,.30,.22),V(.22,.40,.44),.07,.06,M.carbon);
  tail(0,1.0,.73,.12,.05);
  chain(bike,.08,.42,rz,R);mirrors(bike,[.30,1.10,-.44],[.36,1.31,-.46]);inds(bike,.17,.96,-.68);inds(bike,.12,.96,.74);plate(bike,'HR 250',.84,.80,-.35);topStripe(bike,-.44,.995,-.04,1.065,1.105,.07,am,[-.06,.06]);
  Object.assign(P,{seat:V(0,.98,.2),grips:[V(-.33,1.09,-.42),V(.33,1.09,-.42)],pegs:[V(-.2,.44,.26),V(.2,.44,.26)],lean:.55,R,rz});
 }
 else if(mb)buildMamba(bike,P,pm);
 else if(id==='blaze'||id==='viper'){
  const v=id==='viper'||mb;const R=.31,fz=v?-.74:-.72,rz=v?.72:.70;const rim=mb?LIME:v?M.gold:M.darkRim,rac=mb?LIME:v?M.gold:null;
  P.wheels.push(wheel(bike,fz,R,.12,v?'y5':'y6',rim,rac,v?null:pin),wheel(bike,rz,R,.17,v?'y5':'y6',rim,rac,v?null:pin));
  fork(bike,fz,R,[-.52,.95],v?M.gold:M.alu);swingarm(bike,[.10,.42],rz,R);
  box(bike,.30,.34,.46,M.engine,0,.46,-.08);
  for(const sx of[-.17,.17])rod(bike,V(sx,.92,-.48),V(sx,.52,.10),.035,.035,M.alu);
  const tl=v?1.14:1.1;
  mesh(side([[-.47,.76],[-.38,.99,-.50,.96],[-.02,1.04,-.22,1.08],[.06,.93],[.40,.95],[.86,tl,.64,1.0],[.89,tl-.05],[.50,.84,.70,.86],[.12,.80]],.38),pm,bike);
  mesh(side([[.04,.92],[.42,.94],[.42,.985],[.06,.975]],.30),M.seat,bike);
  mesh(side([[-.10,.38],[-.36,.38],[-.40,.64],[-.72,.70,-.56,.66],[-.95,.80,-.90,.70],[-.93,.93,-.99,.88],[-.62,1.07,-.80,1.05],[-.46,1.0],[-.30,.86],[-.14,.66]],.54),pm,bike);
  mesh(side([[-.12,.36],[-.38,.36],[-.38,.46],[-.12,.48]],.5),v?M.carbon:ac,bike);
  mesh(side([[-.66,1.04],[-.50,1.22,-.62,1.19],[-.44,1.20],[-.54,1.05]],.32,.01),mb?M.tint:M.glass,bike);
  if(mb){pipe(bike,[[.08,.26,-.20],[.16,.27,.05],[.24,.30,.22]],.045,M.black);rod(bike,V(.24,.30,.20),V(.27,.36,.52),.07,.06,M.black);
   for(const sx of[-1,1]){const d=new T.Mesh(new T.PlaneGeometry(.34,.1),mambaDecal());d.position.set(sx*.279,.64,-.56);d.rotation.y=sx*Math.PI/2;d.rotation.z=sx*.08;d.renderOrder=2;bike.add(d);}}
  else if(v){mesh(side([[-.52,.58],[-.30,.58],[-.26,.82],[-.48,.84]],.556,.004),M.white,bike);for(const sx of[-1,1]){const w=box(bike,.12,.015,.18,M.carbon,sx*.3,.84,-.74);w.rotation.z=sx*.2;}
   rod(bike,V(-.05,.88,.62),V(-.05,.92,.84),.045,.04,M.alu);rod(bike,V(.05,.88,.62),V(.05,.92,.84),.045,.04,M.alu);}
  else{pipe(bike,[[.08,.26,-.20],[.14,.26,.05],[.20,.42,.30],[.22,.56,.46]],.04,M.alu);rod(bike,V(.22,.55,.45),V(.25,.72,.78),.075,.065,M.carbon);}
  for(const sx of[-1,1]){head(sx*.09,.885,-.96,.11,.045);rod(bike,V(sx*.09,.93,-.52),V(sx*.27,.95,-.40),.016,.016,M.alu);rod(bike,V(sx*.24,.95,-.42),V(sx*.32,.95,-.38),.022,.022,M.black,8);mirror(bike,V(sx*.22,1.02,-.66),V(sx*.27,1.08,-.62));}
  tail(0,tl-.06,.885,.15,.04);
  chain(bike,.08,.42,rz,R);inds(bike,.26,.86,-.80);inds(bike,.13,tl-.1,.86);plate(bike,mb?'HR 750':v?'HR 1000':'HR 300',.86,.90,-.4);
  {const sm=mesh(side([[-.90,.84],[-.30,.74],[-.20,.68],[-.20,.725],[-.30,.795],[-.90,.89]],.548,.003),am,bike);sm.castShadow=false;const st=mesh(side([[.44,.90],[.84,tl-.07],[.84,tl-.04],[.44,.935]],.386,.003),am,bike);st.castShadow=false;}
  Object.assign(P,{seat:V(0,.97,.24),grips:[V(-.29,.95,-.39),V(.29,.95,-.39)],pegs:[V(-.2,.44,.30),V(.2,.44,.30)],lean:mb?.98:v?1.0:.95,R,rz});
 }
 else if(id==='fox'){
  const R=.36,Rr=.34,fz=-.82,rz=.76;P.wheels.push(wheel(bike,fz,R,.12,'spoke'),wheel(bike,rz,Rr,.15,'spoke'));
  fork(bike,fz,R,[-.58,1.12],M.gold,.11);swingarm(bike,[.10,.50],rz,Rr);
  mesh(side([[-.55,.86],[-.48,1.10,-.58,1.06],[-.10,1.10,-.30,1.15],[.0,1.0],[.48,1.02],[.80,1.10,.66,1.06],[.82,1.04],[.40,.90,.6,.92],[.06,.88]],.44),pm,bike);
  mesh(side([[-.02,.99],[.50,1.01],[.50,1.07],[.0,1.06]],.34),M.seat,bike);
  mesh(side([[-.70,.86],[-1.04,.76],[-1.0,.83],[-.70,1.0]],.22),pm,bike);
  mesh(side([[-.58,.92],[-.80,.94],[-.86,1.16,-.88,1.04],[-.66,1.26],[-.56,1.1]],.40),pm,bike);
  mesh(side([[-.68,1.24],[-.58,1.52,-.68,1.44],[-.50,1.50],[-.60,1.22]],.34,.01),M.glass,bike);
  box(bike,.32,.36,.46,M.engine,0,.56,-.08);box(bike,.30,.05,.52,M.alu,0,.33,-.1);
  for(const sx of[-1,1]){const pn=mesh(side([[.30,.58],[.86,.58],[.86,.96],[.30,.96]],.16),M.alu,bike);pn.position.x=sx*.33;box(bike,.17,.03,.58,M.black,sx*.33,.97,.58);}
  head(0,1.10,-.875,.12,.05);head(0,1.03,-.88,.12,.045);
  bars(bike,[[-.40,1.23,-.46],[-.15,1.21,-.52],[.15,1.21,-.52],[.40,1.23,-.46]],[.37,1.23,-.46]);
  for(const sx of[-1,1]){const hg=box(bike,.03,.08,.16,M.orange,sx*.43,1.25,-.52);hg.rotation.y=sx*.3;}
  pipe(bike,[[.08,.32,-.25],[.16,.40,.10],[.22,.62,.40]],.04,M.alu);rod(bike,V(.22,.62,.40),V(.25,.80,.70),.08,.07,M.alu);
  tail(0,1.06,.84,.12,.05);
  chain(bike,.08,.50,rz,.34);mirrors(bike,[.30,1.22,-.50],[.38,1.43,-.52]);inds(bike,.19,1.06,-.80);inds(bike,.13,1.02,.84);plate(bike,'HR 4X4',.90,.86,-.3);
  {const sm=mesh(side([[-.50,.95],[.0,.985],[.0,1.005],[-.50,.97]],.452,.003),am,bike);sm.castShadow=false;}
  Object.assign(P,{seat:V(0,1.06,.22),grips:[V(-.37,1.22,-.46),V(.37,1.22,-.46)],pegs:[V(-.2,.50,.22),V(.2,.50,.22)],lean:.28,R,rz});
 }
 else if(id==='ghost'){
  const R=.31,fz=-.80,rz=.78;P.wheels.push(wheel(bike,fz,R,.13,'y6'),wheel(bike,rz,R,.17,'y6'));
  fork(bike,fz,R,[-.56,1.0],M.alu,.11);swingarm(bike,[.12,.42],rz,R);
  box(bike,.36,.38,.5,M.engine,0,.48,-.06);
  mesh(side([[-.52,.78],[-.46,1.04,-.56,1.0],[-.06,1.06,-.26,1.10],[.04,.96],[.70,1.0],[.96,1.08,.86,1.02],[.98,.98],[.60,.84,.8,.86],[.10,.82]],.46),pm,bike);
  mesh(side([[.0,.94],[.42,.95],[.50,1.03],[.78,1.04],[.80,1.10],[.46,1.10],[.40,1.01],[.04,1.0]],.40),M.seat,bike);
  mesh(side([[-.14,.40],[-.40,.40],[-.44,.66],[-.78,.74,-.60,.70],[-1.02,.86,-.96,.74],[-1.0,1.0,-1.06,.94],[-.70,1.18,-.88,1.16],[-.50,1.08],[-.34,.92],[-.16,.70]],.66),pm,bike);
  mesh(side([[-.72,1.16],[-.60,1.50,-.74,1.42],[-.52,1.47],[-.58,1.14]],.50,.01),M.glass,bike);
  for(const sx of[-1,1]){const c=mesh(side([[.40,.48],[.96,.50],[1.0,.92,1.02,.62],[.44,.92]],.20),pm,bike);c.position.x=sx*.38;}
  mesh(side([[.70,1.10],[1.06,1.10],[1.06,1.36,1.10,1.22],[.74,1.36]],.44),pm,bike);
  for(const sx of[-1,1]){head(sx*.14,.92,-1.03,.14,.05);pipe(bike,[[sx*.10,.40,-.20],[sx*.18,.32,.10],[sx*.20,.36,.30]],.035,M.chrome);rod(bike,V(sx*.2,.36,.30),V(sx*.24,.44,.80),.065,.06,M.chrome);tail(sx*.38,.86,1.01,.03,.12);}
  bars(bike,[[-.32,1.10,-.42],[-.1,1.08,-.48],[.1,1.08,-.48],[.32,1.10,-.42]],[.30,1.10,-.43]);
  tail(0,1.08,1.0,.22,.04);
  inds(bike,.31,.88,-.95);plate(bike,'HR 900',.74,1.05,-.1);{const tm=mesh(side([[-1.0,.90],[-.45,.95],[-.45,.962],[-1.0,.912]],.668,.003),M.chrome,bike);tm.castShadow=false;}
  Object.assign(P,{seat:V(0,1.0,.2),grips:[V(-.3,1.09,-.42),V(.3,1.09,-.42)],pegs:[V(-.2,.44,.24),V(.2,.44,.24)],lean:.32,R,rz});
 }
 else if(id==='thunder'){
  const R=.33,fz=-.96,rz=.80;P.wheels.push(wheel(bike,fz,R,.10,'spoke'),wheel(bike,rz,R,.19,'y6',M.chrome));
  fork(bike,fz,R,[-.60,1.02],M.chrome,.09);swingarm(bike,[.14,.40],rz,R,M.chrome);
  mesh(side([[-.58,.80],[-.52,.98,-.62,.94],[-.06,.96,-.28,1.04],[.02,.84,.02,.92],[-.20,.78]],.38),pm,bike);
  mesh(side([[.0,.70],[.40,.72],[.56,.86,.52,.74],[.50,.90],[.36,.80],[.04,.80]],.38),M.seat,bike);
  mesh(arcBand(R+.03,R+.08,-.25,2.2,.28),pm,bike,0,R,rz);mesh(arcBand(R+.02,R+.05,.5,2.5,.16),pm,bike,0,R,fz);
  box(bike,.28,.24,.42,M.black,0,.40,-.08);mesh((()=>{const d=new T.CylinderGeometry(.14,.14,.04,28);d.rotateZ(Math.PI/2);return d;})(),M.chrome,bike,-.16,.40,.05);
  for(const [z,a] of [[-.24,-.55],[.06,.55]]){const c=new T.Group();c.position.set(0,.62,z);c.rotation.x=a;bike.add(c);mesh(new T.CylinderGeometry(.085,.085,.30,16),M.black,c);for(let k=0;k<5;k++)mesh(new T.CylinderGeometry(.115,.115,.014,18),M.chrome,c,0,-.1+k*.045,0);box(c,.2,.07,.2,M.chrome,0,.18,0);}
  const hl=new T.CylinderGeometry(.13,.11,.14,24);hl.rotateX(Math.PI/2);mesh(hl,M.chrome,bike,0,1.0,-.74);head(0,1.0,-.815,.2,.2);
  for(const sx of[-1,1]){pipe(bike,[[sx*.10,1.04,-.62],[sx*.18,1.30,-.58],[sx*.36,1.32,-.44]],.018,M.chrome);rod(bike,V(sx*.30,1.32,-.46),V(sx*.42,1.32,-.42),.022,.022,M.black,8);}
  pipe(bike,[[.10,.70,-.32],[.20,.42,-.36],[.22,.34,-.10],[.24,.34,.95]],.045,M.chrome);pipe(bike,[[.10,.72,.12],[.20,.52,.10],[.24,.48,.30],[.26,.48,.95]],.045,M.chrome);
  tail(0,.66,1.085,.12,.05);
  chain(bike,.10,.40,rz,R);mirrors(bike,[.2,1.30,-.58],[.27,1.52,-.58]);inds(bike,.21,.92,-.70);inds(bike,.17,.66,1.06);plate(bike,'HR V2',.50,1.12,.2);
  {for(const y of[.885,.905]){const tm=mesh(side([[-.52,y],[-.08,y+.02],[-.08,y+.026],[-.52,y+.006]],.386,.002),M.gold,bike);tm.castShadow=false;}}
  Object.assign(P,{seat:V(0,.80,.24),grips:[V(-.36,1.32,-.44),V(.36,1.32,-.44)],pegs:[V(-.26,.40,-.42),V(.26,.40,-.42)],lean:-.06,R,rz});
 }
 else{ // neon
  const R=.32,fz=-.76,rz=.72;const neon=glow(paintHex);P.neon=neon;
  P.wheels.push(wheel(bike,fz,R,.13,'neon',null,neon),wheel(bike,rz,R,.17,'neon',null,neon));
  fork(bike,fz,R,[-.52,.98],M.carbon);swingarm(bike,[.10,.44],rz,R,M.carbon);
  const body=std(0x121218,{roughness:.18,metalness:.65});
  mesh(side([[-.40,.42],[-.62,.66],[-.98,.86,-.86,.70],[-.92,.98],[-.50,1.06,-.70,1.08],[-.04,1.02],[.20,.94],[.90,1.12,.60,1.0],[.92,1.06],[.50,.86,.72,.88],[.10,.50],[-.10,.40]],.44),body,bike);
  mesh(side([[.04,.95],[.46,.98],[.46,1.03],[.06,1.01]],.30),M.seat,bike);
  const s1=mesh(side([[-.90,.84],[-.20,.90],[.70,1.04],[.70,1.065],[-.20,.925],[-.90,.865]],.452,.004),neon,bike);s1.castShadow=false;
  const s2=mesh(side([[-.50,.56],[.20,.60],[.20,.62],[-.50,.58]],.452,.004),neon,bike);s2.castShadow=false;
  head(0,.92,-.975,.32,.025);lamp(bike,.30,.02,neon,0,.87,-.965);
  for(const sx of[-1,1]){rod(bike,V(sx*.09,.95,-.50),V(sx*.27,.96,-.40),.016,.016,M.carbon);rod(bike,V(sx*.24,.96,-.42),V(sx*.32,.96,-.38),.022,.022,M.black,8);}
  mesh(side([[-.62,1.05],[-.50,1.18,-.6,1.16],[-.44,1.16],[-.52,1.05]],.28,.01),M.tint,bike);
  tail(0,1.07,.915,.24,.025);
  chain(bike,.08,.44,rz,R);plate(bike,'HR EV',.86,.92,-.35);
  Object.assign(P,{seat:V(0,.99,.24),grips:[V(-.29,.96,-.39),V(.29,.96,-.39)],pegs:[V(-.2,.46,.30),V(.2,.46,.30)],lean:.92,R,rz});
 }
 bike.traverse(o=>{if(o.isMesh&&o.material===M.glass)o.castShadow=false;});
 P.group=g;P.paint=pm;return P;}

/* ---------- riders ---------- */

/* ---------- custom rider: painted face, name on the back, chest print ---------- */
const TXC={};
function hexCss(h){return '#'+h.toString(16).padStart(6,'0');}
function faceTex(skin,hair){const key='face'+skin+'_'+hair;if(TXC[key])return TXC[key];
 const t=ctex(1024,512,(x,w,h)=>{const S=hexCss(skin),HR=hexCss(hair),cx=768,cy=256,k=163;
  const P=(lon,lat)=>[cx+lon*k,cy+lat*k];
  x.fillStyle=S;x.fillRect(0,0,w,h);
  /* soft shading toward the sides and under the jaw */
  const sh=x.createLinearGradient(0,0,w,0);sh.addColorStop(0,'rgba(60,30,18,.32)');sh.addColorStop(.5,'rgba(60,30,18,.32)');sh.addColorStop(.62,'rgba(60,30,18,0)');sh.addColorStop(.88,'rgba(60,30,18,0)');sh.addColorStop(1,'rgba(60,30,18,.32)');x.fillStyle=sh;x.fillRect(0,0,w,h);
  const ch=x.createRadialGradient(cx,cy+40,10,cx,cy+40,170);ch.addColorStop(0,'rgba(190,110,80,.18)');ch.addColorStop(1,'rgba(190,110,80,0)');x.fillStyle=ch;x.fillRect(cx-200,cy-120,400,330);
  /* hair: hairline high on the forehead, short at the sides, down to the neck at the back */
  x.fillStyle=HR;x.beginPath();x.moveTo(0,0);
  for(let px=0;px<=w;px+=4){let d=Math.abs((px-cx)/k);if(d>Math.PI)d=2*Math.PI-d;let lat;
   if(d<.45)lat=-.66+d*d*.25;else if(d<1.15)lat=-.61+(d-.45)/.7*.42;else if(d<1.85)lat=-.19+(d-1.15)/.7*.17;else lat=-.02+(d-1.85)/(Math.PI-1.85)*.8;
   x.lineTo(px,cy+lat*k);}
  x.lineTo(w,0);x.closePath();x.fill();
  /* faded sides */
  for(const sgn of[-1,1]){const fx=cx+sgn*1.62*k,fy=cy-.02*k,fg=x.createRadialGradient(fx,fy,4,fx,fy,.62*k);fg.addColorStop(0,'rgba(22,16,13,.78)');fg.addColorStop(.65,'rgba(22,16,13,.6)');fg.addColorStop(1,'rgba(22,16,13,0)');x.fillStyle=fg;x.beginPath();x.ellipse(fx,fy,.62*k,.36*k,0,0,Math.PI*2);x.fill();}
  /* eyebrows */
  x.strokeStyle=HR;x.lineCap='round';x.lineWidth=11;
  for(const sgn of[-1,1]){x.beginPath();const a=P(sgn*.13,-.31),b=P(sgn*.3,-.35),c=P(sgn*.47,-.3);x.moveTo(a[0],a[1]);x.quadraticCurveTo(b[0],b[1],c[0],c[1]);x.stroke();}
  /* eyes */
  for(const sgn of[-1,1]){const [ex,ey]=P(sgn*.31,-.18);
   x.fillStyle='#f3ece4';x.beginPath();x.ellipse(ex,ey,21,10,0,0,Math.PI*2);x.fill();
   x.fillStyle='#3a2316';x.beginPath();x.arc(ex+sgn*-1,ey+.5,8.5,0,Math.PI*2);x.fill();
   x.fillStyle='#0d0806';x.beginPath();x.arc(ex+sgn*-1,ey+.5,3.6,0,Math.PI*2);x.fill();
   x.fillStyle='rgba(255,255,255,.85)';x.beginPath();x.arc(ex+sgn*-1+2.5,ey-2,1.8,0,Math.PI*2);x.fill();
   x.strokeStyle='#1a100c';x.lineWidth=4.5;x.beginPath();x.ellipse(ex,ey+1,22,11,0,Math.PI*1.08,Math.PI*1.92);x.stroke();
   x.strokeStyle='rgba(60,32,22,.5)';x.lineWidth=2;x.beginPath();x.ellipse(ex,ey+3,18,9,0,Math.PI*.15,Math.PI*.85);x.stroke();}
  /* nose */
  const [nx,ny]=P(0,.17);x.strokeStyle='rgba(70,36,24,.45)';x.lineWidth=3;
  x.beginPath();x.moveTo(nx-9,ny-30);x.quadraticCurveTo(nx-13,ny-5,nx-15,ny+6);x.stroke();
  x.fillStyle='rgba(50,24,16,.75)';for(const sgn of[-1,1]){x.beginPath();x.ellipse(nx+sgn*8,ny+9,4.5,2.6,sgn*.3,0,Math.PI*2);x.fill();}
  /* beard: short stubble along the jaw, fuller on the chin */
  const beard=(alpha)=>{x.fillStyle='rgba(22,15,12,'+alpha+')';x.beginPath();
   let q=P(-1.2,-.12);x.moveTo(q[0],q[1]);
   for(let a=-1.2;a<=1.2001;a+=.05){const lat=-.12+(1-Math.pow(Math.abs(a)/1.2,2.2))*.98;q=P(a,lat);x.lineTo(q[0],q[1]);}
   for(let a=1.2;a>=-1.2001;a-=.05){const ab=Math.abs(a);let lat;if(ab>1)lat=-.1+(1.2-ab)/.2*.36;else if(ab>.48)lat=.26+(1-ab)/.52*.26;else lat=.52;q=P(a,lat);x.lineTo(q[0],q[1]);}
   x.closePath();x.fill();};
  beard(.7);
  for(let i=0;i<2600;i++){const a=(Math.random()*2-1)*1.15,lat=Math.random()*1.05-.1;const [px,py]=P(a,lat);if(x.getImageData(px|0,py|0,1,1).data[0]<70){x.fillStyle='rgba(10,7,6,.5)';x.fillRect(px,py,1.6,1.6);}}
  /* moustache: thin */
  x.fillStyle='rgba(22,15,12,.85)';x.beginPath();let q=P(-.2,.37);x.moveTo(q[0],q[1]);q=P(0,.31);x.quadraticCurveTo(q[0],q[1]-4,P(.2,.37)[0],P(.2,.37)[1]);q=P(0,.35);x.quadraticCurveTo(q[0],q[1],P(-.2,.37)[0],P(-.2,.37)[1]);x.fill();
  /* lips with a small smile */
  const [mx,my]=P(0,.44);x.fillStyle='#6b3a2e';x.beginPath();x.moveTo(mx-24,my);x.quadraticCurveTo(mx,my-7,mx+24,my-2);x.quadraticCurveTo(mx,my+3,mx-24,my);x.fill();
  x.fillStyle='#7f4a3a';x.beginPath();x.moveTo(mx-20,my+1);x.quadraticCurveTo(mx,my+13,mx+21,my-1);x.quadraticCurveTo(mx,my+4,mx-20,my+1);x.fill();
  x.strokeStyle='rgba(40,18,12,.7)';x.lineWidth=2.4;x.beginPath();x.moveTo(mx-24,my);x.quadraticCurveTo(mx,my+2,mx+25,my-3);x.stroke();
 });
 t.anisotropy=4;TXC[key]=t;return t;}
function textTex(key,w,h,draw){if(TXC[key])return TXC[key];const t=ctex(w,h,draw);TXC[key]=t;
 if(document.fonts&&document.fonts.load)document.fonts.load('400 120px "Russo One"').then(()=>{const c=t.image,x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);draw(x,c.width,c.height);t.needsUpdate=true;}).catch(()=>{});
 return t;}
function backTex(name,dark){return textTex('back'+name+dark,512,256,(x,w,h)=>{x.clearRect(0,0,w,h);x.textAlign='center';x.textBaseline='middle';
 let fs=118;x.font='400 '+fs+'px "Russo One","Arial Black",sans-serif';while(x.measureText(name).width>w*.86&&fs>40){fs-=4;x.font='400 '+fs+'px "Russo One","Arial Black",sans-serif';}
 x.lineJoin='round';x.lineWidth=10;x.strokeStyle=dark?'rgba(255,255,255,.35)':'rgba(0,0,0,.45)';x.strokeText(name,w/2,h*.36);x.fillStyle=dark?'#1d1d22':'#f4efe4';x.fillText(name,w/2,h*.36);
 x.font='400 92px "Russo One","Arial Black",sans-serif';x.strokeText('07',w/2,h*.8);x.fillStyle='#ff6b35';x.fillText('07',w/2,h*.8);});}
function chestTex(dark){return textTex('chest'+dark,512,256,(x,w,h)=>{x.clearRect(0,0,w,h);const c=dark?'#26262b':'#ece6d8';x.strokeStyle=c;x.fillStyle=c;x.textAlign='center';x.textBaseline='middle';
 x.lineWidth=9;x.beginPath();x.arc(w/2,h*.4,74,0,Math.PI*2);x.stroke();x.lineWidth=4;x.beginPath();x.arc(w/2,h*.4,60,0,Math.PI*2);x.stroke();
 x.font='400 64px "Russo One","Arial Black",sans-serif';x.fillText('HR',w/2,h*.41);
 x.font='400 30px "Russo One","Arial Black",sans-serif';x.fillText('HIGHWAY RIDER',w/2,h*.86);});}
function lum(h){const r=(h>>16)&255,g=(h>>8)&255,b=h&255;return(.299*r+.587*g+.114*b)/255;}
function decal(g,a,b,r1,r2,f0,f1,th0,thL,tex){const d=V(0,0,0).subVectors(b,a),L=d.length();const ra=r1+(r2-r1)*f0+.006,rb=r1+(r2-r1)*f1+.006;
 const geo=new T.CylinderGeometry(rb,ra,L*(f1-f0),20,1,true,th0,thL);
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 m.position.copy(a).addScaledVector(d,(f0+f1)/2);m.quaternion.setFromUnitVectors(UP,d.clone().normalize());m.renderOrder=2;g.add(m);return m;}

/* ---------- rider from a 3D model file (.glb with a Mixamo-style skeleton) ----------
   The skeleton is posed on the bike (seat, bars, pegs) with simple two-bone reach,
   then the skin is baked into plain meshes: no skinning at run time, works on every phone. */
const GLB={};
function setModel(id,gltf){const sc=gltf.scene,bones={},skins=[],mats=new Map();
 sc.traverse(o=>{if(o.isBone){bones[o.name]=o;o.userData.p0=o.position.clone();o.userData.q0=o.quaternion.clone();}if(o.isSkinnedMesh)skins.push(o);});
 for(const sk of skins){const m=sk.material;if(!mats.has(m)){const c=m.clone();c.skinning=false;c.envMapIntensity=.75;if(c.map)c.map.anisotropy=4;if(c.transparent)c.depthWrite=false;mats.set(m,c);}}
 GLB[id]={sc,bones,skins,mats};}
const _q1=new T.Quaternion(),_q2=new T.Quaternion(),_q3=new T.Quaternion(),X_AX=new T.Vector3(1,0,0);
const wpos=b=>b.getWorldPosition(new T.Vector3());
function rotW(b,axis,ang){_q1.setFromAxisAngle(axis,ang);b.getWorldQuaternion(_q2);b.parent.getWorldQuaternion(_q3);b.quaternion.copy(_q3.invert().multiply(_q1.multiply(_q2)));b.updateMatrixWorld(true);}
function aimAt(b,childPos,target){const p=wpos(b),v0=childPos.clone().sub(p).normalize(),v1=target.clone().sub(p).normalize();if(v0.lengthSq()<1e-8||v1.lengthSq()<1e-8)return;
 _q1.setFromUnitVectors(v0,v1);b.getWorldQuaternion(_q2);b.parent.getWorldQuaternion(_q3);b.quaternion.copy(_q3.invert().multiply(_q1.multiply(_q2)));b.updateMatrixWorld(true);}
function reach2(a,b,c,target,pole){const A=wpos(a),Bp=wpos(b),C=wpos(c);const l1=A.distanceTo(Bp),l2=Bp.distanceTo(C);
 const dv=target.clone().sub(A);const d=Math.max(1e-3,Math.min(dv.length(),(l1+l2)*.995));const dir=dv.normalize();
 let pv=pole.clone().sub(A);pv.addScaledVector(dir,-pv.dot(dir));if(pv.lengthSq()<1e-8)pv.set(0,-1,0);pv.normalize();
 const ca=Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))),sa=Math.sqrt(1-ca*ca);
 const M=A.clone().addScaledVector(dir,l1*ca).addScaledVector(pv,l1*sa);aimAt(a,Bp,M);aimAt(b,wpos(c),A.clone().addScaledVector(dir,d));}
function bakeSkin(sk,mat){sk.skeleton.update();const g=sk.geometry,pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
 const n=sk.skeleton.bones.length,bm=sk.skeleton.boneMatrices,K=[];const tm=new T.Matrix4();
 for(let i=0;i<n;i++){K.push(new T.Matrix4().fromArray(bm,i*16).multiply(sk.bindMatrix));}
 const P=new Float32Array(pos.count*3),N=new Float32Array(pos.count*3),e=new Float32Array(16);
 for(let v=0;v<pos.count;v++){e.fill(0);const ws=[sw.getX(v),sw.getY(v),sw.getZ(v),sw.getW(v)],is=[si.getX(v),si.getY(v),si.getZ(v),si.getW(v)];
  for(let k=0;k<4;k++){const w=ws[k];if(!w)continue;const ke=K[is[k]].elements;for(let q=0;q<16;q++)e[q]+=w*ke[q];}
  const x=pos.getX(v),y=pos.getY(v),z=pos.getZ(v);P[v*3]=e[0]*x+e[4]*y+e[8]*z+e[12];P[v*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[v*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
  if(nor){const a=nor.getX(v),b=nor.getY(v),c=nor.getZ(v);let nx=e[0]*a+e[4]*b+e[8]*c,ny=e[1]*a+e[5]*b+e[9]*c,nz=e[2]*a+e[6]*b+e[10]*c;const l=Math.hypot(nx,ny,nz)||1;N[v*3]=nx/l;N[v*3+1]=ny/l;N[v*3+2]=nz/l;}}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(P,3));if(nor)out.setAttribute('normal',new T.BufferAttribute(N,3));
 if(g.attributes.uv)out.setAttribute('uv',g.attributes.uv);if(g.index)out.setIndex(g.index);out.computeBoundingSphere();
 const m=new T.Mesh(out,mat);m.castShadow=true;m.renderOrder=mat.transparent?3:0;return m;}
function glbRider(rd,pose){const M=GLB[rd.id],sc=M.sc,B=M.bones,g=new T.Group();
 for(const k in B){const b=B[k];b.position.copy(b.userData.p0);b.quaternion.copy(b.userData.q0);}
 sc.position.set(0,0,0);sc.rotation.set(0,Math.PI,0);sc.scale.setScalar(rd.glbScale||1);sc.updateMatrixWorld(true);
 /* hips onto the seat */
 sc.position.add(pose.seat.clone().add(V(0,.1,.03)).sub(wpos(B.Hips)));sc.updateMatrixWorld(true);
 /* lean the back forward until the hands can reach the bars */
 const sp=[B.Spine,B.Spine1,B.Spine2],rest=sp.map(b=>b.quaternion.clone());
 const wrist=i=>pose.grips[i].clone().add(V(i?-.03:.03,.035,.07));
 const arm=wpos(B.LeftArm).distanceTo(wpos(B.LeftForeArm))+wpos(B.LeftForeArm).distanceTo(wpos(B.LeftHand));
 const setLean=a=>{sp.forEach((b,i)=>b.quaternion.copy(rest[i]));sc.updateMatrixWorld(true);sp.forEach(b=>rotW(b,X_AX,-a/3));};
 let a=Math.max(0,Math.min(1.2,pose.lean));setLean(a);
 while(a<1.35&&Math.max(wpos(B.LeftArm).distanceTo(wrist(0)),wpos(B.RightArm).distanceTo(wrist(1)))>arm*.93){a+=.05;setLean(a);}
 rotW(B.Neck,X_AX,a*.45);rotW(B.Head,X_AX,a*.3);
 /* arms to the grips (elbows out and down), hands wrap the bars */
 const sides=[['Left',-1,0],['Right',1,1]];
 for(const [s,sx,i] of sides){const S=wpos(B[s+'Arm']);reach2(B[s+'Arm'],B[s+'ForeArm'],B[s+'Hand'],wrist(i),S.clone().add(V(sx*.4,-.3,.18)));
  const h=wpos(B[s+'Hand']);aimAt(B[s+'Hand'],wpos(B[s+'HandMiddle1']),h.clone().add(V(-sx*.12,-.42,-1).normalize()));
  for(const f of['Index','Middle','Ring','Pinky'])for(let k=1;k<=3;k++){const fb=B[s+'Hand'+f+k];if(fb)rotW(fb,X_AX,-.55);}}
 /* legs to the foot pegs (knees forward), toes forward */
 for(const [s,sx,i] of sides){const Hp=wpos(B[s+'UpLeg']);reach2(B[s+'UpLeg'],B[s+'Leg'],B[s+'Foot'],pose.pegs[i].clone().add(V(0,.08,.07)),Hp.clone().add(V(sx*.22,0,-.7)));
  const fp=wpos(B[s+'Foot']);aimAt(B[s+'Foot'],wpos(B[s+'ToeBase']),fp.clone().add(V(0,-.35,-1)));}
 sc.updateMatrixWorld(true);
 for(const sk of M.skins)g.add(bakeSkin(sk,M.mats.get(sk.material)));
 const hm=new T.Object3D();hm.position.copy(wpos(B.Head)).add(V(0,.07,0));g.add(hm);g.userData.head=hm;
 return g;}
function buildRider(id,pose,suitHex,helmHex){
 const rd=RIDERS.find(r=>r.id===id)||RIDERS[0];
 if(rd.glb&&GLB[rd.id]){try{return glbRider(rd,pose);}catch(e){GLB[rd.id].bad=true;delete GLB[rd.id];if(window.__hrErr)window.__hrErr.push('3D rider: '+e.message);}}
 const g=new T.Group();const f=rd.f;
 const suit=std(suitHex,{roughness:.55,metalness:.05}),sec=std(rd.second,{roughness:.45,metalness:rd.extra==='crown'?.8:.05});
 const tee=rd.suit==='tee',noHelm=helmHex==null,skin=tee?std(rd.skin,{roughness:.62}):null;
 const helm=std(noHelm?0x1d1d22:helmHex,{roughness:.16,metalness:.3}),visor=std(rd.visor,{roughness:.04,metalness:.85});
 const glove=std(rd.glove,{roughness:.65}),boot=std(rd.boot,{roughness:.5});
 const pants=rd.suit==='jacket'?std(0x27344f,{roughness:.85}):tee?std(0x18181c,{roughness:.88}):suit;
 const sc=f?.95:1;
 const H=pose.seat.clone().add(V(0,.11,0));
 const a=pose.lean,dir=V(0,Math.cos(a),-Math.sin(a));
 const L=.54*sc,Cn=H.clone().addScaledVector(dir,L);
 const pel=ball(g,H,.155*sc,pants);pel.scale.set(1.18,.78,1.05);
 rod(g,H,Cn,(f?.15:.165)*sc,(f?.165:.19)*sc,suit,14);
 if(tee){const dk=lum(suitHex)>.62;decal(g,H,Cn,.165,.19,.3,.78,-1,2,backTex(rd.tag||rd.name.toUpperCase(),dk));decal(g,H,Cn,.165,.19,.46,.92,Math.PI-.85,1.7,chestTex(dk));}
 const ch=ball(g,H.clone().addScaledVector(dir,L*.66),(f?.175:.195)*sc,suit);ch.scale.set(1.08,1,.9);
 if(rd.suit==='jacket'){const coll=ball(g,Cn.clone().addScaledVector(dir,-.04),.12*sc,suit);coll.scale.set(1.3,.6,1.1);
  rod(g,H.clone().addScaledVector(dir,.1),H.clone().addScaledVector(dir,.36),.17*sc,.175*sc,rd.second?std(rd.second,{roughness:.8}):suit,14).scale.set(1.02,1,1.02);}
 else if(!tee){const hump=ball(g,Cn.clone().add(V(0,-.02,.1)).addScaledVector(dir,-.12),.11*sc,suit);hump.scale.set(1,1.2,1);}
 const hp=Cn.clone().addScaledVector(dir,.13).add(V(0,.10,-.02));
 rod(g,Cn,hp,tee?.052:.05,tee?.048:.05,tee?skin:std(0x2a2a2e),8);
 const hg=new T.Group();hg.position.copy(hp);hg.rotation.x=-.12;g.add(hg);g.userData.head=hg;
 if(tee&&noHelm){/* bare head: painted face, ears, nose and swept-up hair */
  const hair=std(rd.hair,{roughness:.5,metalness:.12});
  const head=mesh(new T.SphereGeometry(.112,40,28),std(0xffffff,{roughness:.6,map:faceTex(rd.skin,rd.hair)}),hg,0,-.005,0);head.scale.set(.9,1.13,1);
  const nose=ball(hg,V(0,-.028,-.104),.016,skin);nose.scale.set(.8,1.3,.9);
  for(const s of[-1,1]){const e=ball(hg,V(s*.1,-.012,.004),.026,skin);e.scale.set(.45,1,.8);}
  const capG=new T.SphereGeometry(.118,32,16,0,Math.PI*2,0,Math.PI*.46);const cap=mesh(capG,hair,hg,0,.012,.004);cap.scale.set(.93,1.16,1.03);cap.rotation.x=.36;
  const q=mesh(new T.SphereGeometry(.085,28,18),hair,hg,0,.084,-.036);q.scale.set(1.18,.6,1.22);q.rotation.x=.32;
  const cr=mesh(new T.SphereGeometry(.078,24,16),hair,hg,0,.09,.03);cr.scale.set(1.14,.55,1.2);cr.rotation.x=-.1;
  return finishBody();}
 return finishBody(true);
 function finishBody(helmet){if(helmet){
 const shell=mesh(new T.SphereGeometry(.155,24,18),helm,hg);shell.scale.set(1,1.02,1.12);
 const vz=mesh(new T.SphereGeometry(.158,24,10,Math.PI*1.5-.85,1.7,.95,.62),visor,hg);vz.scale.set(1,1.02,1.12);
 const strip=new T.TorusGeometry(.157,.012,6,36,Math.PI);strip.rotateY(Math.PI/2);const st=mesh(strip,sec,hg);st.scale.set(1,1.02,1.12);
 if(rd.extra==='spikes')for(let k=0;k<5;k++){const cn=mesh(new T.ConeGeometry(.025,.08,8),sec,hg,0,.15-Math.abs(k-2)*.01,-.08+k*.05);cn.rotation.x=-.35+k*.18;}
 if(rd.extra==='crown')for(let k=0;k<5;k++){const cn=mesh(new T.ConeGeometry(.02,.06,6),M.gold,hg,(k-2)*.04,.17-Math.abs(k-2)*.012,-.02);}
 if(rd.extra==='tail'){const hair=std(0x1a1210,{roughness:.7});let p=V(0,-.03,.17);for(let k=0;k<4;k++){ball(hg,p,.055-k*.008,hair);p=p.clone().add(V(0,-.06,.05));}}}
 const sx=(f?.165:.19)*sc,S=[-1,1].map(s=>Cn.clone().add(V(s*sx,-.04,0)).addScaledVector(dir,-.03));
 S.forEach(s=>ball(g,s,.075*sc,rd.extra==='crown'?sec:suit));
 for(let i=0;i<2;i++){const s=i?1:-1,G=pose.grips[i];const E=S[i].clone().add(G).multiplyScalar(.5).add(V(s*.08,-.09,.05));
  if(tee){const sl=S[i].clone().lerp(E,.5);rod(g,S[i],sl,.08,.076,suit,12);rod(g,S[i].clone().lerp(E,.3),E,.052,.046,skin);ball(g,E,.046,skin);rod(g,E,G,.045,.04,skin);const hd=ball(g,G,.047,skin);hd.scale.set(1,.9,1.15);continue;}
  rod(g,S[i],E,.068*sc,.058*sc,suit);ball(g,E,.058*sc,suit);rod(g,E,G,.056*sc,.048*sc,rd.suit==='race'?sec:suit);ball(g,G,.052,glove);
  if(rd.extra==='stripes')for(const tt of[.3,.6]){const q=S[i].clone().lerp(E,tt);const rg=mesh(new T.TorusGeometry(.066,.012,6,16),sec,g,q.x,q.y,q.z);rg.lookAt(E);}}
 for(let i=0;i<2;i++){const s=i?1:-1,Pg=pose.pegs[i];const Hs=H.clone().add(V(s*.11*sc,-.02,0));
  const K=Hs.clone().add(Pg).multiplyScalar(.5).add(V(s*.07,.15,-.15));
  rod(g,Hs,K,.085*sc,.072*sc,pants);ball(g,K,.07*sc,rd.suit==='race'?sec:pants);rod(g,K,Pg.clone().add(V(0,.06,0)),.066*sc,.056*sc,pants);
  const bt=box(g,.10,.13,.24,boot,Pg.x,Pg.y+.05,Pg.z-.03);bt.lookAt(V(Pg.x,Pg.y+.02,Pg.z-1));
  if(tee){const so=box(g,.106,.03,.25,std(0xe8e4dc,{roughness:.7}),Pg.x,Pg.y-.005,Pg.z-.03);so.lookAt(V(Pg.x,Pg.y-.035,Pg.z-1));}
  if(rd.extra==='stripes'){const q=Hs.clone().lerp(K,.5);const rg=mesh(new T.TorusGeometry(.085,.013,6,16),sec,g,q.x,q.y,q.z);rg.lookAt(K);}}
 return g;}}

/* ---------- traffic ---------- */
const VCOL=[0xf2f2f0,0xb8bcc4,0x1d1e22,0xa81e24,0x1d4c9a,0x5a6068,0x1f4a35,0xe0802a,0x7a1c2c,0xd9c9a8];
const VT={};
function carShape(L,hb,belt,arch,ar){const s=new T.Shape();const h=L/2;
 s.moveTo(-h,hb+.06);s.quadraticCurveTo(-h-.06,belt*.7,-h+.15,belt*.92);s.lineTo(h-.3,belt+.04);s.quadraticCurveTo(h+.02,belt+.04,h,belt*.8);s.lineTo(h,hb+.08);s.quadraticCurveTo(h,hb,h-.18,hb);
 s.lineTo(arch+ar,hb);s.absarc(arch,hb,ar,0,Math.PI,false);s.lineTo(-arch+ar,hb);s.absarc(-arch,hb,ar,0,Math.PI,false);s.lineTo(-h+.1,hb);return s;}
function extr(shape,w,b){const d=w-2*b;const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b*.8,bevelSegments:3,curveSegments:14});g.translate(0,0,-d/2);g.rotateY(-Math.PI/2);return smooth(g);}
function vwheel(g,x,z,r,w){const t=new T.CylinderGeometry(r,r,w,22);t.rotateZ(Math.PI/2);mesh(t,M.tyre,g,x,r,z);const rm=new T.CylinderGeometry(r*.6,r*.6,w+.01,18);rm.rotateZ(Math.PI/2);mesh(rm,M.rim,g,x,r,z);}
function buildVehicle(type,colHex){
 const g=new T.Group();const pm=std(colHex,{roughness:.2,metalness:.55});const o={o:g,tails:[],bl:null,br:null};
 const tl=(x,y,z,w,h)=>{lamp(g,w,h,M.tail,x,y,z);o.tails.push(V(x,y,z+.03));};
 const blink=(x,y,z)=>{const m=lamp(g,.16,.12,M.amber,x,y,z);m.visible=false;return m;};
 if(type==='sedan'||type==='suv'){
  const s=type==='suv',L=s?4.6:4.5,W=s?1.9:1.8,belt=s?1.02:.86,top=s?1.72:1.36,ar=s?.46:.42,hb=.32,ax=s?1.45:1.4;
  mesh(extr(carShape(L,hb,belt,ax,ar),W,.07),pm,g);
  const cab=new T.Shape();cab.moveTo(-1.2,belt-.02);cab.lineTo(-.45,top);cab.lineTo(s?1.6:.85,top);cab.lineTo(s?1.95:1.6,belt-.02);
  mesh(extr(cab,W-.24,.05),M.tint,g);
  const rf=new T.Shape();rf.moveTo(-.40,top-.03);rf.lineTo(s?1.58:.82,top-.03);rf.lineTo(s?1.55:.8,top+.05);rf.lineTo(-.36,top+.05);mesh(extr(rf,W-.3,.02),pm,g);
  for(const x of[-1,1])for(const z of[-ax,ax])vwheel(g,x*(W/2-.12),z,ar-.06,.26);
  const ty=belt*.8-.07,tz=L/2+.065;for(const x of[-1,1])tl(x*(W/2-.3),ty,tz,.34,.1);lamp(g,W-.9,.035,M.tail,0,ty,tz);
  box(g,.36,.12,.02,M.plate,0,.5,tz);o.bl=blink(-(W/2-.1),ty,tz+.005);o.br=blink(W/2-.1,ty,tz+.005);
  Object.assign(o,{hw:W/2+.02,hl:L/2});
 }else if(type==='van'){
  const L=5,W=1.96,ar=.42,hb=.34;const s=new T.Shape();s.moveTo(-2.5,hb+.05);s.lineTo(-2.47,1.0);s.lineTo(-1.9,1.18);s.lineTo(-1.35,2.02);s.lineTo(2.4,2.08);s.quadraticCurveTo(2.5,2.08,2.5,1.95);s.lineTo(2.5,hb+.1);s.lineTo(2.32,hb);
  s.lineTo(1.6+ar,hb);s.absarc(1.6,hb,ar,0,Math.PI,false);s.lineTo(-1.6+ar,hb);s.absarc(-1.6,hb,ar,0,Math.PI,false);s.lineTo(-2.4,hb);
  mesh(extr(s,W,.06),pm,g);
  const wn=new T.Shape();wn.moveTo(-1.82,1.24);wn.lineTo(-1.32,1.94);wn.lineTo(.6,1.96);wn.lineTo(.6,1.3);mesh(extr(wn,W+.02,.02),M.tint,g);
  for(const x of[-1,1])for(const z of[-1.6,1.6])vwheel(g,x*(W/2-.12),z,ar-.05,.26);
  for(const x of[-1,1])tl(x*(W/2-.14),1.05,2.56,.12,.42);box(g,.36,.12,.02,M.plate,0,.6,2.56);box(g,1.5,.5,.02,M.tint,0,1.6,2.555);
  o.bl=blink(-(W/2-.14),.72,2.565);o.br=blink(W/2-.14,.72,2.565);Object.assign(o,{hw:W/2+.02,hl:2.5});
 }else if(type==='bus'){
  const L=11,W=2.5,ar=.56,hb=.42;const s=new T.Shape();s.moveTo(-5.5,hb+.05);s.lineTo(-5.48,2.95);s.quadraticCurveTo(-5.45,3.12,-5.2,3.12);s.lineTo(5.3,3.12);s.quadraticCurveTo(5.5,3.12,5.5,2.92);s.lineTo(5.5,hb+.1);s.lineTo(5.3,hb);
  s.lineTo(3.4+ar,hb);s.absarc(3.4,hb,ar,0,Math.PI,false);s.lineTo(-3.6+ar,hb);s.absarc(-3.6,hb,ar,0,Math.PI,false);s.lineTo(-5.3,hb);
  mesh(extr(s,W,.06),pm,g);
  const wn=new T.Shape();wn.moveTo(-5.3,1.55);wn.lineTo(-5.3,2.8);wn.lineTo(5.25,2.8);wn.lineTo(5.25,1.55);mesh(extr(wn,W+.02,.02),M.tint,g);
  const band=new T.Shape();band.moveTo(-5.4,1.0);band.lineTo(5.45,1.0);band.lineTo(5.45,1.22);band.lineTo(-5.4,1.22);mesh(extr(band,W+.02,.01),M.white,g);
  for(const x of[-1,1])for(const z of[-3.6,3.4])vwheel(g,x*(W/2-.16),z,ar-.06,.3);
  for(const x of[-1,1])tl(x*(W/2-.22),.95,5.56,.2,.3);box(g,2.0,.9,.02,M.tint,0,2.2,5.555);o.bl=blink(-(W/2-.22),.62,5.565);o.br=blink(W/2-.22,.62,5.565);Object.assign(o,{hw:W/2+.02,hl:5.5});
 }else{ // truck
  const W=2.35;box(g,2.1,.35,9.1,M.black,0,.62,0);
  const cg=box(g,2.4,2.7,7.2,std(pickArr([0xf2efe8,0xe25b2f,0x3a6fd0,0xf0c03c,0xb9bcc4]),{roughness:.55}),0,2.15,1);cg.userData.cargo=true;
  const cab=new T.Shape();cab.moveTo(-4.65,.8);cab.lineTo(-4.65,2.2);cab.quadraticCurveTo(-4.6,2.72,-4.2,2.72);cab.lineTo(-2.7,2.72);cab.lineTo(-2.7,.8);mesh(extr(cab,W,.08),pm,g);
  const ws=new T.Shape();ws.moveTo(-4.67,1.75);ws.lineTo(-4.62,2.45);ws.lineTo(-3.4,2.62);ws.lineTo(-3.4,1.75);mesh(extr(ws,W+.02,.02),M.tint,g);
  for(const x of[-1,1])for(const z of[-3.4,2.6,3.9])vwheel(g,x*1.0,z,.5,.32);
  for(const x of[-1,1])tl(x*.85,.85,4.62,.24,.14);o.bl=blink(-1.1,.85,4.63);o.br=blink(1.1,.85,4.63);Object.assign(o,{hw:1.24,hl:4.65});
 }
 const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.03;sh.scale.set(o.hw*2.3,o.hl*2.15,1);g.add(sh);o.blob=sh;
 o.paint=pm;o.type=type;return o;}
function pickArr(a){return a[Math.floor(Math.random()*a.length)];}

window.HRM={BIKES,RIDERS,VCOL,buildBike,buildRider,buildVehicle,setModel,std,glow,C,M,pick:pickArr};
})();
