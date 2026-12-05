/* Highway Rider — game: riding, garage shop, coins, screens and online scores */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
if(!window.THREE||!window.HRM||!window.HRW){$('authMsg').textContent='The game files did not load. Check your connection and reload.';return;}
const S={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,String(v))}catch(e){}}};
const J=(k,d)=>{try{return JSON.parse(S.get(k,''))||d}catch(e){return d}};
const BIKES=HRM.BIKES,RIDERS=HRM.RIDERS,MAPS=HRW.MAPS;
const BK=id=>BIKES.find(b=>b.id===id)||BIKES[0],RD=id=>RIDERS.find(r=>r.id===id)||RIDERS[0];
const START_COINS=200;
const coarse=matchMedia('(hover:none),(pointer:coarse)').matches;
const EQ=Object.assign({bike:'scout',rider:'rafi',paint:{},suit:{},map:'city',time:'sunset',rain:false,q:coarse?'medium':'high'},J('hr_eq',{}));
const saveEQ=()=>S.set('hr_eq',JSON.stringify(EQ));
const GUEST=Object.assign({coins:START_COINS,bikes:['scout'],riders:['rafi']},J('hr_g',{}));
const saveGuest=()=>S.set('hr_g',JSON.stringify(GUEST));
let localBest=parseInt(S.get('hr_best','0'),10)||0,muted=S.get('hr_mute','0')==='1';
const fmt=n=>Math.floor(Number(n)||0).toLocaleString('en-US');
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- renderer, world ---------- */
const stage=$('stage');
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(66,1,.25,700);
const W=HRW.create(renderer,scene);
W.setQuality(EQ.q);W.setMap(EQ.map);W.setAtmos(EQ.time,EQ.rain);
const LANES=[-5.25,-1.75,1.75,5.25],XLIM=6.3;
const glowMat=c=>new THREE.SpriteMaterial({map:W.glowTex,color:c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false,toneMapped:false});
const headGlow=glowMat(0xfff2d8),tailGlow=glowMat(0xff3a48),carGlow=glowMat(0xff2a3a);

/* ---------- player ---------- */
const bikeRoot=new THREE.Group(),lean=new THREE.Group();bikeRoot.add(lean);scene.add(bikeRoot);
const pBlob=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));pBlob.rotation.x=-Math.PI/2;pBlob.position.y=.04;pBlob.scale.set(.9,2.3,1);bikeRoot.add(pBlob);
let PB=null,built='';
function disposeG(o){o.traverse(m=>{if(m.isMesh&&m.geometry)m.geometry.dispose();});}
function buildPlayer(bId,rId,force){const b=BK(bId),r=RD(rId),pi=EQ.paint[b.id]||0,sc=EQ.suit[r.id]||{s:0,h:0};const key=[b.id,r.id,pi,sc.s,sc.h].join();
 if(key===built&&!force)return;built=key;if(PB){lean.remove(PB.group);disposeG(PB.group);}
 PB=HRM.buildBike(b.id,b.paints[pi]||b.paints[0]);PB.rider=HRM.buildRider(r.id,PB,r.suits[sc.s]||r.suits[0],r.helms[sc.h]||r.helms[0]);PB.group.add(PB.rider);
 PB.heads=[];PB.lights.forEach(p=>{const s=new THREE.Sprite(headGlow);s.position.copy(p).add(new THREE.Vector3(0,0,-.08));s.scale.set(.75,.75,1);PB.group.add(s);PB.heads.push(s);});
 PB.tails.forEach(p=>{const s=new THREE.Sprite(tailGlow);s.position.copy(p).add(new THREE.Vector3(0,0,.04));s.scale.set(.42,.42,1);PB.group.add(s);});
 lean.add(PB.group);pBlob.visible=!W.shadows;}
const equipped=()=>buildPlayer(EQ.bike,EQ.rider);

/* ---------- traffic ---------- */
const VW=[['sedan',40],['suv',25],['van',12],['truck',13],['bus',10]],VS={sedan:[18,29],suv:[17,27],van:[16,24],truck:[14,21],bus:[14,19]};
const BUSC=[0xf2c12e,0x2e7d32,0xc62828,0x1565c0,0xf2f2f0];
function pickType(){let r=Math.random()*100;for(const [k,w] of VW){r-=w;if(r<0)return k;}return 'sedan';}
const cars=[],pools={};
function getVeh(type){const p=pools[type]||(pools[type]=[]);const col=type==='bus'?HRM.pick(BUSC):HRM.pick(HRM.VCOL);let v=p.pop();
 if(!v){v=HRM.buildVehicle(type,col);v.glows=v.tails.map(q=>{const s=new THREE.Sprite(carGlow);s.position.copy(q);s.scale.set(1.2,1.2,1);v.o.add(s);return s;});}
 else v.paint.color=HRM.C(col);v.blob.visible=!W.shadows;return v;}
function laneFree(l,z,self,margin){const lx=LANES[l];for(const o of cars){if(o===self)continue;if((Math.abs(o.x-lx)<2||Math.abs(o.tx-lx)<.5)&&Math.abs(o.z-z)<o.hl+(self?self.hl:5.5)+margin)return false;}return true;}
function spawnCar(z){const type=pickType(),lane=Math.floor(Math.random()*4);if(!laneFree(lane,z,null,8))return false;
 let near=0;for(const o of cars)if(Math.abs(o.z-z)<18)near++;if(near>=3)return false;
 const c=getVeh(type),sp=VS[type];c.lane=lane;c.x=c.tx=LANES[lane];c.z=z;c.v0=c.v=rnd(sp[0],sp[1])+Math.min(7,dist/1600);c.passed=false;c.gap=9;c.chgDone=true;c.dir=0;c.chgT=0;c.sw=rnd(.3,.7)*(type==='bus'||type==='truck'?.75:1);c.sp=rnd(0,6.28);c.sf=rnd(.35,.8);
 if(dist>500&&type!=='bus'&&Math.random()<Math.min(.5,.15+dist/10000)){c.dir=lane===0?1:lane===3?-1:(Math.random()<.5?-1:1);c.chgT=rnd(1.4,2.3);c.chgDone=false;}
 c.bl.visible=c.br.visible=false;c.o.position.set(c.x,0,z);c.o.rotation.y=0;scene.add(c.o);cars.push(c);return true;}
function dropCar(i){const c=cars[i];scene.remove(c.o);cars.splice(i,1);pools[c.type].push(c);}

/* ---------- pickups ---------- */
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
let VW_=1,VH_=1,state='menu',prev='play',speed=18,px=0,vx=0,dist=0,score=0,nitro=60,boost=false,boostVis=0,camX=0,shake=0,t=0,orbit=0;
let countT=0,lastN=0,crashT=0,crashDir=1,topSpd=0,nears=0,combo=0,lastNear=-9,spawnAcc=0,canAcc=0,coinAcc=0,rideCoins=0,hudT=0;
const keys={l:false,r:false,b:false,n:false,g:false};
const hud=$('hud'),pop=$('pop'),cd=$('cd');
const hScore=$('hScore'),hDist=$('hDist'),hBest=$('hBest'),hCoin=$('hCoin'),hSpd=$('hSpd'),arc=$('arc'),nFill=$('nFill'),hNit=$('hNit');

/* ---------- controls: steering style, tilt, camera ---------- */
const CTL=Object.assign({steer:'buttons',tiltSens:'medium',steerSpd:'normal',gas:'auto',hand:'right',size:'medium',cam:'chase',vib:'on',center:0},J('hr_ctl',{}));
const saveCTL=()=>S.set('hr_ctl',JSON.stringify(CTL));
const CAMS=['chase','close','far','helmet','top'],CAMN={chase:'Chase',close:'Close',far:'Far',helmet:'Helmet',top:'Top'};
const CAMP={chase:[5.4,2.2,1.0,64],close:[3.8,1.55,1.05,70],far:[8.4,3.5,.5,58]};
function applyCTL(){const h=hud;['m-buttons','m-tilt','m-sides','m-drag'].forEach(c=>h.classList.remove(c));h.classList.add('m-'+CTL.steer);
 h.classList.toggle('gasbtn',CTL.gas==='button');h.classList.toggle('lefty',CTL.hand==='left');h.classList.remove('sz-s','sz-l');if(CTL.size!=='medium')h.classList.add(CTL.size==='small'?'sz-s':'sz-l');}
const TILT={on:false,ok:false,denied:false,raw:0,val:0};
function tiltAngle(){let a=0;try{a=screen.orientation&&typeof screen.orientation.angle==='number'?screen.orientation.angle:(typeof window.orientation==='number'?window.orientation:0);}catch(e){}
 const g=$('game');const r=g.classList.contains('rot')?(g.classList.contains('flip')?270:90):0;return(((a+r)%360)+360)%360;}
function onOri(e){if(e.beta==null||e.gamma==null)return;if(!TILT.ok){TILT.ok=true;TILT.denied=false;if(!$('ctlOv').hidden)setTimeout(renderCtl,0);}const b=e.beta*Math.PI/180,gm=e.gamma*Math.PI/180;
 const gx=Math.sin(gm)*Math.cos(b),gy=-Math.sin(b),ea=tiltAngle()*Math.PI/180;TILT.raw=gx*Math.cos(ea)-gy*Math.sin(ea);}
function tiltStart(){if(!TILT.on){addEventListener('deviceorientation',onOri);TILT.on=true;TILT.t0=performance.now();}
 let pr=Promise.resolve();
 try{if(!TILT.asked&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){TILT.asked=true;
   pr=DeviceOrientationEvent.requestPermission().then(r=>{if(r==='denied'&&!TILT.ok)TILT.denied=true;}).catch(()=>{});}}catch(e){}
 setTimeout(()=>{if(!$('ctlOv').hidden)renderCtl();},1700);return pr;}
let dragV=0,drag=null;
function steerInput(){const kb=(keys.r?1:0)-(keys.l?1:0);if(kb)return kb;
 if(CTL.steer==='tilt'&&TILT.on){const mx={low:.57,medium:.37,high:.24}[CTL.tiltSens]||.37;let v=(TILT.val-CTL.center)/mx;if(Math.abs(v)<.07)v=0;else v=(v-Math.sign(v)*.07)/.93;return Math.max(-1,Math.min(1,v));}
 if(CTL.steer==='drag')return dragV;return 0;}
function contentDX(dx,dy){const g=$('game');if(!g.classList.contains('rot'))return dx;return g.classList.contains('flip')?-dy:dy;}
const STEER_HELP={buttons:'Hold the arrow buttons to steer.',tilt:'Turn the phone like a steering wheel. Hold it the way you like and tap Set center.',sides:'Hold the left or right half of the screen to steer.',drag:'Put a finger on the screen and slide it left or right.'};
let ctlBack='menuOv';
function renderCtl(){document.querySelectorAll('#ctlOv .seg').forEach(sg=>{const k=sg.dataset.c;sg.querySelectorAll('button').forEach(bt=>{const on=String(CTL[k])===bt.dataset.v;bt.classList.toggle('on',on);bt.setAttribute('aria-pressed',on);});});
 $('tiltRow').hidden=CTL.steer!=='tilt';const h=$('steerHelp');let txt=STEER_HELP[CTL.steer],warn=false;
 if(CTL.steer==='tilt'){if(TILT.denied){txt='Motion access is blocked, so tilt cannot work. Allow motion access for this site in your browser settings, then reopen the game.';warn=true;}
  else if(TILT.on&&!TILT.ok&&performance.now()-TILT.t0>1500){txt='No tilt sensor answered. Tilt needs a phone; on a computer use Buttons.';warn=true;}}
 h.textContent=txt;h.classList.toggle('warn',warn);}
function openCtl(back){ctlBack=back;renderCtl();show('ctlOv');if(CTL.steer==='tilt')tiltStart().then(renderCtl);}
function cycleCam(){CTL.cam=CAMS[(CAMS.indexOf(CTL.cam)+1)%CAMS.length];saveCTL();popup('Camera: '+CAMN[CTL.cam]);}

/* ---------- sound ---------- */
let ac=null,master,noiseBuf,eO1,eO2,eF,eG,rainG;
const ENG={scout:[70,110,'sawtooth'],volt:[60,130,'sawtooth'],blaze:[62,150,'sawtooth'],fox:[55,115,'sawtooth'],ghost:[50,120,'sawtooth'],thunder:[30,52,'square'],viper:[68,175,'sawtooth'],neon:[150,650,'triangle']};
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
 const r=Math.min(1.3,speed/B.top),gr=Math.min(5,Math.floor(r*5)),fr=r*5-gr;
 const f=state==='count'?E[0]*.8+Math.sin(t*9)*4:(B.id==='neon'?E[0]+r*E[1]:E[0]+gr*E[0]*.14+fr*E[1])+(boost?18:0),n=ac.currentTime;
 eO1.frequency.setTargetAtTime(f,n,.04);eO2.frequency.setTargetAtTime(f*.5,n,.04);eF.frequency.setTargetAtTime((B.id==='neon'?1500:500)+r*1400,n,.06);
 eG.gain.setTargetAtTime(on?(B.id==='neon'?.05:.1)+r*.07:0,n,.08);rainG.gain.setTargetAtTime(W.rain&&state!=='paused'?.07:0,n,.3);}
function muteIcon(){$('icWave').style.display=muted?'none':'';$('icMute').style.display=muted?'':'none';}
function toggleMute(){muted=!muted;S.set('hr_mute',muted?'1':'0');if(master)master.gain.value=muted?0:.55;muteIcon();}

/* ---------- helpers ---------- */
let popTO,cdTO;
function popup(txt){pop.textContent=txt;pop.classList.remove('go');void pop.offsetWidth;pop.classList.add('go');clearTimeout(popTO);popTO=setTimeout(()=>pop.classList.remove('go'),1100);}
function cdShow(txt){cd.textContent=txt;cd.classList.remove('go');void cd.offsetWidth;cd.classList.add('go');clearTimeout(cdTO);cdTO=setTimeout(()=>cd.classList.remove('go'),900);}
function burst(){for(const d of debris){d.m.position.set(px,.8,-.4);d.v.set(rnd(-4,4),rnd(2,8),rnd(-8,-2));d.life=rnd(1.2,1.8);d.m.visible=true;}}
function nearMiss(gap){combo=t-lastNear<2.5?combo+1:1;lastNear=t;nears++;const razor=gap<.45;const pts=Math.round((120+speed*2)*combo*(razor?1.5:1)/10)*10;score+=pts;nitro=Math.min(100,nitro+10);
 popup((razor?'Razor close':'Close call')+(combo>1?' ×'+combo:'')+'  +'+pts);noise(.5,2400,480,1.4,.7,'bandpass');}
function crash(c){state='crash';crashT=0;crashDir=px>=c.x?1:-1;shake=.7;boost=false;for(const k in keys)keys[k]=false;burst();
 for(let i=cars.length-1;i>=0;i--)if(cars[i].z>4)dropCar(i);
 noise(.98,1400,90,.8,1,'lowpass');tone(150,40,.6,.5,'sine');try{if(CTL.vib==='on'&&navigator.vibrate)navigator.vibrate(180);}catch(e){}}

/* ---------- economy ---------- */
const eco=()=>NET.mode==='online'&&NET.me?NET.me:GUEST;
const myCoins=()=>Number(eco().coins)||0;
const owns=(kind,id)=>(eco()[kind==='bike'?'bikes':'riders']||[]).includes(id);
const myBest=()=>NET.mode==='online'&&NET.me?Number(NET.me.best)||0:localBest;
function fixEquip(){if(!owns('bike',EQ.bike))EQ.bike='scout';if(!owns('rider',EQ.rider))EQ.rider='rafi';}
function coinText(){document.querySelectorAll('.coinv').forEach(e=>e.textContent=fmt(myCoins()));}

/* ---------- screens ---------- */
const OVS=['authOv','menuOv','shopOv','mapOv','ctlOv','lbOv','profOv','nameOv','pauseOv','overOv'];
let cur=null;
function show(id){cur=id;for(const o of OVS)$(o).hidden=o!==id;document.body.classList.toggle('noRot',!!id&&$(id).classList.contains('form'));window.hrLayout();coinText();}
function reset(){clearAll();px=vx=camX=0;speed=0;dist=score=0;nitro=60;combo=nears=0;topSpd=0;spawnAcc=canAcc=0;coinAcc=150;rideCoins=0;shake=0;boost=false;boostVis=0;
 bikeRoot.position.set(0,0,0);bikeRoot.rotation.set(0,0,0);lean.rotation.set(0,0,0);
 for(const z of[-38,-70,-100,-135,-175,-215])spawnCar(z);}
function goLandscape(){const de=document.documentElement;if(document.fullscreenElement||!de.requestFullscreen||!coarse)return;
 try{de.requestFullscreen({navigationUI:'hide'}).then(()=>screen.orientation&&screen.orientation.lock?screen.orientation.lock('landscape'):0).catch(()=>{});}catch(e){}}
function startRide(){if(CTL.steer==='tilt')tiltStart();goLandscape();initAudio();if(ac&&ac.state==='suspended')ac.resume().catch(()=>{});fixEquip();equipped();
 show(null);applyCTL();hud.hidden=false;hBest.textContent='Best '+fmt(myBest());reset();state='count';countT=3;lastN=0;hudT=1;
 const hint={tilt:'Tilt the phone to steer',sides:'Hold left or right side to steer',drag:'Slide your finger to steer'}[CTL.steer];
 if(hint||CTL.gas==='button')setTimeout(()=>{if(state==='count')popup([hint,CTL.gas==='button'?'Hold Gas to go':''].filter(Boolean).join(' · '));},150);}
function loadoutText(){$('loadout').textContent=BK(EQ.bike).name+' · '+RD(EQ.rider).name+' · '+MAPS[EQ.map].name+', '+({day:'Day',sunset:'Sunset',night:'Night'})[EQ.time]+(EQ.rain?', Rain':'');}
function toMenu(){clearAll();state='menu';px=vx=0;speed=0;bikeRoot.position.set(0,0,0);bikeRoot.rotation.set(0,0,0);lean.rotation.set(0,0,0);boost=false;
 hud.hidden=true;fixEquip();equipped();renderChip();loadoutText();show('menuOv');}
function pause(){if(state!=='play'&&state!=='count')return;prev=state;state='paused';for(const k in keys)keys[k]=false;document.querySelectorAll('.cb.down,.zone.down').forEach(b=>b.classList.remove('down'));drag=null;dragV=0;
 if(ac){eG.gain.setTargetAtTime(0,ac.currentTime,.05);rainG.gain.setTargetAtTime(0,ac.currentTime,.05);}show('pauseOv');}
function resume(){if(state!=='paused')return;state=prev;show(null);}
function showOver(){state='over';hud.hidden=true;
 const earned=Math.min(5000,Math.floor(dist/20)+rideCoins*2+nears*3);
 const r={score:Math.floor(score),dist:Math.round(dist),top:Math.round(topSpd*3.6),nears,bike:BK(EQ.bike).name,coins:earned};
 $('oScore').textContent=fmt(r.score);$('oDist').textContent=(r.dist/1000).toFixed(2)+' km';$('oTop').textContent=r.top+' km/h';$('oNear').textContent=fmt(r.nears);$('oCoins').textContent='+'+fmt(earned);
 const oNew=$('oNew'),oRank=$('oRank'),oBest=$('oBest');oNew.hidden=true;$('bOverLB').hidden=NET.mode!=='online';
 if(NET.mode==='online'&&NET.me){oRank.textContent='Saving your score…';oBest.textContent=fmt(Math.max(myBest(),r.score));
  saveRide(r).then(res=>{if(res.ok){oNew.hidden=!res.newBest;oRank.textContent=res.rank?'World rank #'+fmt(res.rank):'Score saved';oBest.textContent=fmt(NET.me.best);coinText();}
   else oRank.textContent='Not saved: '+res.why;});}
 else{const nb=r.score>localBest;if(nb){localBest=r.score;S.set('hr_best',localBest);}GUEST.coins+=earned;saveGuest();oNew.hidden=!nb;oBest.textContent=fmt(localBest);oRank.textContent='Offline: coins saved on this phone only';}
 show('overOv');}

/* ---------- garage shop ---------- */
const shop={kind:'bike',i:0,armed:false,armTO:0};
const RIDER_TXT={rafi:'Easy-going city rider in a denim jacket.',nila:'Fast and calm. Her ponytail flies at top speed.',tiger:'Striped race suit. Lives for close calls.',shadow:'Night rider with a red visor and a spiked helmet.',rose:'Track champion in a bright race suit.',king:'Gold crown helmet and gold gloves. The legend.'};
function openShop(kind){shop.kind=kind;const list=kind==='bike'?BIKES:RIDERS;shop.i=Math.max(0,list.findIndex(x=>x.id===(kind==='bike'?EQ.bike:EQ.rider)));state='shop';orbit=0;show('shopOv');renderShop();}
function bar(label,v,val){return `<div class="sb"><span>${label}</span><em><i style="width:${Math.round(Math.min(1,v)*100)}%"></i></em><b>${val}</b></div>`;}
function swatches(el,label,cols,sel,onPick){el.textContent='';const l=document.createElement('span');l.className='swl';l.textContent=label;el.append(l);
 cols.forEach((c,i)=>{const b=document.createElement('button');b.className='swb'+(i===sel?' on':'');b.style.background='#'+c.toString(16).padStart(6,'0');b.setAttribute('aria-label',label+' colour '+(i+1));b.onclick=()=>onPick(i);el.append(b);});}
function renderShop(){const k=shop.kind,list=k==='bike'?BIKES:RIDERS,it=list[shop.i];shop.armed=false;
 $('shopTitle').textContent=k==='bike'?'Garage':'Riders';$('sName').textContent=it.name;
 $('sKind').textContent=(k==='bike'?it.kind:(it.f?'Rider · she':'Rider · he'))+' · '+(shop.i+1)+' of '+list.length;
 const own=owns(k,it.id),eq=(k==='bike'?EQ.bike:EQ.rider)===it.id;
 $('sPrice').textContent=own?(eq?'Riding now':'Owned'):(it.price?fmt(it.price)+' coins':'Free');$('sPrice').className='sprice'+(own?' own':'');
 if(k==='bike'){$('sStats').innerHTML=bar('Top speed',it.top/88,Math.round(it.top*3.6)+' km/h')+bar('Accel',it.acc/15,'')+bar('Grip',it.grip/15.5,'')+bar('Nitro',it.tank/1.6,'');
  swatches($('sSw1'),'Paint',it.paints,EQ.paint[it.id]||0,i=>{EQ.paint[it.id]=i;saveEQ();renderShop();});$('sSw2').textContent='';buildPlayer(it.id,EQ.rider);}
 else{$('sStats').textContent='';const p=document.createElement('p');p.className='sdesc';p.textContent=RIDER_TXT[it.id]||'';$('sStats').append(p);
  const sc=EQ.suit[it.id]||{s:0,h:0};
  swatches($('sSw1'),'Suit',it.suits,sc.s,i=>{EQ.suit[it.id]=Object.assign({s:0,h:0},EQ.suit[it.id],{s:i});saveEQ();renderShop();});
  swatches($('sSw2'),'Helmet',it.helms,sc.h,i=>{EQ.suit[it.id]=Object.assign({s:0,h:0},EQ.suit[it.id],{h:i});saveEQ();renderShop();});buildPlayer(EQ.bike,it.id);}
 const b=$('bShopAct');b.disabled=false;$('sMsg').textContent='';
 if(own){b.textContent=eq?'Selected ✓':'Select';b.disabled=eq;}
 else if(myCoins()>=it.price){b.textContent='Buy · '+fmt(it.price);}
 else{b.textContent='Need '+fmt(it.price-myCoins())+' more';b.disabled=true;}
 coinText();}
async function shopAct(){const k=shop.kind,it=(k==='bike'?BIKES:RIDERS)[shop.i],b=$('bShopAct');
 if(owns(k,it.id)){if(k==='bike')EQ.bike=it.id;else EQ.rider=it.id;saveEQ();renderShop();tone(500,800,.12,.15,'triangle');return;}
 if(!shop.armed){shop.armed=true;b.textContent='Tap again to buy';clearTimeout(shop.armTO);shop.armTO=setTimeout(()=>{if(shop.armed)renderShop();},3000);return;}
 shop.armed=false;b.disabled=true;b.textContent='Buying…';
 const res=await buyItem(k,it);
 if(res.ok){if(k==='bike')EQ.bike=it.id;else EQ.rider=it.id;saveEQ();renderShop();$('sMsg').textContent=it.name+' is yours!';initAudio();tone(520,1250,.25,.25,'triangle');setTimeout(()=>tone(780,1560,.25,.2,'triangle'),120);}
 else{renderShop();$('sMsg').textContent=res.why;}}
async function buyItem(kind,it){
 if(NET.mode==='online'&&NET.me){const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',NET.user.uid),key=kind==='bike'?'bikes':'riders';
  try{const res=await F.runTransaction(NET.fb.db,async tx=>{const s=await tx.get(ref);const d=s.data();const lst=d[key]||[];
    if(lst.includes(it.id))return{d,upd:{}};if((d.coins||0)<it.price)throw{code:'coins'};
    const upd={coins:d.coins-it.price,[key]:lst.concat([it.id]),buy:it.id,updated:F.serverTimestamp()};tx.update(ref,upd);return{d,upd};});
   NET.me=Object.assign({},res.d,res.upd);delete NET.me.updated;return{ok:true};}
  catch(e){return{ok:false,why:e&&e.code==='coins'?'Not enough coins.':errText(e)};}}
 if(GUEST.coins<it.price)return{ok:false,why:'Not enough coins.'};
 GUEST.coins-=it.price;GUEST[kind==='bike'?'bikes':'riders'].push(it.id);saveGuest();return{ok:true};}

/* ---------- map & weather ---------- */
function renderMapOv(){const mc=$('mapCards');mc.textContent='';
 Object.keys(MAPS).forEach(id=>{const m=MAPS[id];const b=document.createElement('button');b.className='mcard'+(EQ.map===id?' on':'');b.setAttribute('aria-pressed',EQ.map===id);
  const th=document.createElement('span');th.className='mth';th.style.background=m.thumb;const nm=document.createElement('b');nm.textContent=m.name;b.append(th,nm);
  b.onclick=()=>{EQ.map=id;saveEQ();W.setMap(id);renderMapOv();};mc.append(b);});
 document.querySelectorAll('#mapOv .seg').forEach(sg=>{const k=sg.dataset.k;sg.querySelectorAll('button').forEach(bt=>{const v=bt.dataset.v;const on=k==='rain'?String(EQ.rain)===v:EQ[k]===v;bt.classList.toggle('on',on);bt.setAttribute('aria-pressed',on);});});}
document.querySelectorAll('#mapOv .seg button').forEach(bt=>bt.addEventListener('click',()=>{const k=bt.parentElement.dataset.k,v=bt.dataset.v;
 if(k==='rain')EQ.rain=v==='true';else EQ[k]=v;saveEQ();
 if(k==='q'){W.setQuality(v);resize();built='';equipped();cars.forEach(c=>c.blob.visible=!W.shadows);}else W.setAtmos(EQ.time,EQ.rain);renderMapOv();}));

/* ---------- online: Firebase ---------- */
const NET={mode:'loading',fb:null,user:null,me:null};
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
let authMode='in',pendingName='',lbBack='menuOv';
const authMsg=(txt,err)=>{const m=$('authMsg');m.textContent=txt||'';m.classList.toggle('err',!!err);};
function authBusy(on,txt){for(const el of $('authForm').querySelectorAll('input,button'))el.disabled=on;if(txt!==undefined)authMsg(txt);}
function cleanName(s){return String(s||'').replace(/[<>\u0000-\u001f]/g,'').replace(/\s+/g,' ').trim().slice(0,16);}
const AVC=['#7243c4','#2f7de1','#27a884','#c9283e','#f08a24','#b8407a','#3a6fd0'];
const avCol=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return AVC[h%AVC.length];};
function errText(e){const c=(e&&e.code)||'';
 if(c.includes('invalid-email'))return'That email address is not valid.';
 if(c.includes('email-already-in-use'))return'This email already has an account. Sign in instead.';
 if(c.includes('weak-password'))return'Password needs at least 6 characters.';
 if(c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')||c.includes('invalid-login'))return'Email or password is wrong.';
 if(c.includes('too-many-requests'))return'Too many tries. Wait a minute and try again.';
 if(c.includes('network')||c.includes('unavailable'))return'No internet connection.';
 if(c.includes('permission-denied'))return'The server refused this. The Firestore rules need updating.';
 if(c.includes('operation-not-allowed'))return'Email sign-in is turned off in Firebase Authentication.';
 return'Something went wrong. Try again.';}
function setAuthMode(m){authMode=m;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
 $('fName').hidden=m!=='up';$('bForgot').hidden=m!=='in';$('bAuth').textContent=m==='up'?'Create account':'Sign in';
 $('iPass').autocomplete=m==='up'?'new-password':'current-password';authMsg('');}
function netFail(why){NET.mode='guest';authBusy(true);$('netBtns').hidden=false;$('bRetry').disabled=false;$('bOffline').disabled=false;
 authMsg(why==='setup'?'Online play is not set up yet (config.js is empty). You can still play offline.':'Could not reach the server. Check your internet, or play offline.',true);show('authOv');}
async function netInit(){NET.mode='loading';$('netBtns').hidden=true;show('authOv');authBusy(true,'Connecting…');
 const cfg=window.HR_FIREBASE;if(!cfg||!cfg.apiKey||/PASTE/i.test(cfg.apiKey)){netFail('setup');return;}
 try{if(!NET.fb){const [A,U,F]=await Promise.all([import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
   const app=A.initializeApp(cfg);NET.fb={U,F,auth:U.getAuth(app),db:F.getFirestore(app)};NET.col=F.collection(NET.fb.db,'hr_players');
   U.onAuthStateChanged(NET.fb.auth,u=>onAuth(u));}
  else onAuth(NET.fb.auth.currentUser);}
 catch(e){netFail('offline');}}
async function onAuth(u){NET.user=u;NET.me=null;
 if(!u){NET.mode='loading';$('netBtns').hidden=true;authBusy(false,'');setAuthMode(authMode);if(state==='menu'||state==='over'||state==='shop')show('authOv');return;}
 authBusy(true,'Loading your rider profile…');show('authOv');
 try{const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',u.uid);let snap=await F.getDoc(ref);
  if(!snap.exists()){const nm=cleanName(pendingName)||('Rider '+u.uid.slice(0,4));
   await F.setDoc(ref,{name:nm.length<3?'Rider '+u.uid.slice(0,4):nm,pid:u.uid.slice(0,8).toUpperCase(),best:0,bike:'',rides:0,dist:0,top:0,nears:0,coins:START_COINS,bikes:['scout'],riders:['rafi'],buy:'',created:F.serverTimestamp(),updated:F.serverTimestamp()});
   snap=await F.getDoc(ref);}
  else if(snap.data().coins===undefined){await F.updateDoc(ref,{coins:START_COINS,bikes:['scout'],riders:['rafi'],buy:'',updated:F.serverTimestamp()});snap=await F.getDoc(ref);}
  NET.me=snap.data();NET.mode='online';pendingName='';$('iPass').value='';authBusy(false,'');
  if(state==='menu'||state==='shop')toMenu();}
 catch(e){authBusy(true);$('netBtns').hidden=false;$('bRetry').disabled=false;$('bOffline').disabled=false;authMsg(errText(e),true);}}
async function saveRide(r){const F=NET.fb.F,ref=F.doc(NET.fb.db,'hr_players',NET.user.uid);
 try{const res=await F.runTransaction(NET.fb.db,async tx=>{const s=await tx.get(ref);const d=s.data();const nb=r.score>(d.best||0);
   const upd={rides:(d.rides||0)+1,dist:(d.dist||0)+r.dist,nears:(d.nears||0)+r.nears,top:Math.max(d.top||0,r.top),coins:(d.coins||0)+r.coins,updated:F.serverTimestamp()};
   if(nb){upd.best=r.score;upd.bike=r.bike;}tx.update(ref,upd);return{d,upd,nb};});
  NET.me=Object.assign({},res.d,res.upd);delete NET.me.updated;
  return{ok:true,newBest:res.nb,rank:await myRank()};}
 catch(e){return{ok:false,why:errText(e)};}}
async function myRank(){try{const F=NET.fb.F;const c=await F.getCountFromServer(F.query(NET.col,F.where('best','>',Number(NET.me.best)||0)));return c.data().count+1;}catch(e){return null;}}
function renderChip(){const on=NET.mode==='online'&&NET.me;const nm=on?String(NET.me.name||'Rider'):'Offline rider';
 $('mName').textContent=nm;$('mSub').textContent=on?'ID '+NET.me.pid+' · Best '+fmt(NET.me.best):'Tap to sign in';
 $('mAv').textContent=nm.charAt(0).toUpperCase()||'R';$('mAv').style.background=avCol(on?NET.user.uid:'x');$('bLB').hidden=!on;coinText();}
function lbRow(r,me){const li=document.createElement('li');if(r.rank<=3)li.className='r'+r.rank;if(me)li.classList.add('me');
 const rk=document.createElement('span');rk.className='rk';rk.textContent=r.rank;
 const nm=document.createElement('span');nm.className='nm';const b=document.createElement('b');b.textContent=String(r.name||'Rider')+(me?' (you)':'');
 const sm=document.createElement('small');const bike=BIKES.some(x=>x.name===r.bike)?' · '+r.bike:'';sm.textContent='ID '+String(r.pid||'')+bike;nm.append(b,sm);
 const sc=document.createElement('span');sc.className='sc';sc.textContent=fmt(r.best);li.append(rk,nm,sc);return li;}
function lbNote(txt){const ol=$('lbList');ol.textContent='';const li=document.createElement('li');li.className='note';li.textContent=txt;ol.append(li);}
async function loadLB(){$('lbMine').textContent='';lbNote('Loading the leaderboard…');
 try{const F=NET.fb.F;const qs=await F.getDocs(F.query(NET.col,F.where('best','>',0),F.orderBy('best','desc'),F.limit(50)));
  const ol=$('lbList');ol.textContent='';let i=0,mine=0;
  qs.forEach(s=>{i++;const me=s.id===NET.user.uid;if(me)mine=i;ol.append(lbRow(Object.assign({rank:i},s.data()),me));});
  if(!i)lbNote('No scores yet. Finish a ride to be the first on the board!');
  const best=Number(NET.me.best)||0;
  if(mine)$('lbMine').textContent='You are #'+mine+' in the world';
  else if(best<=0)$('lbMine').textContent='Finish a ride to get on the board.';
  else{$('lbMine').textContent='Your best '+fmt(best)+' · finding your rank…';const r=await myRank();$('lbMine').textContent='Your best '+fmt(best)+(r?' · world rank #'+fmt(r):'');}}
 catch(e){lbNote('Could not load the leaderboard. '+errText(e));}}
function openLB(back){if(NET.mode!=='online')return;lbBack=back;show('lbOv');loadLB();}
function openProfile(){if(NET.mode!=='online'||!NET.me){netInit();return;}const m=NET.me;
 $('pName').textContent=String(m.name||'Rider');$('pId').textContent=String(m.pid||'');$('pAv').textContent=String(m.name||'R').charAt(0).toUpperCase();$('pAv').style.background=avCol(NET.user.uid);
 $('pBest').textContent=fmt(m.best);$('pRides').textContent=fmt(m.rides);$('pDist').textContent=((Number(m.dist)||0)/1000).toFixed(1)+' km';$('pCoins').textContent=fmt(m.coins);
 $('pGarage').textContent=(m.bikes||[]).length+'/'+BIKES.length+' · '+(m.riders||[]).length+'/'+RIDERS.length;$('pRank').textContent='…';
 show('profOv');myRank().then(r=>{$('pRank').textContent=r&&Number(m.best)>0?'#'+fmt(r):'—';});}

$('authForm').addEventListener('submit',async e=>{e.preventDefault();if(!NET.fb||NET.mode==='guest')return;
 const em=$('iEmail').value.trim(),pw=$('iPass').value;
 if(authMode==='up'){const nm=cleanName($('iName').value);if(nm.length<3){authMsg('Player name needs 3 to 16 letters.',true);return;}pendingName=nm;}
 if(!em){authMsg('Enter your email.',true);return;}if(pw.length<6){authMsg('Password needs at least 6 characters.',true);return;}
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 authBusy(true,authMode==='up'?'Creating your account…':'Signing in…');
 try{const U=NET.fb.U;if(authMode==='up')await U.createUserWithEmailAndPassword(NET.fb.auth,em,pw);else await U.signInWithEmailAndPassword(NET.fb.auth,em,pw);}
 catch(err){authBusy(false);authMsg(errText(err),true);}});
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>setAuthMode(b.dataset.m)));
$('bForgot').addEventListener('click',async()=>{if(!NET.fb)return;const em=$('iEmail').value.trim();if(!em){authMsg('Type your email first, then tap Forgot password.',true);return;}
 try{await NET.fb.U.sendPasswordResetEmail(NET.fb.auth,em);authMsg('Password reset email sent. Check your inbox.');}catch(e){authMsg(errText(e),true);}});
$('bRetry').addEventListener('click',()=>{if(NET.fb&&NET.user)onAuth(NET.user);else netInit();});
$('bOffline').addEventListener('click',()=>{NET.mode='guest';toMenu();});
$('bChip').addEventListener('click',()=>{if(NET.mode==='online')openProfile();else netInit();});
$('bLB').addEventListener('click',()=>openLB('menuOv'));
$('bOverLB').addEventListener('click',()=>openLB('overOv'));
$('bLBBack').addEventListener('click',()=>show(lbBack));
$('bLBRefresh').addEventListener('click',loadLB);
$('bProfBack').addEventListener('click',toMenu);
$('bSignOut').addEventListener('click',async()=>{try{await NET.fb.U.signOut(NET.fb.auth);}catch(e){}setAuthMode('in');show('authOv');});
$('bCopyId').addEventListener('click',e=>{const b=e.currentTarget;const id=$('pId').textContent;const done=()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1400);};
 try{navigator.clipboard.writeText(id).then(done,()=>{b.textContent='ID '+id;});}catch(_){b.textContent='ID '+id;}});
$('bEditName').addEventListener('click',()=>{$('iNewName').value=String(NET.me.name||'');$('nameMsg').textContent='';show('nameOv');});
$('bNameCancel').addEventListener('click',openProfile);
$('nameForm').addEventListener('submit',async e=>{e.preventDefault();const nm=cleanName($('iNewName').value),msg=$('nameMsg');
 if(nm.length<3){msg.textContent='Player name needs 3 to 16 letters.';msg.classList.add('err');return;}
 $('bSaveName').disabled=true;msg.textContent='Saving…';msg.classList.remove('err');
 try{const F=NET.fb.F;await F.updateDoc(F.doc(NET.fb.db,'hr_players',NET.user.uid),{name:nm,updated:F.serverTimestamp()});NET.me.name=nm;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();openProfile();}
 catch(err){msg.textContent=errText(err);msg.classList.add('err');}
 $('bSaveName').disabled=false;});
let installEv=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;$('bInstall').hidden=false;});
$('bInstall').addEventListener('click',async()=>{if(!installEv)return;installEv.prompt();try{await installEv.userChoice;}catch(e){}installEv=null;$('bInstall').hidden=true;});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- per-frame ---------- */
function update(dt){
 const Bk=BK(EQ.bike);
 if(state==='count'){countT-=dt;const n=Math.ceil(countT);if(n!==lastN&&n>0){lastN=n;cdShow(String(n));tone(440,440,.14,.18,'square');}
  if(countT<=0){state='play';cdShow('Go!');tone(880,880,.3,.2,'square');}}
 if(state==='play'){
  const steer=steerInput(),manual=CTL.gas==='button';
  boost=keys.n&&nitro>.5;
  const top=Bk.top*(boost?1.3:1);
  if(keys.b)speed=Math.max(manual?0:8,speed-30*dt);
  else if(!manual||keys.g||boost){if(speed<top)speed=Math.min(top,speed+Bk.acc*(boost?2.4:1)*(1-.55*speed/top)*dt);else speed=Math.max(top,speed-10*dt);}
  else speed=Math.max(0,speed-(3+speed*.05)*dt);
  if(boost)nitro=Math.max(0,nitro-dt*26/Bk.tank);
  const lat=Bk.grip*W.grip*({slow:.8,normal:1,fast:1.2}[CTL.steerSpd]||1)*(.45+.55*Math.min(1,speed/40))*Math.min(1,speed/10);
  vx+=(steer*lat-vx)*Math.min(1,dt*7*W.grip);px+=vx*dt;
  if(Math.abs(px)>XLIM){const sd=Math.sign(px);px=sd*XLIM;if(Math.sign(vx)===sd)vx=0;if(Math.abs(steer)>.3&&Math.sign(steer)===sd){speed=Math.max(manual?0:8,speed*(1-.9*dt));shake=Math.max(shake,.06);}}
  const d=speed*dt;dist+=d;score+=d*(boost?1.5:1);topSpd=Math.max(topSpd,speed);
  spawnAcc+=d;const gap=Math.max(12,38-dist/170);
  if(spawnAcc>gap){if(cars.length<Math.min(18,7+dist/450)&&spawnCar(-250))spawnAcc=0;else spawnAcc=gap*.75;}
  canAcc+=d;if(canAcc>340){canAcc=rnd(0,90);spawnCan(-240);}
  coinAcc+=d;if(coinAcc>230){coinAcc=rnd(0,80);spawnCoinRow(-235);}
 }else boost=false;
 if(state==='crash'){crashT+=dt;speed=Math.max(0,speed-(speed*1.6+10)*dt);px=Math.max(-7,Math.min(7,px+crashDir*Math.max(0,1.2-crashT)*3*dt));
  lean.rotation.z+=(-crashDir*1.45-lean.rotation.z)*Math.min(1,dt*5);bikeRoot.rotation.y+=crashDir*Math.max(0,1-crashT)*2.4*dt;if(crashT>1.6)showOver();}
 if(state==='menu')speed=14;if(state==='shop')speed=0;
 const d=speed*dt;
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
   if(dx<0&&dz<0){crash(c);break;}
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

 boostVis+=((boost?1:0)-boostVis)*Math.min(1,dt*4);
 lineM.opacity=boostVis*.55;const showL=boostVis>.02;
 for(const L of lines){L.m.visible=showL;L.m.position.z+=speed*dt*1.8;L.m.position.x=camX+L.ox;if(L.m.position.z>8)setLine(L,false);}

 if(state!=='crash'&&state!=='over'){lean.rotation.z=-vx*.045;bikeRoot.rotation.y=-vx*.012;}
 bikeRoot.position.x=px;
 if(PB){for(const w of PB.wheels)w.rotation.x-=speed*dt/PB.R;const show=state==='menu'||state==='shop';PB.rider.visible=!(CTL.cam==='helmet'&&(state==='play'||state==='count'||state==='paused'));for(const h of PB.heads)h.visible=show;headGlow.opacity=W.head*.85;tailGlow.opacity=Math.min(.8,.15+dark*.6);}

 /* camera */
 const asp=VW_/VH_;
 if(state==='menu'||state==='shop'){orbit+=dt*(state==='shop'?.3:.2);const sh=state==='shop',r=sh?(asp<1?7.2:5.9):4.8,a=orbit+(sh?.9:.6);
  camera.position.set(Math.sin(a)*r,sh?1.7:1.5,Math.cos(a)*r);camera.lookAt(0,sh&&asp>1.6&&VH_<470?.5:.72,0);
  const f=asp<1?62:(sh?38:42);if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix();}
  if(sh)camera.setViewOffset(VW_,VH_,0,VH_*(asp<1?.2:asp>1.6&&VH_<470?.04:.15),VW_,VH_);
  else if(asp>1.1)camera.setViewOffset(VW_,VH_,VW_*.2,VH_*.04,VW_,VH_);else camera.setViewOffset(VW_,VH_,0,VH_*.18,VW_,VH_);}
 else{camera.clearViewOffset();const pr=Math.max(0,Math.min(1,(1.2-asp)/.7)),sr=speed/80;
  camX+=(px*.72-camX)*Math.min(1,dt*4);
  const sx=(Math.random()-.5)*shake,sy=(Math.random()-.5)*shake,cm=(state==='crash'||state==='over')&&CTL.cam==='helmet'?'chase':CTL.cam;let fov;
  if(cm==='helmet'&&PB){fov=76+pr*14+sr*8+boostVis*6;const hp=PB.seat.clone().add(new THREE.Vector3(0,.74,.1));lean.localToWorld(hp);
   camera.position.set(hp.x+sx*.3,hp.y+sy*.3,hp.z);camera.lookAt(hp.x+vx*.25,hp.y-6.6,hp.z-30);camera.rotateZ(lean.rotation.z*.85);}
  else if(cm==='top'){fov=54+pr*14;camera.position.set(camX*.6+sx,12.5+pr*5+sy,6.5+pr*4);camera.lookAt(camX*.6,0,-5.5);}
  else{const c=CAMP[cm]||CAMP.chase;fov=c[3]+pr*18+sr*9+boostVis*7;
   camera.position.set(camX+sx,c[1]+pr*1.9+sy,c[0]+pr*4.2-sr*.6+boostVis*.5);camera.lookAt(px*.85,c[2]-pr*.6,-12);camera.rotateZ(lean.rotation.z*.12);}
  if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
  shake*=Math.pow(.03,dt);}
 /* headlight */
 if(PB&&PB.lights.length&&W.head>0){const hp=PB.lights[0].clone();lean.localToWorld(hp);W.spot.position.copy(hp);W.spot.target.position.set(px+vx*.4,0,-26);W.spot.intensity=W.head*2.8;}else W.spot.intensity=0;

 engine();
 hudT+=dt;if(hudT>.07&&!hud.hidden){hudT=0;const top=Bk.top*1.3;hSpd.textContent=Math.round(speed*3.6);arc.setAttribute('stroke-dashoffset',(100-Math.min(100,speed/top*100)).toFixed(1));arc.setAttribute('stroke',boost?'#2fd6ff':'#ff6b35');
  hScore.textContent=fmt(score);hDist.textContent=(dist/1000).toFixed(2)+' km';hCoin.textContent=fmt(rideCoins*2);nFill.style.width=nitro.toFixed(0)+'%';hNit.textContent=Math.round(nitro)+'%';}
}

let last=performance.now();
const dKnob=$('dKnob'),tKnob=$('tKnob');
function tick(dt){TILT.val+=(TILT.raw-TILT.val)*Math.min(1,dt*14);
 if(!$('ctlOv').hidden&&CTL.steer==='tilt'){const mx={low:.57,medium:.37,high:.24}[CTL.tiltSens]||.37;tKnob.style.left=(50+Math.max(-1,Math.min(1,(TILT.val-CTL.center)/mx))*48)+'%';}
 if(!hud.hidden&&(CTL.steer==='drag'||CTL.steer==='tilt'))dKnob.style.transform='translateX('+(steerInput()*61).toFixed(1)+'px)';}
function loop(now){requestAnimationFrame(loop);let dt=(now-last)/1000;last=now;if(!(dt>0))dt=0;if(dt>.05)dt=.05;
 tick(dt);if(state!=='paused'){t+=dt;update(dt);}renderer.render(scene,camera);}
function resize(){VW_=stage.clientWidth||innerWidth;VH_=stage.clientHeight||innerHeight;renderer.setSize(VW_,VH_,false);camera.aspect=VW_/VH_;camera.updateProjectionMatrix();}
const ro=new ResizeObserver(resize);ro.observe(stage);addEventListener('resize',resize);

/* ---------- input ---------- */
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowDown:'b',KeyS:'b',Space:'n',ShiftLeft:'n',ShiftRight:'n',ArrowUp:'g',KeyW:'g'};
const typing=()=>document.activeElement&&document.activeElement.tagName==='INPUT';
addEventListener('keydown',e=>{if(typing())return;const k=KM[e.code];
 if(k&&(state==='play'||state==='count')){keys[k]=true;e.preventDefault();return;}
 if(state==='shop'&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){shopStep(e.code==='ArrowLeft'?-1:1);e.preventDefault();return;}
 if(e.code==='KeyP'||e.code==='Escape'){if(state==='play'||state==='count')pause();else if(state==='paused')resume();else if(state==='shop')toMenu();return;}
 if(e.code==='KeyM'){toggleMute();return;}
 if(e.code==='KeyC'&&(state==='play'||state==='count')){cycleCam();return;}
 if(e.code==='Enter'&&(!document.activeElement||document.activeElement===document.body)){if(!$('menuOv').hidden||!$('overOv').hidden){e.preventDefault();startRide();}}});
addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
addEventListener('touchstart',()=>{document.body.classList.add('touch');window.hrLayout();},{once:true,passive:true});
document.addEventListener('focusout',()=>setTimeout(window.hrLayout,350));
document.querySelectorAll('.cb[data-k],.zone[data-k]').forEach(b=>{const k=b.dataset.k;
 const on=e=>{e.preventDefault();if(state!=='play'&&state!=='count')return;keys[k]=true;b.classList.add('down');try{b.setPointerCapture(e.pointerId);}catch(_){}};
 const off=()=>{keys[k]=false;b.classList.remove('down');};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off);
 b.addEventListener('contextmenu',e=>e.preventDefault());});
$('hud').addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
function shopStep(dir){const n=(shop.kind==='bike'?BIKES:RIDERS).length;shop.i=(shop.i+dir+n)%n;renderShop();tone(400,520,.06,.08,'triangle');}
$('bPrev').addEventListener('click',()=>shopStep(-1));$('bNext').addEventListener('click',()=>shopStep(1));
$('bShopAct').addEventListener('click',shopAct);$('bShopBack').addEventListener('click',toMenu);
$('bGarage').addEventListener('click',()=>openShop('bike'));$('bRiders').addEventListener('click',()=>openShop('rider'));
$('bMapW').addEventListener('click',()=>{renderMapOv();show('mapOv');});$('bMapBack').addEventListener('click',toMenu);
$('bCtl').addEventListener('click',()=>openCtl('menuOv'));$('bCtl2').addEventListener('click',()=>openCtl('pauseOv'));
$('bCtlBack').addEventListener('click',()=>{applyCTL();if(ctlBack==='menuOv')toMenu();else show(ctlBack);});
document.querySelectorAll('#ctlOv .seg button').forEach(bt=>bt.addEventListener('click',()=>{const k=bt.parentElement.dataset.c,v=bt.dataset.v;CTL[k]=v;saveCTL();applyCTL();
 if(k==='steer'&&v==='tilt')tiltStart().then(renderCtl);renderCtl();}));
$('bCenter').addEventListener('click',e=>{CTL.center=TILT.val;saveCTL();const b=e.currentTarget;b.textContent='Center set ✓';setTimeout(()=>b.textContent='Set center',1400);});
$('bCam').addEventListener('click',e=>{cycleCam();e.currentTarget.blur();});
const dz=$('dragZ');
dz.addEventListener('pointerdown',e=>{e.preventDefault();if(state!=='play'&&state!=='count')return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{dz.setPointerCapture(e.pointerId);}catch(_){}});
dz.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;dragV=Math.max(-1,Math.min(1,contentDX(e.clientX-drag.x,e.clientY-drag.y)/70));});
const dragEnd=e=>{if(drag&&e.pointerId===drag.id){drag=null;dragV=0;}};
dz.addEventListener('pointerup',dragEnd);dz.addEventListener('pointercancel',dragEnd);dz.addEventListener('lostpointercapture',dragEnd);
const flipIt=e=>{window.hrFlip=!window.hrFlip;S.set('hr_flip',window.hrFlip?'1':'0');window.hrLayout();e.currentTarget.blur();};
$('bFlip').addEventListener('click',flipIt);$('bFlip2').addEventListener('click',flipIt);
$('bStart').addEventListener('click',startRide);
$('bAgain').addEventListener('click',startRide);
$('bMenu').addEventListener('click',toMenu);
$('bResume').addEventListener('click',resume);
$('bQuit').addEventListener('click',toMenu);
$('bPause').addEventListener('click',e=>{pause();e.currentTarget.blur();});
$('bMute').addEventListener('click',e=>{toggleMute();e.currentTarget.blur();});

fixEquip();equipped();applyCTL();muteIcon();setAuthMode('in');resize();requestAnimationFrame(loop);netInit();
window.__hr={get state(){return state},get px(){return px},get speed(){return speed},EQ,GUEST,NET,W,CTL,TILT,openShop,startRide,toMenu,applyCTL};
})();
