// 의자에 앉아 떠나는 세 가지 관람: 지하(0), 하늘(1), 망원경(2).
import * as T from 'three';
import {works,halls,under,climb,bearings,byId} from './data.js';
import {Bars,weave,vec,random,smooth,clamp,damp,lerp} from './bars.js';
import {ROOM,SEA,DISPLAY,SANS,draw,write,flat,matte,mesh,plane,painting,sharpen,night} from './world.js';
import {guide} from './guide.js';
const $=s=>document.querySelector(s),tau=Math.PI*2,mod=(i,n)=>(i%n+n)%n,near=a=>Math.atan2(Math.sin(a),Math.cos(a));
const compass=['북','북동','동','남동','남','남서','서','북서'];
const STEP=6.7,LIFT=25,HANG=6.6,FAR=35;
export const order=halls.flatMap(h=>h.works);
export const homes=[{x:0,z:0,yaw:0},{x:0,z:-34,yaw:Math.PI},{x:34,z:-34,yaw:0}];
export const approach=n=>({x:homes[n].x,z:homes[n].z+(n===1?-1.15:2.05)});

function seatChair(n,scene){
 const h=halls[n],g=new T.Group(),wood=matte('#fff',{roughness:.6});scene.add(g);
 const c=weave({W:.64,D:.58,L:.42,B:.82,t:.052,colors:h.colors,spark:h.spark,seed:71+n*3,dense:.75,lines:7}).mesh(wood);c.position.y=.42;g.add(c);
 g.position.set(homes[n].x,h.h,homes[n].z);g.rotation.y=homes[n].yaw;
 if(n===0){
  // 의자를 싣고 내려가는 네모난 판
  const pad=new T.Group();g.add(pad);mesh(pad,new T.BoxGeometry(2.6,.16,2.6),matte('#17161A'),0,-.05,0).receiveShadow=true;
  const trim=new Bars();for(const s of [-1,1]){trim.bar(vec(-1.3,.035,s*1.27),vec(1.3,.035,s*1.27),.03,.06,'#D4246F');trim.bar(vec(s*1.27,.035,-1.3),vec(s*1.27,.035,1.3),.06,.03,'#D4246F')}
  const t=trim.mesh(flat('#fff',{fog:false}));t.castShadow=false;pad.add(t);
 }
 if(n===1){
  // 하늘에서 내려온 네 줄
  const rope=new Bars();for(const x of [-.31,.31])for(const z of [-.26,.26])rope.bar(vec(x,z<0?1.1:.4,z),vec(x*1.2,90,z),.018,.018,'#25246B');
  const r=rope.mesh(flat('#fff',{fog:false}));r.castShadow=false;r.frustumCulled=false;g.add(r);g.userData.rope=r;
  const beam=mesh(g,new T.CylinderGeometry(.55,1.5,16,4,1,true),flat('#fff',{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide,fog:false,alphaMap:draw(8,128,c=>{const q=c.createLinearGradient(0,0,0,128);q.addColorStop(0,'#fff');q.addColorStop(1,'#000');c.fillStyle=q;c.fillRect(0,0,8,128)})}),0,-8,0);beam.rotation.y=Math.PI/4;g.userData.beam=beam;
 }
 if(n===2){
  const pad=mesh(g,new T.BoxGeometry(3,.12,3),matte('#3a0a2c'),0,-.02,0);pad.receiveShadow=true;
  const arm=new Bars(),y='#E8DA45',m='#C2247E',b='#5BC2E7';
  arm.bar(vec(.82,0,.5),vec(.82,1.26,.5),.12,.12,y).bar(vec(.9,0,.42),vec(.9,1.5,.42),.05,.05,b).bar(vec(.72,.04,.12),vec(.86,.9,.5),.045,.045,m).bar(vec(.72,.04,.95),vec(.86,.9,.5),.045,.045,m).bar(vec(.94,1.24,.62),vec(-.1,1.24,.62),.08,.08,y).bar(vec(.94,1.12,.62),vec(.2,1.2,.62),.04,.04,b);g.add(arm.mesh(wood));
  // 망원경: 앉은 사람의 눈높이에서 도는 경통
  const s=new T.Group();s.position.set(0,1.3,.72);g.add(s);g.userData.tube=s;
  const cyl=(r1,r2,l,z,c)=>{const o=mesh(s,new T.CylinderGeometry(r1,r2,l,32),matte(c,{roughness:.45}),0,0,z);o.rotation.x=Math.PI/2;o.castShadow=true;return o};
  cyl(.1,.085,.5,-.12,'#4F0B39');cyl(.055,.07,.16,-.42,y);cyl(.15,.12,.7,.42,m);cyl(.2,.16,.85,1.15,'#4F0B39');cyl(.225,.225,.1,1.58,y);cyl(.165,.165,.06,.78,y);cyl(.125,.125,.05,.1,b);
  const glass=mesh(s,new T.CircleGeometry(.2,32),flat('#bfe9ff',{transparent:true,opacity:.75,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),0,0,1.64);glass.userData.lens=1;
  const rib=new Bars();for(const [x,q] of [[.17,.12],[-.17,.12],[.1,.19],[-.1,.19]])rib.bar(vec(x,q,.1),vec(x*1.2,q*1.2,1.55),.02,.02,x>0?b:y);s.add(rib.mesh(wood));s.rotation.set(-.62,.5,0);
 }
 return g;
}
const bare=root=>{root.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;o.geometry?.dispose();if(o.material.map&&!o.userData.work&&o.userData.work!==0)o.material.map.dispose();o.material.dispose()});root.removeFromParent()};

export function rides({scene,cam,P,world,base,hallGroup,active,others,calm,view,closer}){
 const chairs=homes.map((_,n)=>seatChair(n,scene)),ray=new T.Raycaster();
 let s=null;
 const shell=$('#ride'),foot=$('#rideFoot'),slider=$('#altitude'),lens=$('#lens'),dirs=$('#dirs'),fade=$('#fade');
 const dirButtons=compass.map((d,i)=>{const b=document.createElement('button');b.textContent=d;b.onclick=()=>turn(near((i-mod(Math.round(s.x),8))*tau/8)/(tau/8));dirs.append(b);return b});
 // 의자를 기준으로 카메라를 둔다. az 0 은 등 뒤, r 거리, h 높이
 const rig=(c,yaw,az,r,h)=>vec(c.x-Math.sin(yaw+az)*r,c.y+h,c.z-Math.cos(yaw+az)*r);
 const current=()=>s.kind===0?under[Math.round(s.y)][mod(Math.round(s.x),5)]:s.kind===1?climb[Math.round(s.y)]:bearings[mod(Math.round(s.x),8)];
 const faceNow=()=>s.kind===0?base.faces.find(o=>o.userData.work===current()):s.kind===1?s.tower.rows[Math.round(s.y)].face:s.pics[mod(Math.round(s.x),8)];
 function tower(root){
  const rows=climb.map((n,i)=>{
   const k=works[n],row=new T.Group(),side=i%2?1:-1;row.position.y=i*STEP;root.add(row);
   const plate=new T.Group();plate.position.x=side*2.95;row.add(plate);
   const pic=painting(plate,n,5.5,4.7,0,0,.09,.1),f=pic.userData;
   mesh(plate,new T.BoxGeometry(f.w+.26,f.h+.26,.08),flat('#fbfafb',{fog:false}),0,0,.05);f.face.userData.row=i;
   const copy=plane(row,5.1,4.7,flat('#fff',{fog:false,map:draw(1020,940,(c,w,h)=>{
    c.fillStyle=k.g;c.fillRect(0,0,w,h);c.fillStyle=k.i;c.fillRect(0,0,w,14);
    c.font=`210px ${DISPLAY}`;c.fillText(String(k.y),52,236);
    c.font=`700 66px ${SANS}`;c.fillText(k.t,58,356);c.font=`400 40px ${SANS}`;c.fillText(`${k.size}, 캔버스에 아크릴`,58,424);
    c.fillRect(58,474,120,8);c.font=`700 50px ${SANS}`;const y=write(c,k.name,58,570,w-116,66,2);
    c.font=`400 37px ${SANS}`;write(c,k.text.split(/\n/)[0].split(/(?<=[.?])\s/).slice(0,2).join(' '),58,y+76,w-116,57,4)})}),-side*2.95,0,.08);
   copy.userData.row=i;return {row,plate,copy,side,face:f.face};
  });
  const r=random(12),b=new Bars();
  for(let q=0;q<13;q++){const x=(q-6)*.98+(r()-.5)*.5,y0=-14+r()*8;b.bar(vec(x,y0,-.5-r()*.5),vec(x+(r()-.5)*.6,climb.length*STEP+4+r()*20,-.5-r()*.5),.03+.1*r(),.06,'#fff')}
  for(let q=0;q<climb.length*3;q++){const y=-3.3+q*STEP/3+(r()-.5),e=5.6+r()*2.4;b.bar(vec(-e,y,-.4),vec(5.6+r()*2.4,y+(r()-.5)*.6,-.4),.03+.12*r(),.05,'#fff')}
  const ink=flat('#000',{fog:false}),m=b.mesh(ink);m.castShadow=false;root.add(m);
  return {rows,ink};
 }
 // 위로 오르는 동안 가까운 것은 빠르게, 먼 것은 느리게 지나간다
 function drift(root,ink){
  const r=random(44),b=new Bars(),pos=[];
  for(let q=0;q<230;q++){const d=6+r()*46,x=(r()-.5)*(d+13)*2.1,y=-24+r()*150;if(Math.abs(x)<7.4&&d<15)continue;const p=vec(x,y,-d+5),a=r()<.72?Math.PI/2+(r()-.5)*.3:r()*3,L=1.2+r()*7;b.bar(p,p.clone().add(vec(Math.cos(a)*L,Math.sin(a)*L,(r()-.5)*2)),.02+.05*r(),.03,'#fff')}
  const m=b.mesh(ink);m.castShadow=false;m.frustumCulled=false;root.add(m);
  for(let q=0;q<9;q++){const c=weave({W:.64,D:.58,L:.42,B:.82,t:.05,colors:['#fff'],seed:200+q,dense:.5,lines:8}).mesh(s.solid??=matte('#fff',{fog:false}));c.castShadow=c.receiveShadow=false;const d=9+r()*14;c.position.set((q%2?1:-1)*(9+r()*7),6+q*12.5,-d);c.scale.setScalar(2+r()*2.6);c.userData.v=[(r()-.5)*.3,(r()-.5)*.4];root.add(c);(s.fly??=[]).push(c)}
  for(let q=0;q<900;q++){const d=5+r()*52;pos.push((r()-.5)*(d+11)*2.2,-10+r()*150,-d)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const st=new T.Points(g,new T.PointsMaterial({map:world.starMap.clone(),size:.75,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));st.frustumCulled=false;root.add(st);return st;
 }
 function start(kind){
  const v=active();guide.look(-1);
  s={kind,time:0,x:0,y:0,u:0,v:0,z:0,zoom:0,ready:false,playing:!calm,elapsed:0,exit:0,from:{p:v.p.clone(),yaw:v.body.rotation.y},duration:[7.6,6.9,4.5][kind],cam0:cam.position.clone(),q0:cam.quaternion.clone(),fov0:cam.fov};
  v.route=[];s.origin=homes[kind]&&vec(homes[kind].x,halls[kind].h,homes[kind].z);s.chair=chairs[kind];
  if(kind===0){s.zoomMax=1;base.room.visible=true}
  if(kind===1){s.idleY=s.chair.position.y;s.root=new T.Group();s.root.position.set(homes[1].x,halls[1].h+LIFT,homes[1].z-HANG);scene.add(s.root);s.tower=tower(s.root);s.stars=drift(s.root,s.tower.ink);s.root.visible=false}
  if(kind===2){
   s.eye=vec(homes[2].x,halls[2].h+6,homes[2].z);s.f={x:.5,y:.5};s.at={x:.5,y:.5};s.focal=0;s.root=new T.Group();s.root.position.copy(s.eye);s.root.visible=false;scene.add(s.root);
   s.pics=bearings.map((n,i)=>{const g=new T.Group();g.rotation.y=Math.PI-i*tau/8;s.root.add(g);const p=painting(g,n,19,19,0,0,-FAR+.1,.3);mesh(g,new T.BoxGeometry(p.userData.w+.7,p.userData.h+.7,.2),flat('#faf9fa',{fog:false}),0,0,-FAR);return p.userData.face});
   $('#scopeSpots').textContent='';
  }
  shell.hidden=false;shell.dataset.kind=kind;foot.hidden=true;dirs.hidden=kind!==2;slider.hidden=kind!==1;
  $('#west').hidden=$('#east').hidden=kind===1;
  const sign=kind===2?['−','+','축소','확대']:['↓','↑','아래로','위로'];
  $('#lower').textContent=sign[0];$('#higher').textContent=sign[1];$('#lower').setAttribute('aria-label',sign[2]);$('#higher').setAttribute('aria-label',sign[3]);
  $('#rideKick').textContent=['1관','2관','3관'][kind];$('#rideName').textContent=['지하로 내려가는 의자','하늘로 올라가는 의자','망원경 의자'][kind];
  document.body.classList.add('riding');shown='';
  if(calm)s.time=s.duration-.02;
 }
 function leave(){
  if(!s||s.exit)return;guide.stop();foot.hidden=true;
  s.exit=.001;fade.classList.add('on');lens.classList.remove('on');
 }
 function end(){
  const v=active(),k=s.kind;sharpen(null);
  {const a=approach(k);v.p.set(a.x,halls[k].h,a.z);v.body.rotation.y=homes[k].yaw;v.pose(0,0,0);v.body.visible=true;s.chair.position.y=k===1?s.idleY:halls[k].h;s.chair.rotation.set(0,homes[k].yaw,0);
   if(k===2)chairs[2].userData.tube.rotation.set(-.62,.5,0);view(homes[k].yaw+Math.PI)}
  if(s.root)bare(s.root);base.room.visible=false;hallGroup.visible=true;world.land.visible=world.air.visible=world.shards.visible=true;chairs.forEach(c=>c.visible=true);
  if(chairs[1].userData.rope)chairs[1].userData.rope.visible=chairs[1].userData.beam.visible=true;
  lens.classList.remove('on');shell.hidden=true;document.body.classList.remove('riding');s=null;
 }
 // 앉고 일어서기. q 0 은 의자 앞에 선 자세, 1 은 앉은 자세
 function settle(q,walk=1){
  const v=active(),c=s.chair,yaw=c.rotation.y,stand=vec(Math.sin(yaw)*.66,0,Math.cos(yaw)*.66).add(c.position);stand.y=c.position.y+(s.kind===1?0:.03);
  const w=smooth(walk),b=smooth(q);
  const seat=vec(c.position.x+Math.sin(yaw)*.05,c.position.y,c.position.z+Math.cos(yaw)*.05);
  v.p.lerpVectors(s.from.p,stand,w).lerp(seat,b);v.body.rotation.y=s.from.yaw+near(yaw-s.from.yaw)*w;
  return b;
 }
 const seatOn=()=>{const v=active(),c=s.chair;v.p.set(c.position.x+Math.sin(c.rotation.y)*.05,c.position.y,c.position.z+Math.cos(c.rotation.y)*.05);v.body.rotation.set(0,c.rotation.y,0)};
 const look=(p,t)=>{cam.position.copy(p);cam.lookAt(t)};
 const lens0=(f)=>{if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}};
 const theme=(n,k=0,d=null)=>{const w=works[n];P.aim(w.g,w.i,k);if(d!==null)P.to.g.lerp(night,d)};
 const dial=()=>Math.min(innerHeight*.305,innerWidth*.45);

 const tickers=[
 function(dt,t){
  const c=s.chair,v=active(),h=halls[0].h,deep=ROOM.y-2.55,yFor=lv=>deep+(1-lv)*ROOM.step;
  const go=smooth((t-2.05)/4.5),turnBack=smooth((t-2.0)/1.15),land=smooth((t-5.5)/1.9);
  c.position.y=lerp(h,yFor(s.v),go);c.rotation.y=-s.u*tau/5;
  const sit=settle((t-1.05)/.85,t/.95);v.pose(dt,t<.95?1.2:0,sit);if(t>1.95)seatOn();
  const yaw=c.rotation.y,d=vec(Math.sin(yaw),0,Math.cos(yaw)),narrow=cam.aspect<.8;
  const near=s.focal=damp(s.focal??0,s.zoom,4.5,dt);
  const az=lerp(1.75,0,turnBack),r=lerp(lerp(4.1,1.12,turnBack),lerp(6.4,-2.2,near),land),hh=lerp(lerp(1.75,4.6,turnBack),lerp(3.05,2.97,near),land);
  const eye=rig(c.position,yaw,az,r,hh),aim=c.position.clone();aim.y+=lerp(.85,.3,turnBack);
  aim.lerp(c.position.clone().addScaledVector(d,ROOM.r).setY(c.position.y+lerp(.62,2.97,near)),land);
  if(t<1.4)eye.lerp(s.cam0,1-smooth(t/1.4));look(eye,aim);
  // 가까이 갈 때는 작품이 화면에 꼭 맞는 화각을 쓴다
  const w=works[current()],f=Math.min(9.4/w.w,5.1/w.h),dist=ROOM.r+lerp(6.4,-2.2,near),fit=2*Math.atan(Math.max(w.h*f*(near>.4?1.5:1.2),w.w*f*1.12/cam.aspect)/2/dist)*180/Math.PI;
  lens0(lerp(lerp(s.fov0,58,smooth(t/1.5)),lerp(narrow?74:45,clamp(fit,18,84),near),land));
  v.body.visible=near<.35;c.visible=near<.35;base.motes.rotation.y+=dt*.02;base.labels.forEach(m=>{m.opacity=1-near});
  if(go>.3){world.land.visible=go<.62;hallGroup.visible=go<.55;chairs[1].visible=chairs[2].visible=go<.55;others(false)}
  if(t>5)theme(current(),.9,.7);else P.aim(halls[0].g,halls[0].i,0);
 },
 function(dt,t){
  const slim=cam.aspect<.95,c=s.chair,v=active(),h=halls[1].h,down=1-(1-clamp(t/2.35,0,1))**3,press=t>3.25&&t<3.75?Math.sin((t-3.25)/.5*Math.PI)*.05:0,lift=smooth((t-3.9)/2.9);
  c.position.y=lerp(lerp(s.idleY+9,h,down),h+LIFT-(slim?4.5:2.75)+s.v*STEP,lift)-press*0;c.position.x=homes[1].x;
  c.rotation.set(0,homes[1].yaw+(1-down)*2.4,Math.sin(t*2.1)*.1*(1-down)+Math.sin(s.time*.8)*.016*lift);
  const yaw=homes[1].yaw,sit=smooth((t-2.45)/.9),stand=vec(c.position.x,h,c.position.z-.66),w=smooth(t/.8);
  if(t<3.4){v.p.lerpVectors(s.from.p,stand,w).lerp(vec(c.position.x,c.position.y,c.position.z-.05),sit);v.body.rotation.set(0,s.from.yaw+near(yaw-s.from.yaw)*w,0);v.pose(dt,t<.8?.8:0,sit)}
  else{v.p.set(c.position.x,c.position.y,c.position.z-.05);v.body.rotation.set(0,yaw,c.rotation.z);v.pose(dt,0,1)}
  const turn=smooth((t-2.6)/2.4);
  const eye=rig(c.position.clone().setY(lerp(h,c.position.y,smooth((t-3.4)/1))),yaw,lerp(.62,0,turn),lerp(6.6,8.7,lift),lerp(1.5,2.75,lift));
  const aim=vec(c.position.x,lerp(lerp(c.position.y+1,h+1.3,smooth((t-1)/1.3)),c.position.y+(slim?1.7:1.75),smooth((t-3.8)/.8)),lerp(c.position.z,c.position.z-HANG,lift));
  if(t<1.1)eye.lerp(s.cam0,1-smooth(t/1.1));look(eye,aim);lens0(lerp(s.fov0,slim?52:46,smooth(t/1.5)));
  s.root.visible=lift>.02;c.userData.beam.visible=t<2.4;c.userData.rope.visible=lift<.96;c.userData.rope.scale.y=1;
  if(lift>.75){others(false);hallGroup.visible=s.v<1.2}
  const wide=Math.min(1,cam.aspect/(slim?.62:1.18));
  s.tower.rows.forEach(({row,plate,copy,side},i)=>{
   const d=Math.abs(i-s.v),pop=1-smooth(d/.95);row.visible=d<3.2;row.position.z=pop*.7;row.scale.setScalar((.88+.12*pop)*wide);
   plate.position.x=slim?0:side*2.95;copy.visible=!slim;plate.rotation.y=(1-pop)*-.22*side;copy.rotation.y=(1-pop)*.22*side;
  });
  const n=current(),up=s.v/(climb.length-1);
  if(lift>.35)theme(n,clamp(.08+up*1.05,0,1),.06+.62*up);else P.aim(halls[1].g,halls[1].i,0);
  const lum=P.g.r*.21+P.g.g*.72+P.g.b*.07;s.tower.ink.color.copy(P.i).lerp(P.g,.62);s.solid.color.copy(P.i).lerp(P.g,.25);s.stars.material.opacity=lift*clamp(1-lum*2.6,.0,1);
  s.fly.forEach(o=>{o.rotation.x+=o.userData.v[0]*dt;o.rotation.y+=o.userData.v[1]*dt});
  if(s.playing&&s.ready&&!guide.speaking&&(s.elapsed+=dt)>4.6){s.elapsed=0;if(s.y<climb.length-1)s.y=Math.round(s.y)+1;else s.playing=false}
 },
 function(dt,t){
  const c=s.chair,v=active(),h=halls[2].h,tube=c.userData.tube,swing=smooth((t-1.8)/1.1),push=smooth((t-2.7)/1.15);
  c.position.y=h;const sit=settle((t-1.05)/.85,t/.95);v.pose(dt,t<.95?1.2:0,sit);
  tube.rotation.set(lerp(-.62,0,swing),lerp(.5,0,swing),0);
  const yaw=homes[2].yaw;
  if(push<1){
   const eye=rig(c.position,yaw,lerp(1.95,2.55,smooth(t/2.6)),lerp(4,3.1,swing),lerp(1.8,1.7,swing)),aim=vec(c.position.x,h+1.05,c.position.z+.25);
   eye.lerp(vec(c.position.x,h+1.3,c.position.z+.05),push);aim.lerp(vec(c.position.x,h+1.3,c.position.z+3),push);
   if(t<1.4)eye.lerp(s.cam0,1-smooth(t/1.4));look(eye,aim);lens0(lerp(s.fov0,48,smooth(t/1.5)));v.body.visible=push<.35;
   if(push>.35)lens.classList.add('on');P.aim(halls[2].g,halls[2].i,.85);return;
  }
  // 렌즈 안: 전시관 위 하늘에 걸린 여덟 점을 의자를 돌려 가며 본다
  s.root.visible=true;hallGroup.visible=world.air.visible=world.shards.visible=false;chairs.forEach(o=>o.visible=false);v.body.visible=false;others(false);
  s.focal=damp(s.focal,s.z,6,dt);s.at.x=damp(s.at.x,s.f.x,7,dt);s.at.y=damp(s.at.y,s.f.y,7,dt);
  const face=s.pics[mod(Math.round(s.u),8)].userData,mag=2**s.focal,tanR=13.2/FAR/mag,a=s.u*tau/8;
  const x=(s.at.x-.5)*face.w,y=(.5-s.at.y)*face.h,on=1-Math.min(1,Math.abs(s.u-Math.round(s.u))*3);
  const dir=vec(-Math.sin(a),0,Math.cos(a)),right=vec(-Math.cos(a),0,-Math.sin(a));
  look(s.eye,s.eye.clone().addScaledVector(dir,FAR-.3).addScaledVector(right,x*on).add(vec(0,y*on,0)));
  lens0(2*Math.atan(tanR*(innerHeight/2)/dial())*180/Math.PI);
  theme(current(),.95,.66);s.mag=mag;
  const k=$('#scopeMark').style,ww=26.4/mag/face.w*100,hh=26.4/mag/face.h*100;
  k.width=Math.min(100,ww)+'%';k.height=Math.min(100,hh)+'%';k.left=clamp(s.at.x*100-Math.min(100,ww)/2,0,100-Math.min(100,ww))+'%';k.top=clamp(s.at.y*100-Math.min(100,hh)/2,0,100-Math.min(100,hh))+'%';
 }];
 let shown='';
 function hud(){
  const k=s.kind,n=current(),w=works[n],settled=Math.abs(s.u-s.x)<.04&&Math.abs(s.v-s.y)<.04;
  if(settled){guide.look(n);sharpen(faceNow())}
  const place=k===0?`지하 ${Math.round(s.y)+1}층  ${mod(Math.round(s.x),5)+1}/5`:k===1?`${Math.round(s.y)+1}/${climb.length}  ${w.y}년`:compass[mod(Math.round(s.x),8)]+'쪽 하늘';
  const act=k===1?(s.playing?'잠시 멈춤':s.y>=climb.length-1?'처음부터':'계속 오르기'):k===2?`${s.mag?.toFixed(1)??'1.0'}배`:s.zoom?'물러나기':'다가가기';
  const key=[n,place,act].join('|');
  if(key!==shown){
   const fresh=!shown.startsWith(n+'|');shown=key;$('#rideKick').textContent=place;$('#readTitle').textContent=w.t;$('#readMeta').textContent=`${w.y}, ${w.size}, 캔버스에 아크릴`;
   $('#toggle').textContent=act;$('#toggle').title=k===2?'누르면 배율이 바뀝니다':'';slider.value=Math.round(s.y);
   if(k===2&&fresh){
    $('#scopeTitle').textContent=w.t;$('#scopeMeta').textContent=`${w.y}, ${w.size}\n캔버스에 아크릴`;$('#scopeText').textContent=w.text.split(/\n\n/)[0];$('#scopeMini img').src=w.small;
    $('#scopeSpots').replaceChildren(...(w.spots||[]).map(([name,x,y])=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>{if(!locked()){s.f={x:x/100,y:y/100};s.z=1.9}};return b}));
    dirButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mod(Math.round(s.x),8))));
   }
  }
  const lab=guide.label(n);if($('#listen').textContent!==lab){$('#listen').textContent=lab;$('#listen').hidden=!lab}
 }
 const locked=()=>!s||!s.ready||s.exit;
 const recentre=()=>{s.f={x:.5,y:.5};s.z=0};
 function turn(d){if(locked()||s.kind===1||!d)return;if(s.kind===2)recentre();s.x=Math.round(s.x)+d}
 function vertical(d){ // d 1 은 위
  if(locked())return;
  if(s.kind===0)s.y=clamp(Math.round(s.y)-d,0,2);
  else if(s.kind===1){s.playing=false;s.y=clamp(Math.round(s.y)+d,0,climb.length-1)}
  else if(s.kind===2){s.z=clamp(s.z+d*.75,0,3.2);if(!s.z)recentre()}
 }
 function toggle(){
  if(locked())return;
  if(s.kind===1){if(s.y>=climb.length-1&&!s.playing){s.y=0}s.playing=!s.playing;s.elapsed=0}
  else if(s.kind===2){if(s.z>.1)recentre();else s.z=1.6}
  else s.zoom=s.zoom?0:1;
 }
 $('#west').onclick=()=>turn(-1);$('#east').onclick=()=>turn(1);$('#higher').onclick=()=>vertical(1);$('#lower').onclick=()=>vertical(-1);
 $('#toggle').onclick=toggle;$('#rideBack').onclick=leave;$('#listen').onclick=()=>guide.toggle(current());
 // 크게 보기: 지금 작품으로 다가가고, 옆 작품으로 옮기면 의자도 함께 옮긴다
 function inspect(){
  if(locked())return;s.playing=false;s.x=Math.round(s.x);s.y=Math.round(s.y);
  closer.open({face:faceNow(),gap:[6,4.6,24][s.kind],back:'의자로',step:d=>{
   if(s.kind===0){const k=mod(s.x,5)+d;if(k<0||k>4)s.y=mod(s.y+d,3);s.x+=d}
   else if(s.kind===1)s.y=mod(s.y+d,climb.length);else turn(d);
   return faceNow()}});
 }
 $('#inspect').onclick=inspect;
 slider.max=climb.length-1;slider.oninput=()=>{if(!locked()){s.playing=false;s.y=Number(slider.value)}};
 $('#scopeMini').onclick=e=>{if(locked()||s.kind!==2)return;const b=$('#scopeMini').getBoundingClientRect();s.f=e.detail?{x:clamp((e.clientX-b.x)/b.width,0,1),y:clamp((e.clientY-b.y)/b.height,0,1)}:{x:.5,y:.5};if(s.z<1)s.z=1.6};
 const tiltPick=(x,y,list)=>{ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);return ray.intersectObjects(list,false).find(({object})=>{for(let o=object;o;o=o.parent)if(!o.visible)return false;return true})};
 return {
  start,leave,inspect,turn,vertical,toggle,chairs,current,
  get on(){return !!s},get state(){return s},locked,
  tap(x,y){
   if(locked())return;
   if(s.kind===0){const h=tiltPick(x,y,base.faces);if(!h)return;const [k,l]=h.object.userData.slot;if(h.object.userData.work===current()){if(s.zoom)inspect();else s.zoom=1}else{s.x=Math.round(s.x)+Math.round(near((k-mod(Math.round(s.x),5))*tau/5)/(tau/5));s.y=l}}
   else if(s.kind===1){const h=tiltPick(x,y,s.tower.rows.flatMap(r=>[r.face,r.copy]));if(!h)return;const i=h.object.userData.row;s.playing=false;if(i===Math.round(s.y))inspect();else s.y=i}
   else if(s.kind===2){const f=s.pics[mod(Math.round(s.x),8)],h=tiltPick(x,y,[f]);if(!h||Math.hypot(x-innerWidth/2,y-innerHeight/2)>dial())return;s.f={x:h.uv.x,y:1-h.uv.y};s.z=clamp(s.z<.4?1.6:s.z+.8,0,3.2)}
  },
  drag(dx,dy){
   if(locked())return;
   if(s.kind===2&&s.z>.2){const f=s.pics[mod(Math.round(s.x),8)].userData,m=13.2/dial()/s.mag;s.f.x=clamp(s.f.x-dx*m/f.w,0,1);s.f.y=clamp(s.f.y-dy*m/f.h,0,1);return}
   if(s.kind!==1)s.x-=dx/Math.min(420,innerWidth*.6);
   if(s.kind===0)s.y=clamp(s.y-dy/(innerHeight*.6),0,2);
   if(s.kind===1){s.playing=false;s.y=clamp(s.y+dy/(innerHeight*.5),0,climb.length-1)}
  },
  release(){if(!s)return;s.x=Math.round(s.x);s.y=Math.round(s.y)},
  zoom(f,x,y){
   if(locked())return;const d=-Math.log(f);
   if(s.kind===1){s.playing=false;s.y=clamp(s.y+d*2.4,0,climb.length-1);clearTimeout(s.snap);const me=s;s.snap=setTimeout(()=>{if(s===me)s.y=Math.round(s.y)},220)}
   else if(s.kind===2){const f2=s.pics[mod(Math.round(s.x),8)].userData,z=clamp(s.z+d*2,0,3.2),m0=13.2/dial()/2**s.z,m1=13.2/dial()/2**z,ox=x-innerWidth/2,oy=y-innerHeight/2;s.f.x=clamp(s.f.x+ox*(m0-m1)/f2.w,0,1);s.f.y=clamp(s.f.y+oy*(m0-m1)/f2.h,0,1);s.z=z;if(z<.04)recentre()}
   else s.zoom=clamp(s.zoom+d*1.6,0,1);
  },
  key(code){
   if(code==='Escape')leave();
   else if(code==='Space')toggle();
   else if(['ArrowUp','KeyW','Equal'].includes(code))vertical(1);
   else if(['ArrowDown','KeyS','Minus'].includes(code))vertical(-1);
   else if(['ArrowLeft','KeyA'].includes(code))s.kind===1?vertical(-1):turn(-1);
   else if(['ArrowRight','KeyD'].includes(code))s.kind===1?vertical(1):turn(1);
   else return false;return true;
  },
  // 관람하지 않을 때: 하늘 의자는 2관 위에서 조용히 흔들린다
  idle(t){const c=chairs[1];if(s?.kind===1)return;c.position.y=halls[1].h+7.4+Math.sin(t*.7)*.35;c.rotation.set(Math.sin(t*.5)*.03,homes[1].yaw+t*.16,Math.sin(t*.63)*.05)},
  tick(dt){
   if(s.exit){
    s.exit+=dt;const c=s.chair,v=active(),k=s.kind;
    if(s.exit<.42){tickers[k](dt,s.time);return}
    if(!s.back){s.back=true;s.zoom=0;lens.classList.remove('on');fade.classList.remove('on');sharpen(null);hallGroup.visible=true;world.land.visible=world.air.visible=world.shards.visible=true;chairs.forEach(o=>o.visible=true);base.room.visible=false;if(s.root)s.root.visible=false;others(true);v.body.visible=true;const h=halls[k];P.g.set(h.g);P.i.set(h.i);P.night=h.night;P.aim(h.g,h.i,h.night);lens0(50);s.from={p:vec(),yaw:homes[k].yaw};c.rotation.set(0,homes[k].yaw,0);if(k===1){c.userData.rope.visible=true;c.userData.beam.visible=false}}
    const e=s.exit-.42,trip=k===2?0:1.7,q=smooth(e/Math.max(.01,trip)),h=halls[k].h;
    c.position.y=k===0?lerp(-4.6,h,q):k===1?lerp(h+9,h,q):h;
    const b=1-smooth((e-trip-.1)/.8),yaw=homes[k].yaw,gap=lerp(k===1?1.15:.95,.05,b);
    v.p.set(c.position.x+Math.sin(yaw)*gap,c.position.y,c.position.z+Math.cos(yaw)*gap);v.body.rotation.set(0,yaw,0);v.pose(dt,0,b);
    if(k===2)c.userData.tube.rotation.set(lerp(0,-.62,smooth(e/.7)),lerp(0,.5,smooth(e/.7)),0);
    look(rig(vec(c.position.x,h,c.position.z),yaw,lerp(2.5,2.1,q),4.3,1.9),vec(c.position.x,lerp(c.position.y,h,.5)+1,c.position.z));
    if(e>trip+1)end();return;
   }
   s.time+=dt;
   if(!s.ready&&s.time>=s.duration){s.ready=true;foot.hidden=false}
   s.u=damp(s.u,s.x,s.kind===2?4.5:4,dt);s.v=damp(s.v,s.y,s.kind===1&&s.playing?1.9:4,dt);
   tickers[s.kind](dt,Math.min(s.time,s.ready?99:s.duration));if(s.ready)hud();
  }};
}
