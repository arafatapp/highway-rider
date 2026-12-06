/* Highway Rider — garage showroom: the lobby scene with a turning podium */
(function(){
'use strict';
const T=THREE,C=HRM.C;
function ctex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
function create(renderer){
 const S={};const scene=new T.Scene();S.scene=scene;
 scene.background=C(0x0c0912);scene.fog=new T.Fog(0x0c0912,9,24);
 const cam=new T.PerspectiveCamera(34,1,.1,80);S.cam=cam;
 /* studio reflections: soft boxes */
 const es=new T.Scene();es.background=new T.Color(0x0a0810);
 [[7,1.4,0,6,0,0xffffff],[1.4,5,-6,2.2,2,0xffe4c8],[1.4,5,6,2.2,2,0xc8e4ff],[9,1,0,2.4,-7,0xff7a45],[9,.8,0,.6,7,0x6a5cff]].forEach(([w,h,x,y,z,c])=>{
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,1,0);es.add(m);});
 const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;S.env=scene.environment;
 /* floor with a ring grid */
 const ft=ctex(512,512,(g,w)=>{const c=w/2;g.fillStyle='#120e19';g.fillRect(0,0,w,w);g.strokeStyle='rgba(255,140,90,.10)';g.lineWidth=2;
  for(let r=40;r<c;r+=36){g.beginPath();g.arc(c,c,r,0,7);g.stroke();}g.strokeStyle='rgba(120,160,255,.07)';for(let k=0;k<24;k++){const a=k/24*Math.PI*2;g.beginPath();g.moveTo(c+Math.cos(a)*40,c+Math.sin(a)*40);g.lineTo(c+Math.cos(a)*c,c+Math.sin(a)*c);g.stroke();}});
 const floor=new T.Mesh(new T.CircleGeometry(16,72),new T.MeshStandardMaterial({map:ft,roughness:.62,metalness:.25,envMapIntensity:.25}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 /* back wall with light strips */
 const wall=new T.Mesh(new T.CylinderGeometry(13,13,9,72,1,true),new T.MeshStandardMaterial({color:C(0x17121f),roughness:.8,side:T.BackSide}));wall.position.y=4.5;scene.add(wall);
 const stripM=new T.MeshBasicMaterial({toneMapped:false});stripM.color=C(0x6b4cff);
 for(let k=0;k<16;k++){const a=-Math.PI*.95+k/15*Math.PI*.9;const m=new T.Mesh(new T.BoxGeometry(.12,5.5,.05),stripM);m.position.set(Math.sin(a)*12.85,3.6,Math.cos(a)*12.85);m.lookAt(0,3.6,0);scene.add(m);}
 /* podium */
 const turn=new T.Group();scene.add(turn);S.turn=turn;
 const pod=new T.Mesh(new T.CylinderGeometry(2.2,2.38,.22,80),new T.MeshStandardMaterial({color:C(0x2b2433),roughness:.3,metalness:.7,envMapIntensity:.55}));pod.position.y=.11;pod.receiveShadow=true;pod.castShadow=true;scene.add(pod);
 const top=new T.Mesh(new T.CircleGeometry(2.18,80),new T.MeshStandardMaterial({map:ctex(256,256,(g,w)=>{const c=w/2;g.fillStyle='#231d2c';g.fillRect(0,0,w,w);g.strokeStyle='rgba(255,255,255,.06)';for(let r=10;r<c;r+=10){g.beginPath();g.arc(c,c,r,0,7);g.stroke();}}),roughness:.72,metalness:.2,envMapIntensity:.25}));
 top.rotation.x=-Math.PI/2;top.position.y=.222;top.receiveShadow=true;turn.add(top);
 const ringM=new T.MeshBasicMaterial({toneMapped:false});ringM.color=C(0xff6b35);const ring2=new T.MeshBasicMaterial({toneMapped:false});ring2.color=C(0x2fd6ff);
 const r1=new T.Mesh(new T.TorusGeometry(2.25,.03,8,140),ringM);r1.rotation.x=Math.PI/2;r1.position.y=.2;scene.add(r1);
 const r2=new T.Mesh(new T.TorusGeometry(2.4,.018,8,140),ring2);r2.rotation.x=Math.PI/2;r2.position.y=.02;scene.add(r2);
 S.slot=new T.Group();S.slot.position.y=.222;turn.add(S.slot);
 /* lights */
 scene.add(new T.HemisphereLight(0xcfc6ff,0x1a1020,.38));
 const key=new T.SpotLight(0xffffff,2.1,30,.5,.6,1);key.position.set(3.6,6.8,4.6);key.target.position.set(0,.6,0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.normalBias=.02;scene.add(key,key.target);
 const fill=new T.DirectionalLight(0xffe6d0,.5);fill.position.set(-5,3,3);scene.add(fill);
 const rimA=new T.PointLight(0xff7a3d,5,11,1.6);rimA.position.set(-3.4,2.3,-3);scene.add(rimA);
 const rimB=new T.PointLight(0x3dc8ff,5,11,1.6);rimB.position.set(3.4,2.3,-3);scene.add(rimB);
 /* view */
 S.yaw=.75;S.auto=true;S.idle=0;
 S.drag=d=>{S.yaw+=d;S.auto=false;S.idle=0;};
 /* close-up on the rider's face: S.zoomOn turns it on, S.focusObj is the head */
 S.zoomOn=false;S.zoom=0;S.focusObj=null;const fp=new T.Vector3(),cp=new T.Vector3(),lp=new T.Vector3();
 S.update=(dt,w,h,layout)=>{S.idle+=dt;if(!S.auto&&S.idle>4)S.auto=true;
  S.zoom+=((S.zoomOn&&S.focusObj?1:0)-S.zoom)*Math.min(1,dt*3.5);
  if(S.auto){if(S.zoomOn){const tg=Math.PI-.38;let d=(tg-S.yaw)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;S.yaw+=d*Math.min(1,dt*2.2);}else S.yaw+=dt*.32;}
  turn.rotation.y=S.yaw;
  const asp=w/h,narrow=asp<1;cam.aspect=asp;const f=narrow?52:30;if(cam.fov!==f)cam.fov=f;
  const rd=layout==='rider',dist=narrow?(rd?9.8:8.6):(rd?8.9:6.6);cp.set(0,narrow?2.3:(rd?1.95:1.55),dist);lp.set(0,narrow?.7:(rd?1.02:.78),0);
  if(S.zoom>.001&&S.focusObj){S.focusObj.getWorldPosition(fp);const z=S.zoom*S.zoom*(3-2*S.zoom);
   cp.lerp(fp.clone().add(new T.Vector3(0,.1,narrow?2.7:2.0)),z);lp.lerp(fp.clone().add(new T.Vector3(0,.01,0)),z);}
  cam.position.copy(cp);cam.lookAt(lp);
  const ox=narrow?0:w*-.03,oy=narrow?h*.08:h*(rd?.06:.12);cam.setViewOffset(w,h,ox,oy,w,h);cam.updateProjectionMatrix();
  ringM.color.setHSL(.05+Math.sin(performance.now()*.001)*.01,1,.55).convertSRGBToLinear();};
 return S;}
window.HRS={create};
})();
