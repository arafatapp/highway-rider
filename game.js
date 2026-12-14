/* Highway Rider v4 — game: lobby showroom, riding, settings, coins and online scores */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
if(!window.THREE||!window.HRM||!window.HRW||!window.HRS){document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:auto 0 40%;text-align:center;color:#fff">The game files did not load. Check your connection and reload.</p>');return;}
const S={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,String(v))}catch(e){}}};
const J=(k,d)=>{try{return JSON.parse(S.get(k,''))||d}catch(e){return d}};
const BIKES=HRM.BIKES,RIDERS=HRM.RIDERS,MAPS=HRW.MAPS;
const BK=id=>BIKES.find(b=>b.id===id)||BIKES[0],RD=id=>RIDERS.find(r=>r.id===id)||RIDERS[0];
const START_COINS=200,IMPORT_MAX=20000;
const coarse=matchMedia('(hover:none),(pointer:coarse)').matches;
const UA=navigator.userAgent||'';
/* in-app browsers (Facebook, Messenger…) and Android WebViews: full screen there can leave a blank white screen */
const IN_APP=/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|MicroMessenger|TikTok|musical_ly|Snapchat/i.test(UA),WEBVIEW=IN_APP||/; wv\)|Version\/4\.0 Chrome\//.test(UA);
const WEAK=coarse&&((navigator.deviceMemory&&navigator.deviceMemory<=3)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4));
const EQ=Object.assign({bike:'scout',rider:'arafat',paint:{},suit:{},map:'city',time:'sunset',rain:false,q:WEAK?'low':coarse?'medium':'high'},J('hr_eq',{}));
const saveEQ=()=>S.set('hr_eq',JSON.stringify(EQ));
if(EQ.v!==5){EQ.v=5;EQ.time='auto';EQ.rain='auto';saveEQ();}/* time of day and weather change by themselves on every ride */
const ATM={time:'',rain:false};
const GUEST=Object.assign({coins:START_COINS,bikes:['scout'],riders:['rafi']},J('hr_g',{}));
const saveGuest=()=>S.set('hr_g',JSON.stringify(GUEST));
let localBest=parseInt(S.get('hr_best','0'),10)||0,muted=S.get('hr_mute','0')==='1';
const fmt=n=>Math.floor(Number(n)||0).toLocaleString('en-US');
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- renderer, road world, showroom ---------- */
const stage=$('stage');
function glFail(lost){const d=document.createElement('div');d.setAttribute('role','alert');d.style.cssText='position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:24px;background:#0c0912;color:#fff6ec;text-align:center;font:600 17px Barlow,system-ui,sans-serif';
 d.innerHTML='<div><p style="margin:0 0 16px">'+(lost?'The phone ran out of graphics memory. The game will restart with lighter graphics.':'This browser cannot show 3D graphics. Open the game in Chrome or Safari.')+'</p>'+(lost?'<button style="min-height:50px;padding:0 26px;border:0;border-radius:16px;background:#ff6b35;color:#fff;font:700 18px Barlow,sans-serif">Restart game</button>':'')+'</div>';
 document.body.appendChild(d);const b=d.querySelector('button');if(b)b.onclick=()=>location.reload();}
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:!WEAK,powerPreference:'high-performance'});}catch(e){glFail(false);return;}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();try{const q=J('hr_eq',{});q.q='low';S.set('hr_eq',JSON.stringify(q));}catch(_){}glFail(true);},false);
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(66,1,.25,700);
const W=HRW.create(renderer,scene);
function rollAtmos(){let tm=EQ.time;if(!['day','sunset','night'].includes(tm)){const o=['day','sunset','night'].filter(x=>x!==ATM.time);tm=o[Math.floor(Math.random()*o.length)];}
 const rn=EQ.rain==='auto'?Math.random()<.3:EQ.rain===true;ATM.time=tm;ATM.rain=rn;W.setAtmos(tm,rn);}
const ATM_TXT=()=>({day:'Day',sunset:'Sunset',night:'Night'}[ATM.time])+(ATM.rain?' · Rain':'')+' ride';
W.setQuality(EQ.q);W.setMap(EQ.map);rollAtmos();
const SR=HRS.create(renderer);
const LANES=[-5.25,-1.75,1.75,5.25],XLIM=6.3;
const glowMat=c=>new THREE.SpriteMaterial({map:W.glowTex,color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false});
const headGlow=glowMat(0xfff2d8),tailGlow=glowMat(0xff3a48),carGlow=glowMat(0xff2a3a);

/* ---------- player: bikeRoot > lean > wheelG (pivot on the rear axle, lifts the front) > bike ---------- */
const bikeRoot=new THREE.Group(),lean=new THREE.Group(),wheelG=new THREE.Group();bikeRoot.add(lean);lean.add(wheelG);scene.add(bikeRoot);
const pBlob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));pBlob.rotation.x=-Math.PI/2;pBlob.position.y=.04;pBlob.scale.set(.9,2.3,1);bikeRoot.add(pBlob);
let PB=null,built='',placed='';
function disposeG(o){o.traverse(m=>{if(m.isMesh&&m.geometry)m.geometry.dispose();});}
function placeBike(where){if(!PB)return;placed=where;if(PB.group.parent)PB.group.parent.remove(PB.group);
 if(where==='show'){PB.group.position.set(0,0,0);SR.slot.add(PB.group);}
 else{wheelG.position.set(0,PB.R,PB.rz);PB.group.position.set(0,-PB.R,-PB.rz);wheelG.add(PB.group);}}
function buildPlayer(bId,rId,force){const b=BK(bId),r=RD(rId),pi=EQ.paint[b.id]||0,sc=EQ.suit[r.id]||{s:0,h:0};const key=[b.id,r.id,pi,sc.s,sc.h].join();
 if(key===built&&!force)return;built=key;const where=placed||'world';if(PB){if(PB.group.parent)PB.group.parent.remove(PB.group);disposeG(PB.group);}
 PB=HRM.buildBike(b.id,b.paints[pi]||b.paints[0]);PB.rider=HRM.buildRider(r.id,PB,r.suits[sc.s]||r.suits[0],sc.h in r.helms?r.helms[sc.h]:r.helms[0]);PB.group.add(PB.rider);
 PB.heads=[];PB.lights.forEach(p=>{const s=new THREE.Sprite(headGlow);s.position.copy(p).add(new THREE.Vector3(0,0,-.08));s.scale.set(.75,.75,1);PB.group.add(s);PB.heads.push(s);});
 PB.tails.forEach(p=>{const s=new THREE.Sprite(tailGlow);s.position.copy(p).add(new THREE.Vector3(0,0,.04));s.scale.set(.42,.42,1);PB.group.add(s);});
 placeBike(where);pBlob.visible=!W.shadows;}
const equipped=()=>buildPlayer(EQ.bike,EQ.rider);

/* ---------- traffic ---------- */
const VW=[['sedan',40],['suv',25],['van',12],['truck',13],['bus',10]],VSPD={sedan:[18,29],suv:[17,27],van:[16,24],truck:[14,21],bus:[14,19]};
const BUSC=[0xf2c12e,0x2e7d32,0xc62828,0x1565c0,0xf2f2f0];
function pickType(){let r=Math.random()*100;for(const [k,w] of VW){r-=w;if(r<0)return k;}return 'sedan';}
const cars=[],pools={};
function getVeh(type){const p=pools[type]||(pools[type]=[]);const col=type==='bus'?HRM.pick(BUSC):HRM.pick(HRM.VCOL);let v=p.pop();
 if(!v){v=HRM.buildVehicle(type,col);v.glows=v.tails.map(q=>{const s=new THREE.Sprite(carGlow);s.position.copy(q);s.scale.set(1.2,1.2,1);v.o.add(s);return s;});}
 else v.paint.color=HRM.C(col);v.blob.visible=!W.shadows;return v;}
function laneFree(l,z,self,margin){const lx=LANES[l];for(const o of cars){if(o===self)continue;if((Math.abs(o.x-lx)<2||Math.abs(o.tx-lx)<.5)&&Math.abs(o.z-z)<o.hl+(self?self.hl:5.5)+margin)return false;}return true;}
function spawnCar(z){const type=pickType(),lane=Math.floor(Math.random()*4);if(!laneFree(lane,z,null,8))return false;
 let near=0;for(const o of cars)if(Math.abs(o.z-z)<18)near++;if(near>=3)return false;
 const c=getVeh(type),sp=VSPD[type];c.lane=lane;c.x=c.tx=LANES[lane];c.z=z;c.v0=c.v=rnd(sp[0],sp[1])+Math.min(7,dist/1600);c.passed=false;c.gap=9;c.chgDone=true;c.dir=0;c.chgT=0;c.sw=rnd(.3,.7)*(type==='bus'||type==='truck'?.75:1);c.sp=rnd(0,6.28);c.sf=rnd(.35,.8);
 if(dist>500&&type!=='bus'&&Math.random()<Math.min(.5,.15+dist/10000)){c.dir=lane===0?1:lane===3?-1:(Math.random()<.5?-1:1);c.chgT=rnd(1.4,2.3);c.chgDone=false;}
 c.bl.visible=c.br.visible=false;c.o.position.set(c.x,0,z);c.o.rotation.y=0;scene.add(c.o);cars.push(c);return true;}
function dropCar(i){const c=cars[i];scene.remove(c.o);cars.splice(i,1);pools[c.type].push(c);}

/* ---------- pickups, sparks, speed lines ---------- */
const coinG=new THREE.CylinderGeometry(.36,.36,.07,24);coinG.rotateX(Math.PI/2);
const coinM=HRM.std(0xf5c542,{metalness:1,roughness:.25});coinM.emissive=HRM.C(0x5a3c00);
const coins=[],coinPool=[];
function spawnCoinRow(z){const lane=Math.floor(Math.random()*4);if(!laneFree(lane,z-12,null,16))return;for(let k=0;k<6;k++){const m=coinPool.pop()||new THREE.Mesh(coinG,coinM);m.position.set(LANES[lane],.75,z-k*5);scene.add(m);coins.push(m);}}
function dropCoin(i){scene.remove(coins[i]);coinPool.push(coins[i]);coins.splice(i,1);}
const canG=new THREE.CylinderGeometry(.3,.3,.75,14),capG=new THREE.CylinderGeometry(.16,.16,.16,10),ringG=new THREE.TorusGeometry(.6,.05,6,28),beamG=new THREE.CylinderGeometry(.5,.5,7,12,1,true);
const canM=HRM.glow(0x2fd6ff),capM=HRM.std(0xdedae6),ringM=HRM.glow(0xc8f6ff),beamM=new THREE.MeshBasicMaterial({color:0x2fd6ff,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
const cans=[],canPool=[];
function makeCan(){const g=new THREE.Group(),s=new THREE.Group();s.position.y=.8;[[canG,canM],[capG,capM],[ringG,ringM]].forEach(([gg,mm],i)=>{const m=new THREE.Mesh(gg,mm);if(i===1)m.position.y=.45;if(i===2)m.rotation.x=Math.PI/2;s.add(m);});g.add(s);const b=new THREE.Mesh(beamG,beamM);b.position.y=3.5;g.add(b);g.userData.s=s;return g;}
function spawnCan(z){const lane=Math.floor(Math.random()*4);if(!laneFree(lane,z,null,10))return;const o=canPool.pop()||makeCan();o.position.set(LANES[lane],0,z);scene.add(o);cans.push(o);}
function dropCan(i){scene.remove(cans[i]);canPool.push(cans[i]);cans.splice(i,1);}
const debG=new THREE.BoxGeometry(.12,.12,.12),debMs=[0xff6b35,0xffc15e,0xfff6ec].map(c=>HRM.glow(c));
const debris=[];for(let i=0;i<22;i++){const m=new THREE.Mesh(debG,debMs[i%3]);m.visible=false;scene.add(m);debris.push({m,v:new THREE.Vector3(),life:0});}
const lineG=new THREE.BoxGeometry(.035,.035,5),lineM=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,fog:false,depthWrite:false,toneMapped:false});
const lines=[];
function setLine(L,init){const a=Math.random()*Math.PI*2,r=rnd(2.2,7);L.ox=Math.cos(a)*r*1.4;L.m.position.y=Math.max(.3,2.4+Math.sin(a)*r*.5);L.m.position.z=init?-Math.random()*70:-70;}
for(let i=0;i<34;i++){const L={m:new THREE.Mesh(lineG,lineM),ox:0};setLine(L,true);L.m.visible=false;scene.add(L.m);lines.push(L);}
function clearAll(){while(cars.length)dropCar(cars.length-1);while(cans.length)dropCan(cans.length-1);while(coins.length)dropCoin(coins.length-1);for(const d of debris){d.life=0;d.m.visible=false;}}

/* ---------- state ---------- */
let VW_=1,VH_=1,state='lobby',prev='play',speed=0,px=0,vx=0,dist=0,score=0,nitro=60,boost=false,boostVis=0,camX=0,shake=0,t=0,orbit=0;
const FPS={t:0,n:0,done:false};const MAXV=150;/* 540 km/h: the server keeps top speeds under 600 */const SAFE_KMH=150;let secShown=0;/* under this speed a hit only slows the bike */
let bumpT=0,bumpTip=false,countT=0,lastN=0,crashT=0,crashDir=1,topSpd=0,nears=0,combo=0,lastNear=-9,spawnAcc=0,canAcc=0,coinAcc=0,rideCoins=0,hudT=0,wheel=0,wheT=0,rideT=0;
const keys={l:false,r:false,b:false,n:false,g:false};
const hud=$('hud'),pop=$('pop'),cd=$('cd');
const hScore=$('hScore'),hDist=$('hDist'),hBest=$('hBest'),hCoin=$('hCoin'),hSpd=$('hSpd'),arc=$('arc'),nFill=$('nFill'),hNit=$('hNit');

/* ---------- controls: steering style, tilt, camera ---------- */
const CTL=Object.assign({full:'off',steer:'buttons',tiltSens:'medium',steerSpd:'normal',gas:'button',hand:'right',size:'medium',cam:'chase',vib:'on',center:0},J('hr_ctl',{}));
const saveCTL=()=>S.set('hr_ctl',JSON.stringify(CTL));
if(CTL.v!==4){CTL.v=4;CTL.gas='button';saveCTL();}
if(CTL.fullv!==1){CTL.fullv=1;CTL.full='off';saveCTL();}/* v5.3: full screen is off unless the player turns it on *//* v4: Speed button on the right for everyone; Automatic stays in Settings */
const CAMS=['chase','close','far','helmet','top'],CAMN={chase:'Chase',close:'Close',far:'Far',helmet:'Helmet',top:'Top'};
const CAMP={chase:[5.4,2.2,1.0,64],close:[3.8,1.55,1.05,70],far:[8.4,3.5,.5,58]};
const TILT={on:false,ok:false,denied:false,fell:false,raw:0,val:0,t0:0};
const steerMode=()=>CTL.steer==='tilt'&&TILT.fell?'buttons':CTL.steer;
function applyCTL(){const h=hud;['m-buttons','m-tilt','m-sides','m-drag'].forEach(c=>h.classList.remove(c));h.classList.add('m-'+steerMode());
 h.classList.toggle('gasbtn',CTL.gas==='button');h.classList.toggle('lefty',CTL.hand==='left');h.classList.remove('sz-s','sz-l');if(CTL.size!=='medium')h.classList.add(CTL.size==='small'?'sz-s':'sz-l');}
function tiltAngle(){let a=0;try{a=screen.orientation&&typeof screen.orientation.angle==='number'?screen.orientation.angle:(typeof window.orientation==='number'?window.orientation:0);}catch(e){}
 const g=$('game');const r=g.classList.contains('rot')?(g.classList.contains('flip')?270:90):0;return(((a+r)%360)+360)%360;}
function onOri(e){if(e.beta==null||e.gamma==null)return;if(!TILT.ok){TILT.ok=true;TILT.denied=false;if(TILT.fell){TILT.fell=false;applyCTL();}if(!$('setOv').hidden)setTimeout(renderSettings,0);}
 const b=e.beta*Math.PI/180,gm=e.gamma*Math.PI/180;const gx=Math.sin(gm)*Math.cos(b),gy=-Math.sin(b),ea=tiltAngle()*Math.PI/180;TILT.raw=gx*Math.cos(ea)-gy*Math.sin(ea);}
function tiltStart(){if(!TILT.on){addEventListener('deviceorientation',onOri);TILT.on=true;TILT.t0=performance.now();}
 let pr=Promise.resolve();
 try{if(!TILT.asked&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){TILT.asked=true;
   pr=DeviceOrientationEvent.requestPermission().then(r=>{if(r==='denied'&&!TILT.ok)TILT.denied=true;}).catch(()=>{});}}catch(e){}
 setTimeout(()=>{if(!$('setOv').hidden)renderSettings();},1700);return pr;}
let dragV=0,drag=null;
function steerInput(){const kb=(keys.r?1:0)-(keys.l?1:0);if(kb)return kb;const m=steerMode();
 if(m==='tilt'&&TILT.on){const mx={low:.42,medium:.28,high:.18}[CTL.tiltSens]||.28;let v=(TILT.val-CTL.center)/mx;if(Math.abs(v)<.05)v=0;else v=(v-Math.sign(v)*.05)/.95;return Math.max(-1,Math.min(1,v));}
 if(m==='drag')return dragV;return 0;}
function contentDX(dx,dy){const g=$('game');if(!g.classList.contains('rot'))return dx;return g.classList.contains('flip')?-dy:dy;}
function cycleCam(){CTL.cam=CAMS[(CAMS.indexOf(CTL.cam)+1)%CAMS.length];saveCTL();popup('Camera: '+CAMN[CTL.cam]);}

/* ---------- sound ---------- */
let ac=null,master,noiseBuf,eO1,eO2,eF,eG,rainG;
const ENG={scout:[70,110,'sawtooth'],volt:[60,130,'sawtooth'],blaze:[62,150,'sawtooth'],fox:[55,115,'sawtooth'],ghost:[50,120,'sawtooth'],thunder:[30,52,'square'],viper:[68,175,'sawtooth'],mamba:[72,185,'sawtooth'],neon:[150,650,'triangle']};
function initAudio(){if(ac)return;try{const AC=window.AudioContext||window.webkitAudioContext;ac=new AC();master=ac.createGain();master.gain.value=muted?0:.55;master.connect(ac.destination);
 noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 eF=ac.createBiquadFilter();eF.type='lowpass';eF.frequency.value=700;eF.Q.value=4;eG=ac.createGain();eG.gain.value=0;
 eO1=ac.createOscillator();eO2=ac.createOscillator();eO2.type='square';const g2=ac.createGain();g2.gain.value=.5;
 eO1.connect(eF);eO2.connect(g2);g2.connect(eF);eF.connect(eG);eG.connect(master);eO1.start();eO2.start();
 const rs=ac.createBufferSource();rs.buffer=noiseBuf;rs.loop=true;const rf=ac.createBiquadFilter();rf.type='bandpass';rf.frequency.value=2600;rf.Q.value=.6;rainG=ac.createGain();rainG.gain.value=0;rs.connect(rf);rf.connect(rainG);rainG.connect(master);rs.start();}catch(e){ac=null;}}
function tone(f1,f2,dur,vol,type){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(f1,n);o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),n+dur);g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.001,n+dur);o.connect(g);g.connect(master);o.start(n);o.stop(n+dur+.05);}
function noise(dur,f1,f2,q,vol,type){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noiseBuf;f.type=type||'bandpass';f.Q.value=q;f.frequency.setValueAtTime(f1,n);f.frequency.exponentialRampToValueAtTime(f2,n+dur);g.gain.setValueAtTime(.001,n);g.gain.exponentialRampToValueAtTime(vol,n+dur*.2);g.gain.exponentialRampToValueAtTime(.001,n+dur);s.connect(f);f.connect(g);g.connect(master);s.start(n);s.stop(n+Math.min(dur,.98)+.02);}
W.onThunder=()=>{noise(.98,260,50,.6,1.1,'lowpass');};
function engine(){if(!ac)return;const on=state==='play'||state==='count';const B=BK(EQ.bike),E=ENG[B.id]||ENG.scout;eO1.type=E[2];
 const r=Math.min(2.2,speed/B.top),gr=Math.min(5,Math.floor(r*5)),fr=r*5-gr,thr=keys.g||boost||CTL.gas!=='button'?1:.8;
 const f=state==='count'?E[0]*.8+Math.sin(t*9)*4+(keys.g?E[0]*.5:0):(B.id==='neon'?E[0]+r*E[1]:E[0]+gr*E[0]*.14+fr*E[1])+(boost?18:0),n=ac.currentTime;
 eO1.frequency.setTargetAtTime(f,n,.04);eO2.frequency.setTargetAtTime(f*.5,n,.04);eF.frequency.setTargetAtTime(((B.id==='neon'?1500:500)+r*1400)*thr,n,.06);
 eG.gain.setTargetAtTime(on?((B.id==='neon'?.05:.1)+r*.07)*thr:0,n,.08);rainG.gain.setTargetAtTime(W.rain&&on?.07:0,n,.3);}
function muteIcon(){$('icWave').style.display=muted?'none':'';$('icMute').style.display=muted?'':'none';}
function setMute(m){muted=m;S.set('hr_mute',muted?'1':'0');if(master)master.gain.value=muted?0:.55;muteIcon();}

/* ---------- helpers ---------- */
let popTO,cdTO;
function popup(txt){pop.textContent=txt;pop.classList.remove('go');void pop.offsetWidth;pop.classList.add('go');clearTimeout(popTO);popTO=setTimeout(()=>pop.classList.remove('go'),1100);}
function cdShow(txt){cd.textContent=txt;cd.classList.remove('go');void cd.offsetWidth;cd.classList.add('go');clearTimeout(cdTO);cdTO=setTimeout(()=>cd.classList.remove('go'),900);}
function burst(){for(const d of debris){d.m.position.set(px,.8,-.4);d.v.set(rnd(-4,4),rnd(2,8),rnd(-8,-2));d.life=rnd(1.2,1.8);d.m.visible=true;}}
function nearMiss(gap){combo=t-lastNear<2.5?combo+1:1;lastNear=t;nears++;const razor=gap<.45;const pts=Math.round((120+speed*2)*combo*(razor?1.5:1)/10)*10;score+=pts;nitro=Math.min(100,nitro+10);
 popup((razor?'Razor close':'Close call')+(combo>1?' ×'+combo:'')+'  +'+pts);noise(.5,2400,480,1.4,.7,'bandpass');}
function bump(c){bumpT=1.2;combo=0;c.passed=true;c.gap=9;shake=Math.max(shake,.3);
 vx=(px>=c.x?1:-1)*3.5;
 if(c.z<0){c.z=-(c.hl+1.3);speed=Math.max(0,Math.min(speed*.5,c.v-4));}
 else{c.z=c.hl+1.3;speed=Math.max(speed,c.v+4);}
 noise(.4,900,110,.9,.8,'lowpass');tone(170,80,.22,.3,'square');
 try{if(CTL.vib==='on'&&navigator.vibrate)navigator.vibrate(60);}catch(e){}
 popup(bumpTip?'Bump! Slowed down':VS.on?'Bump! In a race a hit only slows you':'Bump! Under '+SAFE_KMH+' km/h a hit only slows you');bumpTip=true;}
function crash(c){state='crash';crashT=0;crashDir=px>=c.x?1:-1;shake=.7;boost=false;for(const k in keys)keys[k]=false;clearDown();burst();
 for(let i=cars.length-1;i>=0;i--)if(cars[i].z>4)dropCar(i);
 noise(.98,1400,90,.8,1,'lowpass');tone(150,40,.6,.5,'sine');try{if(CTL.vib==='on'&&navigator.vibrate)navigator.vibrate(180);}catch(e){}}
const clearDown=()=>document.querySelectorAll('.cb.down,.zone.down').forEach(b=>b.classList.remove('down'));

/* ---------- economy ---------- */
const signedIn=()=>NET.mode==='online'&&!!NET.me;
const eco=()=>signedIn()?NET.me:GUEST;
const myCoins=()=>Number(eco().coins)||0;
const owns=(kind,id)=>{const it=kind==='bike'?BK(id):RD(id);if(it.id===id&&!it.price)return true;return(eco()[kind==='bike'?'bikes':'riders']||[]).includes(id);};
const myBest=()=>signedIn()?Number(NET.me.best)||0:localBest;
function fixEquip(){if(!owns('bike',EQ.bike))EQ.bike='scout';if(!owns('rider',EQ.rider))EQ.rider=RIDERS[0].id;}
function coinText(){document.querySelectorAll('.coinv').forEach(e=>e.textContent=fmt(myCoins()));}

/* ---------- screens ---------- */
const OVS=['lobbyOv','setOv','lbOv','nameOv','pauseOv','overOv','vsOv','joinOv','vsResOv'];
let cur=null;
function show(id){cur=id;for(const o of OVS)$(o).hidden=o!==id;document.body.classList.toggle('noRot',!!id&&$(id).classList.contains('form'));window.hrLayout();coinText();}
function reset(){clearAll();const race=VS.on&&VS.phase==='race';W.resetTrack(race?VS.seed:0);secShown=0;bumpT=0;if(PB)PB.group.visible=true;px=vx=camX=0;speed=0;dist=score=0;nitro=60;combo=nears=0;topSpd=0;spawnAcc=canAcc=0;coinAcc=150;rideCoins=0;shake=0;boost=false;boostVis=0;wheel=0;wheT=0;rideT=0;
 bikeRoot.position.set(0,0,0);bikeRoot.rotation.set(0,0,0);lean.rotation.set(0,0,0);wheelG.rotation.set(0,0,0);
 if(race){px=VS.host?-1.75:1.75;}
 for(const z of[-38,-70,-100,-135,-175,-215])spawnCar(z);}
function goLandscape(){const de=document.documentElement;if(CTL.full==='off'||WEBVIEW||document.fullscreenElement||!de.requestFullscreen||!coarse)return;
 try{de.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation&&screen.orientation.lock?screen.orientation.lock('landscape'):0).catch(()=>{});}catch(e){}}
function placeTick(){const f=Math.min(1,(SAFE_KMH/3.6)/(BK(EQ.bike).top*1.3)),ph=Math.PI*(1-f),c=Math.cos(ph),sn=Math.sin(ph),tk=$('g100');
 tk.setAttribute('x1',(100+66*c).toFixed(1));tk.setAttribute('y1',(104-66*sn).toFixed(1));tk.setAttribute('x2',(100+90*c).toFixed(1));tk.setAttribute('y2',(104-90*sn).toFixed(1));}
function startRide(){placeTick();const race=VS.on&&VS.phase==='race';if(!race&&(EQ.time==='auto'||EQ.rain==='auto'))rollAtmos();if(CTL.steer==='tilt')tiltStart();goLandscape();initAudio();if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});fixEquip();equipped();placeBike('world');
 show(null);applyCTL();hud.hidden=false;DIAG.next=performance.now()+1800;hBest.textContent='Best '+fmt(myBest());reset();state='count';countT=race?Math.max(.5,(VS.start-sNow())/1000):3;lastN=0;hudT=1;$('raceBar').hidden=!race;
 const touch=document.body.classList.contains('touch')||coarse;
 const hint=touch?[{tilt:'Tilt the phone to steer',sides:'Hold left or right side to steer',drag:'Slide your finger to steer'}[steerMode()],CTL.gas==='button'?'Hold Speed to go':''].filter(Boolean).join(' · ')
  :(CTL.gas==='button'?'Hold ↑ to go · ↓ brake · ← → steer':'↓ brake · ← → steer · Space nitro');
 setTimeout(()=>{if(state==='count')popup(race?String(NET.me.name||'You')+' vs '+VS.opp.n:ATM_TXT());},150);if(hint)setTimeout(()=>{if(state==='count')popup(hint);},1700);}
function toLobby(tab){const wasVs=VS.on;vsLeave();if(wasVs&&!tab)tab='versus';clearAll();bumpT=0;if(PB)PB.group.visible=true;state='lobby';px=vx=0;speed=0;boost=false;for(const k in keys)keys[k]=false;clearDown();
 bikeRoot.position.set(0,0,0);bikeRoot.rotation.set(0,0,0);lean.rotation.set(0,0,0);wheelG.rotation.set(0,0,0);wheel=0;
 hud.hidden=true;fixEquip();openLobby(tab||LB.tab,true);}
function pause(){if(state!=='play'&&state!=='count')return;prev=state;state='paused';$('pauseNote').hidden=!VS.on;$('bQuit').textContent=VS.on?'Leave race':'Lobby';for(const k in keys)keys[k]=false;clearDown();drag=null;dragV=0;
 if(ac){eG.gain.setTargetAtTime(0,ac.currentTime,.05);rainG.gain.setTargetAtTime(0,ac.currentTime,.05);}show('pauseOv');}
function resume(){if(state!=='paused')return;state=prev;applyCTL();show(null);}
function showOver(){state='over';hud.hidden=true;
 const earned=Math.min(5000,Math.floor(dist/20)+rideCoins*2+nears*3);
 const r={score:Math.floor(score),dist:Math.round(dist),top:Math.round(topSpd*3.6),nears,bike:BK(EQ.bike).name,coins:earned};
 $('oScore').textContent=fmt(r.score);$('oDist').textContent=(r.dist/1000).toFixed(2)+' km';$('oTop').textContent=r.top+' km/h';$('oNear').textContent=fmt(r.nears);$('oCoins').textContent='+'+fmt(earned);
 const oNew=$('oNew'),oRank=$('oRank'),oBest=$('oBest');oNew.hidden=true;
 if(signedIn()){oRank.textContent='Saving your score…';oBest.textContent=fmt(Math.max(myBest(),r.score));
  saveRide(r).then(res=>{if(res.ok){oNew.hidden=!res.newBest;oRank.textContent=res.rank?'World rank #'+fmt(res.rank):'Score saved';oBest.textContent=fmt(NET.me.best);coinText();}
   else oRank.textContent='Not saved: '+res.why;});}
 else{const nb=r.score>localBest;if(nb){localBest=r.score;S.set('hr_best',localBest);}GUEST.coins+=earned;saveGuest();oNew.hidden=!nb;oBest.textContent=fmt(localBest);
  oRank.textContent='Sign in with Google in Settings › Profile to join the world leaderboard';}
 show('overOv');}

/* ---------- lobby: showroom with bikes, riders and maps ---------- */
const LB={tab:'bikes',i:0,armed:false,armTO:0};
const RIDER_TXT={rafi:'Easy-going city rider in a denim jacket.',nila:'Fast and calm. Her ponytail flies at top speed.',tiger:'Striped race suit. Lives for close calls.',shadow:'Night rider with a red visor and a spiked helmet.',rose:'Track champion in a bright race suit.',king:'Gold crown helmet and gold gloves. The legend.',arafat:'The creator of Highway Rider, in full 3D. Tap the magnifier to see his face.'};
const lobbyList=()=>LB.tab==='riders'?RIDERS:BIKES;
function openLobby(tab,keepPos){const prevTab=LB.tab;LB.tab=tab||LB.tab;state='lobby';hud.hidden=true;
 if(!keepPos||prevTab!==LB.tab||LB.tab==='maps'){LB.i=Math.max(0,lobbyList().findIndex(x=>x.id===(LB.tab==='riders'?EQ.rider:EQ.bike)));}
 show('lobbyOv');renderLobby();}
function bar(label,v,val){return `<div class="sb"><span>${label}</span><em><i style="width:${Math.round(Math.max(.06,Math.min(1,v))*100)}%"></i></em><b>${val}</b></div>`;}
function swatches(el,label,cols,sel,onPick){el.textContent='';const l=document.createElement('span');l.className='swl';l.textContent=label;el.append(l);
 cols.forEach((c,i)=>{const b=document.createElement('button');b.className='swb'+(i===sel?' on':'')+(c==null?' none':'');if(c!=null)b.style.background='#'+c.toString(16).padStart(6,'0');b.setAttribute('aria-label',c==null?'No '+label.toLowerCase():label+' colour '+(i+1));b.title=c==null?'No '+label.toLowerCase():'';b.setAttribute('aria-pressed',i===sel);b.onclick=()=>onPick(i);el.append(b);});}
const COIN_SVG='<svg aria-hidden="true"><use href="#icCoin"/></svg>';
function renderLobby(){const tab=LB.tab;
 document.querySelectorAll('.lnav button').forEach(b=>{const on=b.dataset.tab===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
 const maps=tab==='maps',vs=tab==='versus';$('lbot').hidden=maps||vs;$('lmaps').hidden=!maps;$('lvs').hidden=!vs;$('bPrev').hidden=$('bNext').hidden=maps||vs||lobbyList().length<2;
 renderChip();coinText();
 $('ltitle').hidden=maps;$('playSub').textContent='';if(maps){$('bZoom').hidden=true;SR.zoomOn=false;}
 if(maps){fixEquip();equipped();placeBike('world');renderMaps();return;}
 if(vs){$('ltitle').hidden=true;$('bZoom').hidden=true;SR.zoomOn=false;SR.focusObj=null;fixEquip();equipped();placeBike('show');PB.rider.visible=true;for(const h of PB.heads)h.visible=false;renderVsPanel();return;}
 const k=tab==='bikes'?'bike':'rider',list=lobbyList(),it=list[LB.i];LB.armed=false;clearTimeout(LB.armTO);$('lbot').classList.toggle('rider',k==='rider');
 const own=owns(k,it.id);
 if(own){if(k==='bike')EQ.bike=it.id;else EQ.rider=it.id;saveEQ();}
 const stars=list.length>1?Math.min(5,1+Math.floor(LB.i*4/(list.length-1))):5;$('sTier').textContent='★'.repeat(stars)+'☆'.repeat(5-stars);$('sTier').setAttribute('aria-label',stars+' of 5 stars');
 $('sName').textContent=it.name;$('sKind').textContent=(it.kind||'Rider')+' · '+(LB.i+1)+' of '+list.length;
 const pt=$('sPrice');pt.className='ptag'+(own?' own':'');if(own)pt.textContent='Yours';else if(it.price)pt.innerHTML=COIN_SVG+fmt(it.price);else pt.textContent='Free';
 if(k==='bike'){$('sStats').innerHTML=bar('Top speed',it.top/88,Math.round(it.top*3.6)+' km/h')+bar('Pickup',it.acc/15,Math.round(it.acc/15*100))+bar('Handling',it.grip/15.5,Math.round(it.grip/15.5*100))+bar('Nitro',it.tank/1.6,Math.round(it.tank/1.6*100));
  swatches($('sSw1'),'Paint',it.paints,EQ.paint[it.id]||0,i=>{EQ.paint[it.id]=i;saveEQ();renderLobby();});$('sSw2').textContent='';buildPlayer(it.id,EQ.rider);}
 else{$('sStats').textContent='';const p=document.createElement('p');p.className='sdesc';p.textContent=RIDER_TXT[it.id]||'';$('sStats').append(p);
  const sc=EQ.suit[it.id]||{s:0,h:0};
  if(it.noColors){$('sSw1').textContent='';$('sSw2').textContent='';buildPlayer(EQ.bike,it.id);}else{
  swatches($('sSw1'),'Suit',it.suits,sc.s,i=>{EQ.suit[it.id]=Object.assign({s:0,h:0},EQ.suit[it.id],{s:i});saveEQ();renderLobby();});
  swatches($('sSw2'),'Helmet',it.helms,sc.h,i=>{EQ.suit[it.id]=Object.assign({s:0,h:0},EQ.suit[it.id],{h:i});saveEQ();renderLobby();});buildPlayer(EQ.bike,it.id);}}
 placeBike('show');PB.rider.visible=k==='rider';for(const h of PB.heads)h.visible=false;
 SR.focusObj=k==='rider'?PB.rider.userData.head:null;$('bZoom').hidden=k!=='rider';if(k!=='rider')SR.zoomOn=false;$('bZoom').setAttribute('aria-pressed',SR.zoomOn);
 const b=$('bShopAct'),msg=$('sMsg');msg.textContent='';msg.classList.remove('err');b.disabled=false;b.hidden=own;
 if(!own){if(myCoins()>=it.price){b.innerHTML=COIN_SVG+'Buy · '+fmt(it.price);}else{b.textContent='Need '+fmt(it.price-myCoins())+' more';b.disabled=true;}
  }
 $('playSub').textContent=own?'':'with '+(k==='bike'?BK(EQ.bike).name:RD(EQ.rider).name);}
function lobbyStep(dir){if(LB.tab==='maps'||LB.tab==='versus')return;const n=lobbyList().length;LB.i=(LB.i+dir+n)%n;renderLobby();initAudio();tone(400,520,.06,.08,'triangle');}
async function shopAct(){const k=LB.tab==='bikes'?'bike':'rider',it=lobbyList()[LB.i],b=$('bShopAct');
 if(owns(k,it.id))return;
 if(!LB.armed){LB.armed=true;b.textContent='Tap again to buy';clearTimeout(LB.armTO);LB.armTO=setTimeout(()=>{if(LB.armed&&state==='lobby')renderLobby();},3000);return;}
 LB.armed=false;clearTimeout(LB.armTO);b.disabled=true;b.textContent='Buying…';
 const res=await buyItem(k,it);
 if(res.ok){if(k==='bike')EQ.bike=it.id;else EQ.rider=it.id;saveEQ();renderLobby();$('sMsg').textContent=it.name+' is yours!';initAudio();tone(520,1250,.25,.25,'triangle');setTimeout(()=>tone(780,1560,.25,.2,'triangle'),120);}
 else{renderLobby();$('sMsg').textContent=res.why;$('sMsg').classList.add('err');}}
async function buyItem(kind,it){
 if(signedIn()){const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',NET.user.uid),key=kind==='bike'?'bikes':'riders';
  try{const res=await F.runTransaction(NET.fb.db,async tx=>{const s=await tx.get(ref);const d=s.data();const lst=d[key]||[];
    if(lst.includes(it.id))return{d,upd:{}};if((d.coins||0)<it.price)throw{code:'coins'};
    const upd={coins:d.coins-it.price,[key]:lst.concat([it.id]),buy:it.id,updated:F.serverTimestamp()};tx.update(ref,upd);return{d,upd};});
   NET.me=Object.assign({},res.d,res.upd);delete NET.me.updated;return{ok:true};}
  catch(e){return{ok:false,why:e&&e.code==='coins'?'Not enough coins.':errText(e)};}}
 if(GUEST.coins<it.price)return{ok:false,why:'Not enough coins.'};
 GUEST.coins-=it.price;GUEST[kind==='bike'?'bikes':'riders'].push(it.id);saveGuest();return{ok:true};}
function renderMaps(){const mc=$('mapCards');mc.textContent='';
 Object.keys(MAPS).forEach(id=>{const m=MAPS[id];const b=document.createElement('button');b.className='mcard'+(EQ.map===id?' on':'');b.setAttribute('aria-pressed',EQ.map===id);
  const th=document.createElement('span');th.className='mth';th.style.background=m.thumb;const nm=document.createElement('span');nm.textContent=m.name;b.append(th,nm);
  b.onclick=()=>{EQ.map=id;saveEQ();W.setMap(id);renderMaps();};mc.append(b);});
 segSync();}
function play(){if(LB.tab==='versus'){quickRace();return;}if(LB.tab==='bikes'){const it=BIKES[LB.i];if(it&&owns('bike',it.id))EQ.bike=it.id;}
 if(LB.tab==='riders'){const it=RIDERS[LB.i];if(it&&owns('rider',it.id))EQ.rider=it.id;}saveEQ();startRide();}

/* ---------- settings ---------- */
const SET={tab:'controls',back:'lobby'};
const STEER_HELP={buttons:'Hold ◀ ▶ to steer. Brake is on the left, Speed on the right.',tilt:'Turn the phone like a steering wheel. Hold it the way you like and tap Set center.',sides:'Hold the left or right half of the screen to steer.',drag:'Put a finger on the screen and slide it left or right.'};
const CAM_HELP={chase:'Behind the bike',close:'Low and close, feels faster',far:'High and far, see more traffic',helmet:'Through the rider’s eyes',top:'From above, like a map'};
const Q_HELP={low:'Fastest. No shadows, for older phones.',medium:'Good looks, smooth on most phones.',high:'Soft shadows and sharpest picture.'};
function openSettings(tab,back){SET.back=back||'lobby';SET.tab=tab||SET.tab;show('setOv');renderSettings();if(CTL.steer==='tilt')tiltStart().then(renderSettings);}
function closeSettings(){applyCTL();if(SET.back==='pause')show('pauseOv');else openLobby(LB.tab,true);}
function segSync(){document.querySelectorAll('.seg').forEach(sg=>{let val;
  if(sg.dataset.c)val=String(CTL[sg.dataset.c]);else if(sg.dataset.e)val=String(EQ[sg.dataset.e]);else if(sg.dataset.x==='sound')val=muted?'off':'on';else if(sg.dataset.x==='safe')val=W.safe?'on':'off';else return;
  sg.querySelectorAll('button').forEach(bt=>{const on=bt.dataset.v===val;bt.classList.toggle('on',on);bt.setAttribute('aria-pressed',on);});});}
function renderSettings(){document.querySelectorAll('.stabs button').forEach(b=>{const on=b.dataset.st===SET.tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});
 document.querySelectorAll('.spane').forEach(p=>p.hidden=p.dataset.sp!==SET.tab);segSync();
 $('tiltRow').hidden=CTL.steer!=='tilt';$('fullRow').hidden=!coarse||WEBVIEW;const h=$('steerHelp');let txt=STEER_HELP[CTL.steer],warn=false;
 if(CTL.steer==='tilt'){if(TILT.denied){txt='Motion access is blocked, so tilt cannot work. Allow motion access for this site in your browser settings, then reopen the game.';warn=true;}
  else if(TILT.on&&!TILT.ok&&performance.now()-TILT.t0>1500){txt='No tilt sensor answered. Tilt needs a phone; until then the game uses buttons.';warn=true;}}
 h.textContent=txt;h.classList.toggle('warn',warn);$('camHelp').textContent=CAM_HELP[CTL.cam]||'';$('qHelp').textContent=Q_HELP[EQ.q]||'';
 renderProfile();}
document.querySelectorAll('.stabs button').forEach(b=>b.addEventListener('click',()=>{SET.tab=b.dataset.st;renderSettings();if(SET.tab==='profile'&&signedIn())refreshRank();}));
document.querySelectorAll('.seg button').forEach(bt=>bt.addEventListener('click',()=>{const sg=bt.parentElement,v=bt.dataset.v;
 if(sg.dataset.c){const k=sg.dataset.c;CTL[k]=v;saveCTL();applyCTL();if(k==='steer'&&v==='tilt'){TILT.fell=false;tiltStart().then(renderSettings);}}
 else if(sg.dataset.e){const k=sg.dataset.e;if(k==='rain')EQ.rain=v==='auto'?'auto':v==='true';else EQ[k]=v;saveEQ();
  if(k==='q'){W.setQuality(v);resize();built='';if(state==='lobby'&&LB.tab!=='maps')renderLobby();else equipped();cars.forEach(c=>c.blob.visible=!W.shadows);}else rollAtmos();}
 else if(sg.dataset.x==='sound')setMute(v==='off');
 else if(sg.dataset.x==='safe')setSafe(v==='on');
 if(!$('setOv').hidden)renderSettings();else segSync();}));
$('bDiag').addEventListener('click',()=>showDiag('Device info'));
$('bCenter').addEventListener('click',e=>{CTL.center=TILT.val;saveCTL();const b=e.currentTarget;b.textContent='Center set ✓';setTimeout(()=>b.textContent='Set center',1400);});

/* ---------- online: Firebase with Google sign-in ---------- */
const NET={mode:'loading',why:'',fb:null,user:null,me:null,err:'',rank:null};
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
let lbBack='lobby';
function cleanName(s){return String(s||'').replace(/[<>\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,16);}
const AVC=['#7243c4','#2f7de1','#27a884','#c9283e','#f08a24','#b8407a','#3a6fd0'];
const avCol=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return AVC[h%AVC.length];};
function errText(e){const c=(e&&e.code)||'';
 if(c.includes('popup-closed-by-user')||c.includes('cancelled-popup-request'))return'Sign-in was closed before it finished.';
 if(c.includes('popup-blocked'))return'The browser blocked the Google window. Allow pop-ups for this site and try again.';
 if(c.includes('unauthorized-domain'))return'This website is not allowed yet. Add it in Firebase › Authentication › Settings › Authorized domains.';
 if(c.includes('operation-not-allowed'))return'Google sign-in is turned off. Turn on Google in Firebase › Authentication › Sign-in method.';
 if(c.includes('operation-not-supported')||c.includes('web-storage-unsupported'))return'Sign-in does not work in this app window. Open the game link in Chrome or Safari.';
 if(c.includes('account-exists-with-different-credential'))return'This email already has an account from the old version.';
 if(c.includes('too-many-requests'))return'Too many tries. Wait a minute and try again.';
 if(c.includes('network')||c.includes('unavailable'))return'No internet connection.';
 if(c.includes('permission-denied'))return'The server refused this. The Firestore rules need updating.';
 return'Something went wrong. Try again.';}
async function netInit(){const cfg=window.HR_FIREBASE;
 if(!cfg||!cfg.apiKey||/PASTE/i.test(cfg.apiKey)){NET.mode='off';NET.why='setup';renderAcct();return;}
 if(NET.fb)return;NET.mode='loading';renderAcct();
 try{const [A,U,F]=await Promise.all([import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
  const app=A.initializeApp(cfg);NET.app=app;NET.fb={U,F,auth:U.getAuth(app),db:F.getFirestore(app)};NET.col=F.collection(NET.fb.db,'hr_players');
  NET.mode='ready';U.onAuthStateChanged(NET.fb.auth,u=>onAuth(u));}
 catch(e){NET.fb=null;NET.mode='off';NET.why='net';renderAcct();}}
function importGuest(){const ok=id=>BIKES.some(b=>b.id===id)||RIDERS.some(r=>r.id===id);
 const uniq=(arr,base,isB)=>{const out=[base];for(const id of arr||[])if(ok(id)&&!out.includes(id)&&(isB?BIKES:RIDERS).some(x=>x.id===id))out.push(id);return out.slice(0,20);};
 return{coins:Math.max(0,Math.min(IMPORT_MAX,Math.floor(Number(GUEST.coins)||0))),bikes:uniq(GUEST.bikes,'scout',true),riders:['rafi']};}/* the server rules still expect the old starter rider in the list */
async function onAuth(u){NET.user=u;NET.me=null;NET.err='';NET.rank=null;
 if(!u){NET.mode='ready';fixEquip();renderAcct();return;}
 NET.mode='loading';renderAcct();
 try{const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',u.uid);let snap=await F.getDoc(ref);
  if(!snap.exists()){const g=importGuest(),fall='Rider '+u.uid.slice(0,4);let nm=cleanName(u.displayName);if(nm.length<3)nm=fall;
   const doc=n=>({name:n,pid:u.uid.slice(0,8).toUpperCase(),best:0,bike:'',rides:0,dist:0,top:0,nears:0,coins:g.coins,bikes:g.bikes,riders:g.riders,buy:'',created:F.serverTimestamp(),updated:F.serverTimestamp()});
   try{await F.setDoc(ref,doc(nm));}catch(e){if(nm===fall)throw e;await F.setDoc(ref,doc(fall));}
   GUEST.coins=0;GUEST.bikes=['scout'];GUEST.riders=['rafi'];saveGuest();snap=await F.getDoc(ref);}
  else if(snap.data().coins===undefined){await F.updateDoc(ref,{coins:START_COINS,bikes:['scout'],riders:['rafi'],buy:'',updated:F.serverTimestamp()});snap=await F.getDoc(ref);}
  NET.me=snap.data();NET.mode='online';}
 catch(e){NET.mode='ready';NET.err=errText(e);}
 fixEquip();renderAcct();if(signedIn())refreshRank();}
async function googleSignIn(){const m=$('gMsg'),b=$('bGoogle');m.classList.remove('err');
 if(NET.user&&!NET.me){m.textContent='Loading your profile…';onAuth(NET.user);return;}
 if(!NET.fb){if(NET.mode==='off'&&NET.why==='setup'){m.textContent='Online play is not set up yet (config.js is empty).';m.classList.add('err');return;}
  m.textContent='Connecting… tap the button again in a moment.';netInit();return;}
 const U=NET.fb.U,p=new U.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
 b.disabled=true;m.textContent='Opening Google…';
 try{await U.signInWithPopup(NET.fb.auth,p);m.textContent='Loading your profile…';}
 catch(e){m.textContent=errText(e);m.classList.add('err');}
 b.disabled=false;}
async function saveRide(r){const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',NET.user.uid);
 try{const res=await F.runTransaction(NET.fb.db,async tx=>{const s=await tx.get(ref);const d=s.data();const nb=r.score>(d.best||0);
   const upd={rides:(d.rides||0)+1,dist:(d.dist||0)+r.dist,nears:(d.nears||0)+r.nears,top:Math.max(d.top||0,r.top),coins:(d.coins||0)+r.coins,updated:F.serverTimestamp()};
   if(nb){upd.best=r.score;upd.bike=r.bike;}tx.update(ref,upd);return{d,upd,nb};});
  NET.me=Object.assign({},res.d,res.upd);delete NET.me.updated;const rank=await myRank();NET.rank=rank;
  return{ok:true,newBest:res.nb,rank};}
 catch(e){return{ok:false,why:errText(e)};}}
async function myRank(){try{const F=NET.fb.F;const c=await F.getCountFromServer(F.query(NET.col,F.where('best','>',Number(NET.me.best)||0)));return c.data().count+1;}catch(e){return null;}}
function refreshRank(){if(!signedIn()||!(Number(NET.me.best)>0))return;myRank().then(r=>{NET.rank=r;if(!$('setOv').hidden)renderProfile();});}
function renderChip(){const on=signedIn();const nm=on?String(NET.me.name||'Rider'):'Guest rider';
 $('mName').textContent=nm;$('mSub').textContent=on?'ID '+NET.me.pid+' · Best '+fmt(NET.me.best):(NET.mode==='loading'&&NET.user?'Signing in…':'Tap to sign in');
 $('mAv').textContent=nm.charAt(0).toUpperCase()||'R';$('mAv').style.background=on?avCol(NET.user.uid):'#5a4a66';}
function renderProfile(){const on=signedIn(),m=NET.me;
 $('pGuest').hidden=on;$('pUser').hidden=!on;$('pIdRow').hidden=!on;
 const nm=on?String(m.name||'Rider'):'Guest rider';$('pName').textContent=nm;$('pAv').textContent=nm.charAt(0).toUpperCase()||'R';$('pAv').style.background=on?avCol(NET.user.uid):'#5a4a66';
 $('pMail').textContent=on?String(NET.user.email||''):'Playing as a guest on this phone';
 if(on){$('pId').textContent=String(m.pid||'');$('pBest').textContent=fmt(m.best);$('pRides').textContent=fmt(m.rides);$('pDist').textContent=((Number(m.dist)||0)/1000).toFixed(1)+' km';$('pCoins').textContent=fmt(m.coins);
  $('pGarage').textContent=(m.bikes||[]).length+'/'+BIKES.length+' · '+(m.riders||[]).length+'/'+RIDERS.length;$('pRank').textContent=Number(m.best)>0?(NET.rank?'#'+fmt(NET.rank):'…'):'—';return;}
 const b=$('bGoogle'),g=$('gMsg');b.disabled=NET.mode==='loading'&&!!NET.user;
 if(IN_APP&&!g.textContent){g.textContent='Google sign-in does not work inside Facebook, Messenger or Instagram. Open the game link in Chrome or Safari first.';g.classList.add('err');return;}
 b.lastChild.textContent=NET.user&&!NET.me&&NET.mode!=='loading'?'Try again':'Sign in with Google';
 if(NET.mode==='loading'&&NET.user){g.textContent='Loading your profile…';g.classList.remove('err');}
 else if(NET.err){g.textContent=NET.err;g.classList.add('err');}
 else if(NET.mode==='off'){g.textContent=NET.why==='setup'?'Online play is not set up yet (config.js is empty).':'No internet right now. You can still ride as a guest.';g.classList.toggle('err',NET.why==='setup');}
 else if(g.textContent==='Loading your profile…'||g.textContent.startsWith('No internet')||g.textContent.startsWith('Online play'))g.textContent='';}
function renderAcct(){renderChip();coinText();if(!$('setOv').hidden)renderProfile();if(state==='lobby'&&!$('lobbyOv').hidden)renderLobby();}
function lbRow(r,me){const li=document.createElement('li');if(r.rank<=3)li.className='r'+r.rank;if(me)li.classList.add('me');
 const rk=document.createElement('span');rk.className='rk';rk.textContent=r.rank;
 const nm=document.createElement('span');nm.className='nm';const b=document.createElement('b');b.textContent=String(r.name||'Rider')+(me?' (you)':'');
 const sm=document.createElement('small');const bike=BIKES.some(x=>x.name===r.bike)?' · '+r.bike:'';sm.textContent='ID '+String(r.pid||'')+bike;nm.append(b,sm);
 const sc=document.createElement('span');sc.className='sc';sc.textContent=fmt(r.best);li.append(rk,nm,sc);return li;}
function lbNote(txt){const ol=$('lbList');ol.textContent='';const li=document.createElement('li');li.className='note';li.textContent=txt;ol.append(li);}
async function loadLB(){$('lbMine').textContent='';
 if(!NET.fb){if(NET.mode==='off'&&NET.why==='setup'){lbNote('Online play is not set up yet.');return;}lbNote('Connecting…');await netInit();if(!NET.fb){lbNote('Could not reach the server. Check your internet and tap Refresh.');return;}}
 lbNote('Loading the leaderboard…');
 try{const F=NET.fb.F;const qs=await F.getDocs(F.query(NET.col,F.where('best','>',0),F.orderBy('best','desc'),F.limit(50)));
  const ol=$('lbList');ol.textContent='';let i=0,mine=0;const uid=NET.user&&NET.user.uid;
  qs.forEach(s=>{i++;const me=s.id===uid;if(me)mine=i;ol.append(lbRow(Object.assign({rank:i},s.data()),me));});
  if(!i)lbNote('No scores yet. Finish a ride to be the first on the board!');
  if(!signedIn()){$('lbMine').textContent='Sign in with Google in Settings › Profile to get on the board.';return;}
  const best=Number(NET.me.best)||0;
  if(mine)$('lbMine').textContent='You are #'+mine+' in the world';
  else if(best<=0)$('lbMine').textContent='Finish a ride to get on the board.';
  else{$('lbMine').textContent='Your best '+fmt(best)+' · finding your rank…';const r=await myRank();$('lbMine').textContent='Your best '+fmt(best)+(r?' · world rank #'+fmt(r):'');}}
 catch(e){lbNote('Could not load the leaderboard. '+errText(e));}}
function openLB(back){lbBack=back;show('lbOv');loadLB();}

$('bGoogle').addEventListener('click',googleSignIn);
$('bChip').addEventListener('click',()=>openSettings('profile','lobby'));
$('bLB').addEventListener('click',()=>openLB('lobby'));
$('bOverLB').addEventListener('click',()=>openLB('over'));
$('bLBBack').addEventListener('click',()=>{if(lbBack==='over')show('overOv');else openLobby(LB.tab,true);});
$('bLBRefresh').addEventListener('click',loadLB);
$('bSignOut').addEventListener('click',async e=>{const b=e.currentTarget;b.disabled=true;try{await NET.fb.U.signOut(NET.fb.auth);}catch(_){}b.disabled=false;});
$('bCopyId').addEventListener('click',e=>{const b=e.currentTarget;const id=$('pId').textContent;const done=()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1400);};
 try{navigator.clipboard.writeText(id).then(done,()=>{b.textContent='ID '+id;});}catch(_){b.textContent='ID '+id;}});
$('bEditName').addEventListener('click',()=>{if(!signedIn())return;$('iNewName').value=String(NET.me.name||'');$('nameMsg').textContent='';show('nameOv');});
$('bNameCancel').addEventListener('click',()=>openSettings('profile',SET.back));
$('nameForm').addEventListener('submit',async e=>{e.preventDefault();const nm=cleanName($('iNewName').value),msg=$('nameMsg');
 if(nm.length<3){msg.textContent='Player name needs 3 to 16 letters.';msg.classList.add('err');return;}
 $('bSaveName').disabled=true;msg.textContent='Saving…';msg.classList.remove('err');
 try{const F=NET.fb.F;await F.updateDoc(F.doc(NET.fb.db,'hr_players',NET.user.uid),{name:nm,updated:F.serverTimestamp()});NET.me.name=nm;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();openSettings('profile',SET.back);}
 catch(err){msg.textContent=errText(err);msg.classList.add('err');}
 $('bSaveName').disabled=false;});
let installEv=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;$('bInstall').hidden=false;});
$('bInstall').addEventListener('click',async()=>{if(!installEv)return;installEv.prompt();try{await installEv.userChoice;}catch(e){}installEv=null;$('bInstall').hidden=true;});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});


/* ---------- versus: a 1 vs 1 online race (Firebase Realtime Database) ---------- */
const RACE_LEN=6000,WIN_BONUS=250,LOSE_BONUS=50;
const VS={on:false,phase:'',code:'',host:false,quick:false,opp:null,start:0,seed:0,len:RACE_LEN,map:'city',tm:'day',rn:false,off:0,subs:[],sendT:0,myFin:0,oppFinAt:0,oppD:0,hits:0,winner:'',done:false,gone:false,coins:0,starting:false,mmT:0,waitT:0};
let RT=null;
const raceLen=()=>Number(window.__hrRaceLen)||RACE_LEN;
const sNow=()=>Date.now()+VS.off;
const rref=p=>RT.D.ref(RT.db,p);
const roomPath=()=>'hr_rooms/'+VS.code;
const myPath=()=>roomPath()+'/p/'+NET.user.uid;
const withTO=(pr,ms)=>Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej({code:'timeout'}),ms))]);
const fmtT=ms=>{if(!(ms>0))return'—';const s=ms/1000,m=Math.floor(s/60);return m+':'+(s-m*60).toFixed(1).padStart(4,'0');};
async function rtInit(){if(RT)return RT;if(!NET.fb)await netInit();if(!NET.fb)throw{code:'network'};
 const D=await import(FB+'firebase-database.js');const cfg=window.HR_FIREBASE;
 const db=D.getDatabase(NET.app,cfg.databaseURL||('https://'+cfg.projectId+'-default-rtdb.firebaseio.com'));
 RT={D,db};D.onValue(D.ref(db,'.info/serverTimeOffset'),sn=>{VS.off=Number(sn.val())||0;});return RT;}
function vsSub(f){VS.subs.push(f);}
function vsUnsub(){VS.subs.forEach(f=>{try{f();}catch(e){}});VS.subs=[];}
function vsErrText(e){const c=(e&&e.code)||'';
 return{noroom:'No race room with that code.',started:'That race has already started.',full:'That room already has two riders.',own:'That is your own room code.',busy:'Could not make a room. Try again.',
  timeout:'Could not reach the race server. Check your internet. (Owner: make sure the Realtime Database is created.)'}[c]||(String(c).includes('permission')||String(c).includes('PERMISSION')?'The race server refused this. The Realtime Database rules need updating.':errText(e));}
function myCard(){const sc=EQ.suit[EQ.rider]||{s:0,h:0};return{n:String(NET.me.name||'Rider'),pid:String(NET.me.pid||''),b:EQ.bike,r:EQ.rider,pc:EQ.paint[EQ.bike]||0,s:sc.s||0,h:sc.h||0,d:0,x:0,v:0,fin:0,left:false};}
async function vsReady(){const m=$('vsMsg');m.classList.remove('err');
 if(!signedIn()){m.textContent='Sign in with Google to race other riders.';return false;}
 if(VS.on)return false;
 Object.assign(VS,{on:true,phase:'wait',code:'',host:false,quick:false,opp:null,starting:false,done:false,gone:false,winner:'',myFin:0,oppFinAt:0,hits:0,coins:0});
 try{await withTO(rtInit(),15000);return true;}catch(e){VS.on=false;VS.phase='';m.textContent=vsErrText(e);m.classList.add('err');return false;}}
function vsOpenWait(title){show('vsOv');$('vsTitle').textContent=title;$('vsCodeBox').hidden=true;$('vsWaitMsg').textContent='';$('vsWaitMsg').classList.remove('err');
 const n=String(NET.me.name||'Rider');$('vsN1').textContent=n+' (you)';$('vsAv1').textContent=n.charAt(0).toUpperCase();$('vsAv1').style.background=avCol(NET.user.uid);$('vsB1').textContent=BK(EQ.bike).name;
 $('vsN2').textContent='Waiting…';$('vsAv2').textContent='?';$('vsAv2').style.background='#5a4a66';$('vsB2').textContent='';}
function vsFail(e){const m=$('vsWaitMsg');m.textContent=vsErrText(e);m.classList.add('err');$('vsTitle').textContent='Could not start the race';VS.phase='error';}
function renderVsWait(){const o=VS.opp;if(o&&o.n&&!o.left){$('vsN2').textContent=o.n;$('vsAv2').textContent=o.n.charAt(0).toUpperCase();$('vsAv2').style.background=avCol(o.uid||o.n);$('vsB2').textContent=BK(o.b).name;
  $('vsTitle').textContent='Get ready!';$('vsCodeBox').hidden=true;$('vsWaitMsg').textContent='The race starts in a moment…';$('vsWaitMsg').classList.remove('err');}
 else{$('vsN2').textContent='Waiting…';$('vsAv2').textContent='?';$('vsAv2').style.background='#5a4a66';$('vsB2').textContent='';}}
async function newRoom(){const D=RT.D;
 for(let i=0;i<8;i++){const code=String(10000+Math.floor(Math.random()*90000));const old=(await withTO(D.get(rref('hr_rooms/'+code)),15000)).val();
  if(old&&old.created&&sNow()-old.created<3600000)continue;
  const tm=['day','sunset','night'].includes(EQ.time)?EQ.time:['day','sunset','night'][Math.floor(Math.random()*3)];const rn=EQ.rain==='auto'?Math.random()<.3:EQ.rain===true;
  await D.set(rref('hr_rooms/'+code),{host:NET.user.uid,created:D.serverTimestamp(),state:'wait',len:raceLen(),seed:1+Math.floor(Math.random()*2e9),map:EQ.map,tm,rn,p:{[NET.user.uid]:myCard()}});
  D.onDisconnect(rref('hr_rooms/'+code+'/p/'+NET.user.uid+'/left')).set(true);return code;}
 throw{code:'busy'};}
function watchRoom(){vsUnsub();vsSub(RT.D.onValue(rref(roomPath()),sn=>onRoom(sn.val())));}
function onRoom(R){if(!VS.on||VS.phase!=='wait')return;
 if(!R){vsFail({code:'noroom'});$('vsTitle').textContent='The room was closed';return;}
 const oppUid=VS.host?R.g:R.host,op=oppUid&&R.p&&R.p[oppUid];
 if(op){VS.opp=Object.assign({uid:oppUid},op);
  if(op.left){if(VS.host){RT.D.update(rref(roomPath()),{g:null,['p/'+oppUid]:null});VS.opp=null;renderVsWait();$('vsTitle').textContent=VS.quick?'Finding a rider…':'Waiting for your friend';if(!VS.quick)$('vsCodeBox').hidden=false;}
   else{vsFail({code:'noroom'});$('vsTitle').textContent='The other rider left';}return;}}
 else VS.opp=null;
 renderVsWait();
 if(VS.host&&op&&op.n&&R.state==='wait'&&!VS.starting){VS.starting=true;clearInterval(VS.mmT);if(VS.quick)RT.D.onDisconnect(rref('hr_mm/wait')).cancel().catch(()=>{});
  RT.D.update(rref(roomPath()),{state:'go',start:Math.round(sNow()+5500)});}
 if(R.state==='go'&&R.start&&op)beginRace(R);}
async function joinRoom(code,quick){const D=RT.D,me=NET.user.uid;const R=(await withTO(D.get(rref('hr_rooms/'+code)),15000)).val();
 if(!R||!R.host||(R.created&&sNow()-R.created>3600000))throw{code:'noroom'};if(R.host===me)throw{code:'own'};if(R.state!=='wait')throw{code:'started'};
 const tr=await D.runTransaction(rref('hr_rooms/'+code+'/g'),cur=>(!cur||cur===me)?me:undefined);if(!tr.committed)throw{code:'full'};
 await D.set(rref('hr_rooms/'+code+'/p/'+me),myCard());D.onDisconnect(rref('hr_rooms/'+code+'/p/'+me+'/left')).set(true);
 VS.code=code;VS.host=false;VS.quick=!!quick;watchRoom();}
async function quickRace(){if(!(await vsReady()))return;VS.quick=true;vsOpenWait('Finding a rider…');
 try{const code=await newRoom();if(!VS.on){RT.D.remove(rref('hr_rooms/'+code));return;}VS.code=code;VS.host=true;const me=NET.user.uid;let taken=null;
  await RT.D.runTransaction(rref('hr_mm/wait'),cur=>{taken=null;if(cur&&cur.uid&&cur.uid!==me&&cur.code&&sNow()-(cur.t||0)<40000){taken=cur;return null;}return{code,uid:me,t:sNow()};});
  if(!VS.on)return;
  if(taken){await RT.D.remove(rref('hr_rooms/'+code));VS.code='';VS.host=false;try{await joinRoom(taken.code,true);}catch(e){VS.on=false;VS.phase='';return quickRace();}return;}
  RT.D.onDisconnect(rref('hr_mm/wait')).remove();watchRoom();VS.waitT=performance.now();
  VS.mmT=setInterval(()=>{if(!VS.on||VS.phase!=='wait'||!VS.host){clearInterval(VS.mmT);return;}
   RT.D.runTransaction(rref('hr_mm/wait'),cur=>(!cur||cur.uid===me)?{code,uid:me,t:sNow()}:undefined).catch(()=>{});
   if(performance.now()-VS.waitT>45000&&!VS.opp){$('vsWaitMsg').textContent='No other rider is searching right now. Keep waiting, or create a room and send the code to a friend.';}},15000);}
 catch(e){vsFail(e);}}
async function createRoom(){if(!(await vsReady()))return;vsOpenWait('Waiting for your friend');
 try{VS.code=await newRoom();VS.host=true;if(!VS.on)return;$('vsCode').textContent=VS.code;$('vsCodeBox').hidden=false;$('vsWaitMsg').textContent='Send this code to your friend. They tap Versus › Join with code.';watchRoom();}
 catch(e){vsFail(e);}}
async function joinByCode(code){if(!(await vsReady()))return false;vsOpenWait('Joining the race…');
 try{await joinRoom(code,false);$('vsTitle').textContent='Waiting for the start';return true;}catch(e){vsFail(e);return false;}}
function vsLeave(){if(!VS.on)return;clearInterval(VS.mmT);const D=RT&&RT.D;
 if(D&&VS.code&&NET.user){const me=NET.user.uid;
  if(VS.phase==='wait'&&VS.host)D.remove(rref(roomPath())).catch(()=>{});
  else if(!VS.done)D.update(rref(myPath()),{left:true}).catch(()=>{});
  D.onDisconnect(rref(myPath()+'/left')).cancel().catch(()=>{});
  if(VS.quick&&VS.host&&VS.phase==='wait'){D.runTransaction(rref('hr_mm/wait'),cur=>cur&&cur.uid===me?null:undefined).catch(()=>{});D.onDisconnect(rref('hr_mm/wait')).cancel().catch(()=>{});}}
 vsUnsub();VS.on=false;VS.phase='';OPP.root.visible=false;GAN.start.visible=GAN.finish.visible=false;$('raceBar').hidden=true;
 if(W.map!==EQ.map)W.setMap(EQ.map);rollAtmos();}
function beginRace(R){VS.phase='race';Object.assign(VS,{start:R.start,seed:R.seed,len:R.len||RACE_LEN,map:MAPS[R.map]?R.map:'city',tm:R.tm||'day',rn:!!R.rn,myFin:0,oppFinAt:0,hits:0,winner:'',done:false,gone:false,sendT:0});
 vsUnsub();const D=RT.D,o=VS.opp;o.d=0;o.v=0;o.fin=0;o.left=false;o.at=performance.now();o.x=VS.host?1.75:-1.75;OPP.x=o.x;
 vsSub(D.onValue(rref(roomPath()+'/p/'+o.uid),sn=>{const v=sn.val();if(!v||!VS.on)return;o.d=Number(v.d)||0;o.x=Number(v.x)||0;o.v=Number(v.v)||0;o.at=performance.now();
  if(v.fin&&!o.fin){o.fin=Number(v.fin);if(o.fin>0){VS.oppFinAt=performance.now();if(state==='play')popup(o.n+' finished!');}updateVsRes();}
  if(v.left&&!o.left){o.left=true;oppLeft();}}));
 vsSub(D.onValue(rref(roomPath()+'/winner'),sn=>{VS.winner=sn.val()||VS.winner;updateVsRes();}));
 buildOpp(o);if(W.map!==VS.map)W.setMap(VS.map);ATM.time=VS.tm;ATM.rain=VS.rn;W.setAtmos(VS.tm,VS.rn);
 startRide();}
function oppLeft(){if(VS.phase!=='race'||VS.done)return;popup(VS.opp.n+' left the race');
 if(!VS.myFin){VS.gone=true;RT.D.runTransaction(rref(roomPath()+'/winner'),cur=>cur?undefined:NET.user.uid).catch(()=>{});vsFinish(false,true);}}
async function vsFinish(dnf,early){if(VS.myFin||state==='fin')return;const t=Math.max(1,Math.round(sNow()-VS.start));VS.myFin=dnf?-1:t;state='fin';boost=false;for(const k in keys)keys[k]=false;clearDown();
 const D=RT.D,me=NET.user.uid;D.update(rref(myPath()),{d:Math.round(Math.min(dist,VS.len)),fin:dnf?-1:t,v:0}).catch(()=>{});
 if(!dnf&&!early){cdShow('Finish!');tone(660,1320,.4,.25,'triangle');setTimeout(()=>tone(990,1980,.4,.2,'triangle'),180);
  try{const r=await D.runTransaction(rref(roomPath()+'/winner'),cur=>cur?undefined:me);VS.winner=r.committed?me:(r.snapshot.val()||VS.winner);}catch(e){}}
 setTimeout(showVsRes,early?600:1700);}
function showVsRes(){if(VS.done||!VS.on)return;VS.done=true;hud.hidden=true;const me=NET.user.uid,win=VS.gone||(VS.winner===me&&VS.myFin>0);
 const run=Math.round(Math.min(dist,VS.len));VS.coins=Math.min(5000,Math.floor(run/20)+rideCoins*2+nears*3+(VS.gone?100:win?WIN_BONUS:LOSE_BONUS));
 {saveRide({score:0,dist:run,top:Math.round(topSpd*3.6),nears,bike:BK(EQ.bike).name,coins:VS.coins}).then(()=>coinText());}
 $('vrTop').textContent=Math.round(topSpd*3.6)+' km/h';$('vrHits').textContent=fmt(VS.hits);$('vrCoins').textContent='+'+fmt(VS.coins);
 updateVsRes();show('vsResOv');}
function updateVsRes(){if(!VS.done)return;const me=NET.user.uid,o=VS.opp,win=VS.gone||(VS.winner===me&&VS.myFin>0),lose=!VS.gone&&(VS.myFin<0||(VS.winner&&VS.winner!==me));
 $('vrTitle').textContent=win?'You win!':lose?'You lose':'Finished!';$('vrTitle').style.textShadow=win?'0 3px 0 #2fd6ff':'';
 $('vrTime').textContent=VS.myFin>0?fmtT(VS.myFin):'DNF';$('vrMe').textContent=VS.myFin>0?fmtT(VS.myFin):'Did not finish';$('vrOppL').textContent=o.n+'’s time';
 $('vrOpp').textContent=o.fin>0?fmtT(o.fin):o.left?'Left':o.fin<0?'Did not finish':'Still racing…';
 $('vrSub').textContent=VS.gone?o.n+' left the race':win?(o.fin>0?'You beat '+o.n+' by '+((o.fin-VS.myFin)/1000).toFixed(1)+' s':'You beat '+o.n+' to the finish line'):lose?(o.fin>0&&VS.myFin>0?o.n+' was faster by '+((VS.myFin-o.fin)/1000).toFixed(1)+' s':o.n+' reached the finish line first'):'Waiting for '+o.n+'…';}
/* the rival bike: see-through, with a name tag; no collisions with it */
const OPP={root:new THREE.Group(),lean:new THREE.Group(),P:null,tag:null,x:0};OPP.root.add(OPP.lean);OPP.root.visible=false;scene.add(OPP.root);
function buildOpp(o){if(OPP.P){OPP.lean.remove(OPP.P.group);disposeG(OPP.P.group);}
 const b=BK(o.b),r=RD(o.r),P=HRM.buildBike(b.id,b.paints[o.pc]||b.paints[0]);P.group.add(HRM.buildRider(r.id,P,r.suits[o.s]||r.suits[0],o.h in r.helms?r.helms[o.h]:r.helms[0]));
 P.group.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.7;m.castShadow=false;}});
 P.tails.forEach(q=>{const sp=new THREE.Sprite(tailGlow);sp.position.copy(q);sp.scale.set(.42,.42,1);P.group.add(sp);});OPP.P=P;OPP.lean.add(P.group);
 if(!OPP.tag){OPP.tag=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:false}));OPP.tag.scale.set(2.8,.7,1);OPP.tag.position.y=2.5;OPP.root.add(OPP.tag);}
 const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='rgba(14,30,44,.82)';x.beginPath();x.moveTo(64,10);x.arcTo(502,10,502,118,54);x.arcTo(502,118,10,118,54);x.arcTo(10,118,10,10,54);x.arcTo(10,10,502,10,54);x.fill();
 x.strokeStyle='#2fd6ff';x.lineWidth=6;x.stroke();x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='700 56px Barlow,Arial,sans-serif';let nm=String(o.n||'Rider');while(x.measureText(nm).width>440&&nm.length>3)nm=nm.slice(0,-1);x.fillText(nm,256,66);
 const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;if(OPP.tag.material.map)OPP.tag.material.map.dispose();OPP.tag.material.map=tx;OPP.tag.material.needsUpdate=true;}
/* start and finish arches */
function gantry(label,col){const g=new THREE.Group();const post=HRM.std(0x2b2433,{metalness:.6,roughness:.35});
 for(const sd of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.5,6.6,.5),post);p.position.set(sd*8.3,3.3,0);p.castShadow=true;g.add(p);}
 const c=document.createElement('canvas');c.width=1024;c.height=96;const x=c.getContext('2d');for(let i=0;i<64;i++)for(let j=0;j<6;j++){x.fillStyle=(i+j)%2?'#111':'#f4f4f4';x.fillRect(i*16,j*16,16,16);}
 x.fillStyle=col;x.fillRect(300,8,424,80);x.fillStyle='#fff';x.font='400 64px "Russo One",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(label,512,52);
 const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;const ban=new THREE.Mesh(new THREE.BoxGeometry(17.1,1.6,.3),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));ban.position.y=6.1;g.add(ban);
 const lc=document.createElement('canvas');lc.width=256;lc.height=32;const y=lc.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){y.fillStyle=(i+j)%2?'#111':'#f4f4f4';y.fillRect(i*16,j*16,16,16);}
 const lt=new THREE.CanvasTexture(lc);lt.encoding=THREE.sRGBEncoding;const ln=new THREE.Mesh(new THREE.PlaneGeometry(14,1.8),new THREE.MeshStandardMaterial({map:lt,roughness:.8,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
 ln.rotation.x=-Math.PI/2;ln.position.y=.05;ln.receiveShadow=true;g.add(ln);g.visible=false;scene.add(g);return g;}
const GAN={start:gantry('START','#ff6b35'),finish:gantry('FINISH','#2fd6ff')};
function vsFrame(dt){if(!VS.on||VS.phase!=='race')return;const o=VS.opp;
 if(state==='count'||state==='play'||state==='fin'){VS.sendT+=dt;if(VS.sendT>.25&&!VS.myFin){VS.sendT=0;RT.D.update(rref(myPath()),{d:Math.round(dist),x:Math.round(px*100)/100,v:Math.round(speed*10)/10}).catch(()=>{});}}
 if(state==='play'){if(dist>=VS.len)vsFinish(false);else if(VS.oppFinAt&&performance.now()-VS.oppFinAt>45000)vsFinish(true);}
 const od=o.fin>0?VS.len:o.left?o.d:o.d+(state==='count'?0:o.v*Math.min(1,(performance.now()-o.at)/1000));VS.oppD=od;
 const z=-(od-dist);OPP.x+=(o.x-OPP.x)*Math.min(1,dt*6);OPP.root.position.set(OPP.x,0,z);OPP.root.visible=!o.left&&z>-460&&z<14;
 if(OPP.P)for(const w of OPP.P.wheels)w.rotation.x-=(o.fin>0?0:o.v)*dt/OPP.P.R;OPP.lean.rotation.z+=(-(o.x-OPP.x)*.25-OPP.lean.rotation.z)*Math.min(1,dt*5);
 GAN.start.position.z=dist-10;GAN.start.visible=dist<200;GAN.finish.position.z=-(VS.len-dist);GAN.finish.visible=GAN.finish.position.z>-520&&GAN.finish.position.z<30;}
function vsHud(){if(!VS.on||VS.phase!=='race')return;const o=VS.opp,len=VS.len,me=Math.min(dist,len),op=Math.min(VS.oppD,len);
 const first=VS.myFin>0?VS.winner===NET.user.uid||!(o.fin>0):o.fin>0?false:me>=op;const rp=$('rPos');rp.textContent=first?'1st':'2nd';rp.classList.toggle('p2',!first);
 $('rMe').style.left=(me/len*100).toFixed(1)+'%';$('rOpp').style.left=(op/len*100).toFixed(1)+'%';
 $('rLeft').textContent=((len-me)/1000).toFixed(1)+' km to go';const gap=Math.round(me-op);$('rGap').textContent=o.left?o.n+' left':(gap>=0?'+':'−')+fmt(Math.abs(gap))+' m';
 hBest.textContent='Time '+fmtT(state==='count'?1:Math.max(1,sNow()-VS.start));}
function renderVsPanel(){const on=signedIn();$('vsActs').hidden=!on;$('vsGuest').hidden=on;const m=$('vsMsg');
 $('vsDesc').textContent='Race another rider to the finish line, '+(raceLen()/1000).toFixed(raceLen()%1000?1:0)+' km. Same road and traffic for both. Hitting a car never ends the race, it only slows you down. Winner gets '+WIN_BONUS+' bonus coins.';
 if(!on&&!m.textContent){m.textContent='Sign in with Google to race other riders.';}
 if(NET.mode==='off'){m.textContent=NET.why==='setup'?'Online play is not set up yet.':'No internet right now.';m.classList.add('err');}}

/* ---------- problem report: errors and blank screens are shown instead of hidden ---------- */
const VERSION='6.2';
const DIAG={errs:[],next:0,whites:0,el:null,progT:0,tried:[],sent:0,okSent:false};
function gpuInfo(){try{const gl=renderer.getContext();const ext=gl.getExtension('WEBGL_debug_renderer_info');
 return{gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),gl:renderer.capabilities.isWebGL2?'WebGL2':'WebGL1',vu:gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),tex:gl.getParameter(gl.MAX_TEXTURE_SIZE)};}catch(e){return{gpu:'?',gl:'?',vu:'?',tex:'?'};}}
function diagText(){const g=gpuInfo(),c=renderer.domElement;
 return['Highway Rider '+VERSION,'Device: '+UA.replace(/^Mozilla\/5\.0 /,'').slice(0,160),'Graphics: '+g.gl+' · '+g.gpu+' · uniforms '+g.vu+' · tex '+g.tex,
  'Screen: '+c.width+'x'+c.height+' · ratio '+(window.devicePixelRatio||1)+' · quality '+EQ.q+' · safe '+(W.lite?'2':W.safe?'1':'off')+' · precision '+renderer.capabilities.precision+(WEBVIEW?' · in-app browser':''),
  'State: '+state+' · tab '+LB.tab+' · online '+NET.mode+' · full screen '+(document.fullscreenElement?'yes':'no')+' ('+CTL.full+')'+(DIAG.tried.length?' · tried: '+DIAG.tried.join(', '):''),
  'Errors: '+(DIAG.errs.length?'\n- '+DIAG.errs.slice(-6).join('\n- '):'none')].join('\n');}
function showDiag(title){let d=DIAG.el;if(!d){d=document.createElement('div');d.id='diag';d.setAttribute('role','alert');$('game').appendChild(d);DIAG.el=d;}
 d.innerHTML='<b></b><p style="margin:4px 0">Take a screenshot of this box and send it to the game owner.</p><pre></pre><div class="row"><button class="mini" data-a="copy">Copy</button><button class="mini" data-a="safe">Safe graphics</button><button class="mini" data-a="close">Close</button></div>';
 d.querySelector('b').textContent=title;d.querySelector('pre').textContent=diagText();
 d.querySelector('[data-a=copy]').onclick=()=>{try{navigator.clipboard.writeText(diagText());}catch(_){}};
 d.querySelector('[data-a=safe]').onclick=()=>{setSafe(2);d.remove();DIAG.el=null;};
 d.querySelector('[data-a=close]').onclick=()=>{d.remove();DIAG.el=null;};}
function diagErr(m,quiet){m=String(m||'').slice(0,300);if(!m||DIAG.errs.includes(m))return;DIAG.errs.push(m);
 if(quiet||/firebase|auth\/|network|Failed to fetch|popup|permission|Load failed|import/i.test(m))return;showDiag('Something went wrong');report('error','');}
(window.__hrErr||[]).forEach(diagErr);window.__hrErr={push:diagErr};
addEventListener('unhandledrejection',e=>{const r=e.reason;diagErr('Promise: '+(r&&(r.message||r.code)||r));});
const _ce=console.error;console.error=function(){try{const m=Array.prototype.map.call(arguments,x=>String(x)).join(' ');if(/THREE|WebGL|shader|GL_INVALID/i.test(m))diagErr(m);}catch(_){}return _ce.apply(console,arguments);};
function setSafe(lv){lv=lv===true?1:Number(lv)||0;EQ.safe=lv;saveEQ();if(lv&&EQ.q!=='low'){EQ.q='low';saveEQ();W.setQuality('low');resize();}W.setSafe(lv);
 SR.scene.environment=lv>=2?null:SR.env;SR.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>{m.needsUpdate=true;});});built='';
 if(state==='lobby'&&LB.tab!=='maps')renderLobby();else{equipped();placeBike('world');}if(!$('setOv').hidden)renderSettings();DIAG.next=performance.now()+1500;}
/* right after a frame is drawn: is it blank (almost all white, or one flat bright colour)? did any shader fail?
   Each time it is blank, try the next fix: leave full screen, then safe graphics 1, then 2, then show the report. */
function blankFrame(){const gl=renderer.getContext(),c=renderer.domElement,w=c.width,h=c.height,px=new Uint8Array(4);let white=0,lo=[255,255,255],hi=[0,0,0],sum=0;
 for(const fx of[.2,.5,.8])for(const fy of[.3,.5,.7]){gl.readPixels(Math.floor(w*fx),Math.floor(h*fy),1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  if(px[0]>226&&px[1]>226&&px[2]>226)white++;for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],px[k]);hi[k]=Math.max(hi[k],px[k]);}sum+=px[0]+px[1]+px[2];}
 const flat=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])<14;return white>=8||(flat&&sum/27>150);}
function nextFix(why){DIAG.whites++;diagErr(why+' #'+DIAG.whites+' ('+state+')',true);
 if(document.fullscreenElement){CTL.full='off';saveCTL();DIAG.tried.push('full screen off');try{document.exitFullscreen().catch(()=>{});}catch(_){}DIAG.next=performance.now()+1500;return;}
 if(!W.safe){DIAG.tried.push('safe 1');setSafe(1);if(!hud.hidden)popup('Switched to safe graphics');return;}
 if(!W.lite){DIAG.tried.push('safe 2');setSafe(2);return;}
 report('blank','no');showDiag('The screen is still white');}
function frameCheck(){const now=performance.now();
 if(now>DIAG.progT){DIAG.progT=now+4000;try{for(const p of renderer.info.programs||[])if(p.diagnostics&&p.diagnostics.runnable===false&&!p.__hrSeen){p.__hrSeen=true;diagErr('Shader failed: '+String(p.diagnostics.programLog||p.diagnostics.vertexShader.log||p.diagnostics.fragmentShader.log||'').slice(0,160));report('shader',W.lite?'no':'trying safe');if(!W.lite){setSafe(W.safe?2:1);return;}}}catch(e){}}
 if(!DIAG.next||now<DIAG.next)return;
 /* while riding, look again every 12 s */
 DIAG.next=(state==='play'||state==='count')?now+12000:0;
 try{if(blankFrame())nextFix('Blank frame');else if(DIAG.whites&&!DIAG.okSent){DIAG.okSent=true;report('blank','fixed by '+(DIAG.tried[DIAG.tried.length-1]||'itself'));}}catch(e){}}
/* send a short anonymous problem report to the game's database, so the owner can see which phones have trouble */
function report(kind,fixed){if(DIAG.sent>=3||!window.HR_FIREBASE)return;DIAG.sent++;
 const send=()=>{try{RT.D.push(rref('hr_diag'),{v:VERSION,t:RT.D.serverTimestamp(),kind,fixed:String(fixed||''),info:diagText().slice(0,2800)}).catch(()=>{});}catch(e){}};
 if(RT)send();else rtInit().then(send).catch(()=>{});}
/* ---------- per-frame ---------- */
function update(dt){
 const Bk=BK(EQ.bike),manual=CTL.gas==='button';
 if(state==='count'){countT=VS.on&&VS.phase==='race'?(VS.start-sNow())/1000:countT-dt;const n=Math.ceil(countT);if(n!==lastN&&n>0){lastN=n;cdShow(String(n));tone(440,440,.14,.18,'square');}
  if(countT<=0){state='play';cdShow('Go!');tone(880,880,.3,.2,'square');}}
 if(state==='play'){rideT+=dt;bumpT=Math.max(0,bumpT-dt);
  if(CTL.steer==='tilt'&&!TILT.ok&&!TILT.fell&&TILT.on&&performance.now()-TILT.t0>2400){TILT.fell=true;applyCTL();popup('Tilt is not working here · using buttons');}
  const steer=steerInput();
  boost=keys.n&&nitro>.5;
  const lim=Bk.top*(boost?1.3:1),accel=!keys.b&&(boost||!manual||keys.g);
  /* the speed only goes down when you brake: after nitro or letting go of Speed, it stays */
  if(keys.b)speed=Math.max(0,speed-100*dt);/* very strong brake */
  else if(accel){if(speed<lim)speed=Math.min(lim,speed+Bk.acc*(boost?2.4:1)*(1-.55*speed/lim)*dt);
   else if(boost||keys.g)speed=Math.min(MAXV,speed+Bk.acc*(boost?.9:.42)*dt);}/* past top speed it keeps rising while Speed or Nitro is held */
  if(boost)nitro=Math.max(0,nitro-dt*26/Bk.tank);
  const lat=Bk.grip*W.grip*({slow:1.05,normal:1.4,fast:1.8}[CTL.steerSpd]||1.4)*(.5+.5*Math.min(1,speed/40))*Math.min(1,(speed+3)/12)*(1+Math.max(0,speed-45)/110);
  vx+=(steer*lat-vx)*Math.min(1,dt*11*W.grip);const push=Math.max(-Bk.grip*.28,Math.min(Bk.grip*.28,speed*speed*W.kx*.07));/* curves push the bike outward */
  px+=(vx-push)*dt;
  if(W.section!==secShown){secShown=W.section;if(W.section===2)popup('Mountain road!');else if(W.section===1)popup('Sharp curves ahead');}
  if(Math.abs(px)>XLIM){const sd=Math.sign(px);px=sd*XLIM;if(Math.sign(vx)===sd)vx=0;if(Math.abs(steer)>.3&&Math.sign(steer)===sd)shake=Math.max(shake,.05);}
  const d=speed*dt;dist+=d;score+=d*(boost?1.5:1);topSpd=Math.max(topSpd,speed);
  spawnAcc+=d;const gap=Math.max(12,38-dist/170);
  if(spawnAcc>gap){if(cars.length<Math.min(18,7+dist/450)&&spawnCar(-250))spawnAcc=0;else spawnAcc=gap*.75;}
  canAcc+=d;if(canAcc>340){canAcc=rnd(0,90);spawnCan(-240);}
  coinAcc+=d;if(coinAcc>230){coinAcc=rnd(0,80);spawnCoinRow(-235);}
 }else boost=false;
 if(state==='fin'){speed=Math.max(0,speed-14*dt);dist+=speed*dt;}
 /* wheelie: the front wheel comes up while the bike speeds up */
 let wt=0;
 if(state==='play'){if(keys.b){if(speed>3)wt=-.035;}
  else if(boost)wt=.4;
  else if(!manual||keys.g){const k=Math.max(0,1-speed/(Bk.top*1.02));wt=manual?.08+.3*k:.28*k;}}
 wheel+=(wt-wheel)*Math.min(1,dt*(wt>wheel?2.6:4.5));
 if(state==='play'){if(wheel>.15)wheT+=dt;else if(wheT>0){if(wheT>.8){const pts=Math.round(wheT*50/10)*10;score+=pts;popup('Wheelie '+wheT.toFixed(1)+' s  +'+pts);}wheT=0;}}
 if(state==='crash'){crashT+=dt;speed=Math.max(0,speed-(speed*1.6+10)*dt);px=Math.max(-7,Math.min(7,px+crashDir*Math.max(0,1.2-crashT)*3*dt));wheel*=Math.max(0,1-dt*6);
  lean.rotation.z+=(-crashDir*1.45-lean.rotation.z)*Math.min(1,dt*5);bikeRoot.rotation.y+=crashDir*Math.max(0,1-crashT)*2.4*dt;if(crashT>1.6)showOver();}
 wheelG.rotation.x=Math.max(-.05,wheel+(wheel>.12?Math.sin(t*7.5)*.012:0));
 const showroom=state==='lobby'&&LB.tab!=='maps';
 if(state==='lobby')speed=showroom?0:9;
 const d=speed*dt;
 if(showroom){SR.update(dt,VW_,VH_,LB.tab==='riders'||LB.tab==='versus'?'rider':'bike');
  tailGlow.opacity=.5;return;}
 W.update(dt,d,camera,px,t,speed);

 for(const c of cars){let tv=c.v0;for(const o of cars){if(o===c||Math.abs(o.x-c.x)>2.2)continue;const gp=c.z-o.z-c.hl-o.hl;if(gp>0&&gp<16)tv=Math.min(tv,o.v-(16-gp)*.35);}c.v+=(Math.max(5,tv)-c.v)*Math.min(1,dt*2.5);}
 const blink=(t*3.2)%1<.55,dark=W.dark;carGlow.opacity=Math.min(1,dark);
 for(let i=cars.length-1;i>=0;i--){const c=cars[i];if(state!=='count')c.z+=(speed-c.v)*dt;let sig=false;
  if(!c.chgDone){const rel=speed-c.v,ttc=rel>1&&c.z<0?-c.z/rel:99;if(ttc<c.chgT+1.3)sig=true;
   if(ttc<c.chgT){c.chgDone=true;const nl=c.lane+c.dir;if(nl>=0&&nl<4&&laneFree(nl,c.z,c,3)){c.lane=nl;c.tx=LANES[nl];}else c.dir=0;}}
  else if(c.dir&&Math.abs(c.tx-c.x)>.25)sig=true;
  c.x+=(c.tx+Math.sin(t*c.sf+c.sp)*c.sw-c.x)*Math.min(1,dt*1.7);
  c.bl.visible=sig&&blink&&c.dir<0;c.br.visible=sig&&blink&&c.dir>0;
  c.o.position.set(c.x,0,c.z);c.o.rotation.y=(c.x-c.tx)*.05;
  if(state==='play'){const dx=Math.abs(c.x-px)-(c.hw+.36),dz=Math.abs(c.z)-(c.hl+.95);
   if(dx<0&&dz<0&&bumpT<=0){if(!VS.on&&Math.round(speed*3.6)>=SAFE_KMH){crash(c);break;}bump(c);if(VS.on)VS.hits++;}
   if(dz<.3)c.gap=Math.min(c.gap,dx);
   if(!c.passed&&c.z>c.hl+1.3){c.passed=true;if(c.gap<1)nearMiss(c.gap);}}
  if(c.z>20||c.z<-330)dropCar(i);}

 for(let i=cans.length-1;i>=0;i--){const o=cans[i];o.position.z+=d;o.userData.s.rotation.y+=dt*3;o.userData.s.position.y=.8+Math.sin(t*4+i)*.12;
  if(state==='play'&&Math.abs(o.position.x-px)<1.15&&Math.abs(o.position.z)<1.6){dropCan(i);nitro=Math.min(100,nitro+30);score+=50;popup('Nitro +30%');tone(600,1300,.2,.22,'triangle');continue;}
  if(o.position.z>14)dropCan(i);}
 for(let i=coins.length-1;i>=0;i--){const o=coins[i];o.position.z+=d;o.rotation.y+=dt*4;
  if(state==='play'&&Math.abs(o.position.x-px)<1.05&&Math.abs(o.position.z)<1.2){dropCoin(i);rideCoins++;score+=20;tone(990,1480,.09,.12,'square');continue;}
  if(o.position.z>14)dropCoin(i);}

 for(const p of debris){if(p.life<=0)continue;p.life-=dt;p.v.y-=18*dt;p.m.position.addScaledVector(p.v,dt);p.m.position.z+=d;
  if(p.m.position.y<.06){p.m.position.y=.06;p.v.y*=-.35;p.v.x*=.6;p.v.z*=.6;}p.m.rotation.x+=dt*8;p.m.rotation.y+=dt*6;if(p.life<=0)p.m.visible=false;}

 vsFrame(dt);
 boostVis+=((boost?1:speed>Bk.top*1.02?Math.min(.75,(speed-Bk.top)/40):0)-boostVis)*Math.min(1,dt*4);
 lineM.opacity=boostVis*.55;const showL=boostVis>.02;
 for(const L of lines){L.m.visible=showL;L.m.position.z+=speed*dt*1.8;L.m.position.x=camX+L.ox;if(L.m.position.z>8)setLine(L,false);}

 if(state!=='crash'&&state!=='over'){lean.rotation.z=Math.max(-.62,Math.min(.62,-vx*.04-Math.max(-.35,Math.min(.35,speed*speed*W.kx*.006))));bikeRoot.rotation.y=Math.max(-.22,Math.min(.22,-vx*.01));}
 bikeRoot.position.x=px;bikeRoot.updateMatrixWorld(true);
 if(PB){PB.group.visible=!(bumpT>0&&Math.floor(bumpT*12)%2===1);for(const w of PB.wheels)w.rotation.x-=speed*dt/PB.R;PB.rider.visible=!(CTL.cam==='helmet'&&(state==='play'||state==='count'||state==='paused'));
  for(const h of PB.heads)h.visible=state==='lobby';headGlow.opacity=W.head*.85;tailGlow.opacity=Math.min(.8,.15+dark*.6);}

 /* camera */
 const asp=VW_/VH_;
 if(state==='lobby'){orbit+=dt*.18;const r=asp<1?7.6:6.2,a=orbit+.7;
  camera.position.set(Math.sin(a)*r,1.7,Math.cos(a)*r);camera.lookAt(0,.7,0);
  const f=asp<1?62:44;if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix();}
  camera.setViewOffset(VW_,VH_,asp>1.1?-VW_*.05:0,VH_*(asp<1?.2:.2),VW_,VH_);}
 else{camera.clearViewOffset();const pr=Math.max(0,Math.min(1,(1.2-asp)/.7)),sr=Math.min(1.5,speed/80);
  camX+=(px*.72-camX)*Math.min(1,dt*4);
  const sx=(Math.random()-.5)*shake,sy=(Math.random()-.5)*shake,cm=(state==='crash'||state==='over')&&CTL.cam==='helmet'?'chase':CTL.cam;let fov;
  if(cm==='helmet'&&PB){fov=76+pr*14+sr*8+boostVis*6;const hp=PB.seat.clone().add(new THREE.Vector3(0,.74,.1));PB.group.localToWorld(hp);
   camera.position.set(hp.x+sx*.3,hp.y+sy*.3,hp.z);const lb=W.rel(30);camera.lookAt(hp.x+vx*.25+lb.x*.8,hp.y-6.6+lb.y*.6,hp.z-30);camera.rotateZ(lean.rotation.z*.85);}
  else if(cm==='top'){fov=54+pr*14;camera.position.set(camX*.6+sx,12.5+pr*5+sy,6.5+pr*4);camera.lookAt(camX*.6,0,-5.5);}
  else{const c=CAMP[cm]||CAMP.chase;fov=c[3]+pr*18+sr*9+boostVis*7;
   const wv=Math.max(0,wheel);/* slide a little to the side in a wheelie so the lifted front wheel shows */
   camera.position.set(camX+sx+wv*1.6,c[1]+pr*1.9+sy-wv*.5,c[0]+pr*4.2-sr*.6+boostVis*.5-wv*.3);const lb=W.rel(24);camera.lookAt(px*.85+lb.x*.55,c[2]-pr*.6+lb.y*.35,-12);camera.rotateZ(lean.rotation.z*.12);}
  if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
  shake*=Math.pow(.03,dt);}
 /* headlight */
 if(PB&&PB.lights.length&&W.head>0&&placed==='world'){const hp=PB.lights[0].clone();PB.group.localToWorld(hp);W.spot.position.copy(hp);const sb=W.rel(26);W.spot.target.position.set(px+vx*.4+sb.x,sb.y,-26);W.spot.intensity=W.head*2.8;}else W.spot.intensity=0;

 hud.classList.toggle('needgas',CTL.gas==='button'&&(state==='play'||state==='count')&&speed<2&&!keys.g);
 if(state==='play'&&!VS.on){FPS.t+=dt;FPS.n++;if(FPS.t>=5){const fps=FPS.n/FPS.t;FPS.t=0;FPS.n=0;if(fps<24&&EQ.q!=='low'&&!FPS.done){FPS.done=true;EQ.q=EQ.q==='high'?'medium':'low';saveEQ();W.setQuality(EQ.q);resize();built='';equipped();placeBike('world');popup('Graphics set to '+(EQ.q==='low'?'Low':'Medium')+' for smoother riding');}}}
 hudT+=dt;if(hudT>.07&&!hud.hidden){hudT=0;const top=Bk.top*1.3;hSpd.textContent=Math.round(speed*3.6);arc.setAttribute('stroke-dashoffset',(100-Math.min(100,speed/top*100)).toFixed(1));arc.setAttribute('stroke',boost?'#2fd6ff':Math.round(speed*3.6)<SAFE_KMH?'#4fd67a':'#ff6b35');
  hScore.textContent=fmt(score);hDist.textContent=(dist/1000).toFixed(2)+' km';hCoin.textContent=fmt(rideCoins*2);nFill.style.width=nitro.toFixed(0)+'%';hNit.textContent=Math.round(nitro)+'%';vsHud();}
}

let last=performance.now();
const dKnob=$('dKnob'),tKnob=$('tKnob');
function tick(dt){TILT.val+=(TILT.raw-TILT.val)*Math.min(1,dt*14);
 if(!$('setOv').hidden&&SET.tab==='controls'&&CTL.steer==='tilt'){const mx={low:.42,medium:.28,high:.18}[CTL.tiltSens]||.28;tKnob.style.left=(50+Math.max(-1,Math.min(1,(TILT.val-CTL.center)/mx))*48)+'%';}
 const m=steerMode();if(!hud.hidden&&(m==='drag'||m==='tilt'))dKnob.style.transform='translateX('+(steerInput()*61).toFixed(1)+'px)';}
function loop(now){requestAnimationFrame(loop);let dt=(now-last)/1000;last=now;if(!(dt>0))dt=0;if(dt>.05)dt=.05;
 tick(dt);if(state!=='paused'){t+=dt;update(dt);}engine();
 if(state==='lobby'&&LB.tab!=='maps'){W.bendOn(false);renderer.toneMappingExposure=1.0;renderer.render(SR.scene,SR.cam);}
 else{W.bendOn(true);renderer.toneMappingExposure=W.exp||1;renderer.render(scene,camera);}
 frameCheck();}
function resize(){VW_=stage.clientWidth||innerWidth;VH_=stage.clientHeight||innerHeight;renderer.setSize(VW_,VH_,false);camera.aspect=VW_/VH_;camera.updateProjectionMatrix();}
if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);addEventListener('resize',resize);

/* ---------- input ---------- */
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'b',KeyS:'b',Space:'n',ShiftLeft:'n',ShiftRight:'n',ArrowUp:'g',KeyW:'g'};
const typing=()=>document.activeElement&&document.activeElement.tagName==='INPUT';
addEventListener('keydown',e=>{if(typing())return;const k=KM[e.code];
 if(k&&(state==='play'||state==='count')){keys[k]=true;e.preventDefault();return;}
 if(cur==='lobbyOv'&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){lobbyStep(e.code==='ArrowLeft'?-1:1);e.preventDefault();return;}
 if(e.code==='KeyP'||e.code==='Escape'){if(state==='play'||state==='count')pause();else if(state==='paused'&&cur==='pauseOv')resume();else if(cur==='setOv')closeSettings();else if(cur==='lbOv')$('bLBBack').click();return;}
 if(e.code==='KeyM'){setMute(!muted);segSync();return;}
 if(e.code==='KeyC'&&(state==='play'||state==='count')){cycleCam();return;}
 if(e.code==='Enter'&&(!document.activeElement||document.activeElement===document.body)){if(cur==='lobbyOv'){e.preventDefault();play();}else if(cur==='overOv'){e.preventDefault();startRide();}}});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;clearDown();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!VS.on)pause();});
addEventListener('touchstart',()=>{document.body.classList.add('touch');window.hrLayout();},{once:true,passive:true});
document.addEventListener('focusout',()=>setTimeout(window.hrLayout,350));
document.querySelectorAll('.cb[data-k],.zone[data-k]').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();if(state!=='play'&&state!=='count')return;keys[k]=true;b.classList.add('down');try{b.setPointerCapture(e.pointerId);}catch(_){}};
 const off=()=>{keys[k]=false;b.classList.remove('down');};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
 b.addEventListener('contextmenu',e=>e.preventDefault());});
$('hud').addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
/* turn the bike on the podium with a finger */
let spin=null;
stage.addEventListener('pointerdown',e=>{if(state!=='lobby'||LB.tab==='maps'||cur!=='lobbyOv')return;spin={id:e.pointerId,x:e.clientX,y:e.clientY};try{stage.setPointerCapture(e.pointerId);}catch(_){}});
stage.addEventListener('pointermove',e=>{if(!spin||e.pointerId!==spin.id)return;const dx=contentDX(e.clientX-spin.x,e.clientY-spin.y);spin.x=e.clientX;spin.y=e.clientY;SR.drag(dx*.012);});
const spinEnd=e=>{if(spin&&e.pointerId===spin.id)spin=null;};
stage.addEventListener('pointerup',spinEnd);stage.addEventListener('pointercancel',spinEnd);
document.querySelectorAll('.lnav button').forEach(b=>b.addEventListener('click',()=>{if(LB.tab===b.dataset.tab)return;openLobby(b.dataset.tab);initAudio();tone(500,620,.06,.08,'triangle');}));
$('bZoom').addEventListener('click',e=>{SR.zoomOn=!SR.zoomOn;SR.auto=true;e.currentTarget.setAttribute('aria-pressed',SR.zoomOn);});
$('bPrev').addEventListener('click',()=>lobbyStep(-1));$('bNext').addEventListener('click',()=>lobbyStep(1));
$('bShopAct').addEventListener('click',shopAct);
$('bStart').addEventListener('click',play);$('bStart2').addEventListener('click',play);
$('bSet').addEventListener('click',()=>openSettings(SET.tab==='profile'?'controls':SET.tab,'lobby'));
$('bSet2').addEventListener('click',()=>openSettings('controls','pause'));
$('bSetClose').addEventListener('click',closeSettings);
$('bCam').addEventListener('click',e=>{cycleCam();e.currentTarget.blur();});
const dz=$('dragZ');
dz.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play'&&state!=='count')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{dz.setPointerCapture(e.pointerId);}catch(_){}});
dz.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;dragV=Math.max(-1,Math.min(1,contentDX(e.clientX-drag.x,e.clientY-drag.y)/70));});
const dragEnd=e=>{if(drag&&e.pointerId===drag.id){drag=null;dragV=0;}};
dz.addEventListener('pointerup',dragEnd);dz.addEventListener('pointercancel',dragEnd);dz.addEventListener('lostpointercapture',dragEnd);
$('bFlip').addEventListener('click',e=>{window.hrFlip=!window.hrFlip;S.set('hr_flip',window.hrFlip?'1':'0');window.hrLayout();e.currentTarget.blur();});
$('bAgain').addEventListener('click',startRide);
$('bQuick').addEventListener('click',quickRace);
$('bCreate').addEventListener('click',createRoom);
$('bJoinShow').addEventListener('click',()=>{if(!signedIn())return;$('iCode').value='';$('joinMsg').textContent='';show('joinOv');});
$('bJoinCancel').addEventListener('click',()=>openLobby('versus',true));
$('joinForm').addEventListener('submit',async e=>{e.preventDefault();const code=$('iCode').value.replace(/\D/g,'');const m=$('joinMsg');
 if(code.length!==5){m.textContent='The room code has 5 numbers.';m.classList.add('err');return;}
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();joinByCode(code);});
$('bVsCancel').addEventListener('click',()=>{vsLeave();openLobby('versus',true);});
$('bVsSign').addEventListener('click',()=>openSettings('profile','lobby'));
$('bCopyCode').addEventListener('click',e=>{const b=e.currentTarget;try{navigator.clipboard.writeText(VS.code).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1400);},()=>{});}catch(_){}});
$('bShareCode').addEventListener('click',()=>{const txt='Race me in Highway Rider! Open '+location.href.split('#')[0]+' › Versus › Join with code: '+VS.code;
 if(navigator.share)navigator.share({title:'Highway Rider race',text:txt}).catch(()=>{});else try{navigator.clipboard.writeText(txt);}catch(_){}});
$('bVsAgain').addEventListener('click',()=>{const q=VS.quick;toLobby('versus');if(q)quickRace();});
$('bVsLobby').addEventListener('click',()=>toLobby('versus'));
$('bMenu').addEventListener('click',()=>toLobby());
$('bResume').addEventListener('click',resume);
$('bQuit').addEventListener('click',()=>toLobby());
$('bPause').addEventListener('click',e=>{pause();e.currentTarget.blur();});
$('bMute').addEventListener('click',e=>{setMute(!muted);e.currentTarget.blur();});

function loadRiderModels(){if(!THREE.GLTFLoader)return;for(const r of RIDERS)if(r.glb){new THREE.GLTFLoader().load(r.glb,gl=>{try{HRM.setModel(r.id,gl);built='';
  if(state==='lobby'&&!$('lobbyOv').hidden)renderLobby();else{equipped();placeBike(placed||'world');}if(VS.on&&VS.opp&&OPP.P)buildOpp(VS.opp);}catch(e){diagErr('Rider model: '+e.message,true);}},undefined,e=>diagErr('Rider model failed to load',true));}}
if(EQ.safe){W.setSafe(EQ.safe===true?1:EQ.safe);if(W.lite)SR.scene.environment=null;}fixEquip();equipped();applyCTL();muteIcon();resize();openLobby('bikes');DIAG.next=performance.now()+2500;requestAnimationFrame(loop);netInit();loadRiderModels();
window.__hr={get state(){return state},get PB(){return PB},get px(){return px},get speed(){return speed},get wheel(){return wheel},get tab(){return LB.tab},EQ,GUEST,NET,W,SR,CTL,TILT,LB,keys,wheelG,camera,cars,ATM,renderer,get bumpT(){return bumpT},VS,get dist(){return dist},set dist(v){dist=v},startRide,toLobby,openLobby,openSettings,applyCTL,lobbyStep};
})();
