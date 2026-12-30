// 작품을 창으로 띄우지 않고, 걸려 있는 그 자리로 카메라가 다가가 확대한다.
// 아래에서 움직이는 장면(걷기, 의자, 작품 고리)의 카메라를 그대로 두고 그 위에 겹쳐 섞으므로 돌아올 때도 끊기지 않는다.
import * as T from 'three';
import {works} from './data.js';
import {vec,smooth,clamp,damp,lerp} from './bars.js';
import {guide} from './guide.js';
const $=s=>document.querySelector(s);
export function closeup({cam,calm}){
 const hud=$('#closeup'),note=$('#closeNote'),info=$('#closeInfo'),pos=vec(),quat=new T.Quaternion(),scale=vec(),to=vec(),live=vec(),liveQ=new T.Quaternion();
 let s=null;
 // 조작판과 설명을 뺀, 그림이 놓일 자리
 function room(){
  const slim=innerWidth<760,open=!note.hidden,top=slim?92:88,bottom=slim?(open?innerHeight*.42+76:132):92,right=open&&!slim?Math.min(400,innerWidth*.36)+106:slim?12:84,left=slim?12:84;
  const w=Math.max(80,innerWidth-left-right),h=Math.max(80,innerHeight-top-bottom);return {w,h,x:left+w/2-innerWidth/2,y:top+h/2-innerHeight/2};
 }
 const size=()=>{s.face.updateWorldMatrix(true,false);s.face.matrixWorld.decompose(pos,quat,scale);return {w:s.face.userData.w*scale.x,h:s.face.userData.h*scale.y}};
 const unit=(z,b=size(),r=room())=>Math.max(b.w/r.w,b.h/r.h)/z;
 function limit(v,z){const b=size(),r=room(),u=unit(z,b,r),x=Math.max(0,(b.w-r.w*u)/2),y=Math.max(0,(b.h-r.h*u)/2);v.x=clamp(v.x,-x,x);v.y=clamp(v.y,-y,y)}
 function fill(){
  const w=works[s.face.userData.work];$('#closeName').textContent=w.t;$('#closeMeta').textContent=`${w.y}, ${w.size}, 캔버스에 아크릴`;$('#closeTalk').textContent=w.name;
  $('#closeText').replaceChildren(...w.text.split(/\n\n/).map(t=>{const p=document.createElement('p');p.textContent=t;return p}));note.scrollTop=0;guide.look(s.face.userData.work);label();
 }
 const label=()=>{if(!s)return;const t=guide.label(s.face.userData.work);$('#closeListen').textContent=t;$('#closeListen').hidden=!t};guide.watch(label);
 // ctx: face 작품 면, gap 카메라 거리, back 돌아갈 곳 이름, step(d) 옆 작품의 면, done 돌아온 뒤
 function open(ctx){
  if(s)return;s={...ctx,phase:0,from:null,out:false,zoom:1,power:1,want:{x:0,y:0},pan:{x:0,y:0},time:calm?.01:.95};
  note.hidden=true;info.setAttribute('aria-expanded','false');$('#closeBack').textContent=ctx.back;fill();hud.hidden=false;document.body.classList.add('zooming');
 }
 function leave(){if(!s||s.out)return;s.out=true;s.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov};s.phase=0;s.time=calm?.01:.8;hud.hidden=true;document.body.classList.remove('zooming')}
 function step(d){
  if(!s||s.out||s.phase<.6)return;const f=s.step(d);if(!f)return;
  s.from={p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov};s.face=f;s.phase=0;s.time=calm?.01:.9;s.zoom=s.power=1;s.want={x:0,y:0};s.pan={x:0,y:0};fill();
 }
 function zoom(k,x,y,center=false){
  if(!s||s.out)return;const r=room(),b=size(),ox=(x??innerWidth/2+r.x)-innerWidth/2-r.x,oy=(y??innerHeight/2+r.y)-innerHeight/2-r.y,u0=unit(s.zoom,b,r);
  s.zoom=clamp(s.zoom*k,1,8);const u1=center?0:unit(s.zoom,b,r);s.want.x+=ox*(u0-u1);s.want.y-=oy*(u0-u1);limit(s.want,s.zoom);
 }
 function drag(dx,dy){if(!s||s.out)return;const u=unit(s.zoom);s.want.x-=dx*u;s.want.y+=dy*u;limit(s.want,s.zoom)}
 function tap(x,y){
  if(!s||s.out||s.phase<1)return;const b=size(),r=room(),u=unit(s.power,b,r);
  if(Math.abs(s.pan.x+(x-innerWidth/2-r.x)*u)>b.w/2||Math.abs(s.pan.y-(y-innerHeight/2-r.y)*u)>b.h/2){leave();return}
  s.zoom>7.9?zoom(1/8):zoom(2.25,x,y,true);
 }
 function tick(dt){
  if(!s)return;if(cam.view?.enabled)cam.clearViewOffset();
  s.phase=clamp(s.phase+dt/s.time,0,1);const p=smooth(s.phase);live.copy(cam.position);liveQ.copy(cam.quaternion);const lf=cam.fov;
  if(s.out){
   cam.position.lerpVectors(s.from.p,live,p);cam.quaternion.slerpQuaternions(s.from.q,liveQ,p);cam.fov=lerp(s.from.f,lf,p);
   if(s.phase===1){const done=s.done;s=null;done?.()}cam.updateProjectionMatrix();return;
  }
  limit(s.want,s.zoom);s.power=damp(s.power,s.zoom,10,dt);s.pan.x=damp(s.pan.x,s.want.x,14,dt);s.pan.y=damp(s.pan.y,s.want.y,14,dt);
  const r=room(),b=size(),u=unit(s.power,b,r);s.sx=damp(s.sx??r.x,r.x,9,dt);s.sy=damp(s.sy??r.y,r.y,9,dt);
  to.set((s.pan.x-s.sx*u)/scale.x,(s.pan.y+s.sy*u)/scale.y,s.gap/scale.z).applyMatrix4(s.face.matrixWorld);
  const a=s.from??{p:live,q:liveQ,f:lf},far=a.p.distanceTo(to);
  cam.position.lerpVectors(a.p,to,p);
  // 옆 작품으로 옮길 때는 벽을 스치지 않게 조금 물러섰다가 다가간다
  if(s.from)cam.position.addScaledVector(vec(0,0,1).applyQuaternion(a.q).add(vec(0,0,1).applyQuaternion(quat)).normalize(),Math.sin(p*Math.PI)*Math.min(far*.22,s.gap*.8));
  cam.quaternion.slerpQuaternions(a.q,quat,p);cam.fov=lerp(a.f,2*Math.atan(u*innerHeight/2/s.gap)*180/Math.PI,p);cam.updateProjectionMatrix();
  const t=s.power.toFixed(1)+'배';if($('#closeFit').textContent!==t)$('#closeFit').textContent=t;
 }
 function key(e){
  const c=e.code,far=innerWidth*.14;
  if(c==='Escape')leave();
  else if(e.shiftKey&&c.startsWith('Arrow'))drag(...{ArrowLeft:[far,0],ArrowRight:[-far,0],ArrowUp:[0,far],ArrowDown:[0,-far]}[c]);
  else if(c==='ArrowLeft'||c==='KeyA')step(-1);else if(c==='ArrowRight'||c==='KeyD')step(1);
  else if(['ArrowUp','KeyW','Equal','NumpadAdd'].includes(c))zoom(1.5);else if(['ArrowDown','KeyS','Minus','NumpadSubtract'].includes(c))zoom(1/1.5);
  else if(c==='Digit0')zoom(1/8);else if(c==='Enter'||c==='Space')info.click();else return false;return true;
 }
 $('#closeBack').onclick=leave;$('#closeWest').onclick=()=>step(-1);$('#closeEast').onclick=()=>step(1);$('#closeIn').onclick=()=>zoom(1.6);$('#closeOut').onclick=()=>zoom(1/1.6);$('#closeFit').onclick=()=>zoom(1/8);
 $('#closeListen').onclick=()=>guide.toggle(s.face.userData.work);info.onclick=()=>{note.hidden=!note.hidden;info.setAttribute('aria-expanded',String(!note.hidden))};
 return {open,leave,step,zoom,drag,tap,tick,key,get on(){return !!s},get state(){return s},get deep(){return !!s&&(s.out?1-s.phase:s.from?1:s.phase)>.12}};
}
