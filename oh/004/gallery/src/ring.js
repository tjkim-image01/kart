// 작품 15점의 고리. 거대한 의자 세 채를 한 바퀴 감싸고, 카메라는 바깥에서 돌며 작품 너머 전시관을 바라본다.
import * as T from 'three';
import {works} from './data.js';
import {Bars,vec,random,smooth,clamp,lerp} from './bars.js';
import {flat,plane,mesh,picture,sharpen,draw,SANS} from './world.js';
import {guide} from './guide.js';
const $=s=>document.querySelector(s),N=15,step=Math.PI*2/N,R=47,LEVEL=12,C=vec(17,0,-17),mod=i=>(i%N+N)%N;
export function ring({scene,cam,P,world,order,closer,calm}){
 const hud=$('#collection'),pick=$('#ringPick'),ray=new T.Raycaster(),pose=new T.Object3D();
 let root=null,panels=[],mats=[],s=null;
 pick.append(new Option('작품 고르기',''),...order.map((n,i)=>new Option(`${i+1}. ${works[n].t}, ${works[n].y}, ${works[n].size}`,i)));
 function build(){
  root=new T.Group();root.position.copy(C);root.visible=false;scene.add(root);
  const fadeable=(m,k=1)=>{m.transparent=true;m.userData.k=k;mats.push(m);return m};
  const frame=(W,H,b=.3,d=.3)=>{
   const x=W/2,y=H/2,s=new T.Shape([[-x-b,-y-b],[x+b,-y-b],[x+b,y+b],[-x-b,y+b]].map(v=>new T.Vector2(...v)));
   const h=new T.Path();h.moveTo(-x,-y);h.lineTo(-x,y);h.lineTo(x,y);h.lineTo(x,-y);h.closePath();s.holes.push(h);
   const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g;
  };
  panels=order.map((n,i)=>{
   const w=works[n],a=i*step,g=new T.Group(),f=Math.min(15.6/w.w,13.4/w.h),W=w.w*f,H=w.h*f;g.position.set(Math.sin(a)*R,LEVEL,Math.cos(a)*R);g.rotation.y=a;root.add(g);
   mesh(g,frame(W,H),fadeable(flat('#fbfafb',{fog:false})));
   const m=fadeable(flat('#fff',{map:picture(n),fog:false})),front=plane(g,W,H,m,0,0,.15);
   // 안쪽 면에도 같은 작품을 바르게 건다. 뒤집힌 그림은 보이지 않는다
   const inner=plane(g,W,H,fadeable(flat('#fff',{map:picture(n),fog:false})),0,0,-.15);inner.rotation.y=Math.PI;
   front.userData={work:n,w:W,h:H,slot:i};inner.userData={slot:i};
   const tag=plane(g,9.4,1.15,fadeable(flat('#fff',{fog:false,map:draw(1128,138,(c,x,y)=>{c.fillStyle=w.i;c.fillRect(0,0,x,y);c.fillStyle=w.g;c.textAlign='center';c.font=`700 60px ${SANS}`;c.fillText(`${w.t}   ${w.y}   ${w.size}`,x/2,90,x-50)})})),0,-H/2-1.35,.2);tag.userData={slot:i};
   return {g,front,inner,tag,h:H};
  });
  // 작품을 잇는 가로 막대와 사이에 선 세로 막대
  const b=new Bars(),r=random(8),at=(a,y,q=R-.5)=>vec(Math.sin(a)*q,y,Math.cos(a)*q);
  for(const y of [LEVEL-9.3,LEVEL-9.75,LEVEL+8.6])for(let k=0;k<90;k++)b.bar(at(k*step/6,y),at((k+1.05)*step/6,y),y<LEVEL-9.5?.07:.2,.2,'#fff');
  for(let i=0;i<N;i++)for(let k=0;k<4;k++){const a=(i+.5)*step+(r()-.5)*.045,y=LEVEL-10.5-r()*2;b.bar(at(a,y),at(a+(r()-.5)*.01,LEVEL+8.4+r()*2.6),.08+.24*r(),.12,'#fff')}
  root.userData.ink=fadeable(flat('#000',{fog:false}));const m=b.mesh(root.userData.ink);m.castShadow=m.receiveShadow=false;root.add(m);
 }
 function show(v){root.visible=v>0;for(const m of mats)m.opacity=v*m.userData.k,m.transparent=v<1}
 function update(){
  hud.classList.toggle('near',s.near);const w=works[order[s.id]];pick.value=s.near?String(s.id):'';
  $('#ringCount').textContent=s.near?`${s.id+1}/${N}`:'한 바퀴에 15점';$('#ringHint b').textContent=s.near?w.t:'';$('#ringHint span').textContent=s.near?`${w.y}, ${w.size}, 캔버스에 아크릴`:'작품을 누르거나 좌우로 돌려 보세요';
  $('#ringHint').hidden=s.near;$('#ringWide').hidden=!s.near;$('#ringSee').textContent=s.near?'확대':'관람 시작';label();
 }
 const label=()=>{if(!s)return;const t=s.near?guide.label(order[s.id]):'';if($('#ringListen').textContent!==t)$('#ringListen').textContent=t;$('#ringListen').hidden=!t};guide.watch(label);
 function open(){
  if(s)return;if(!root)build();
  s={start:cam.position.clone(),q:cam.quaternion.clone(),fov:cam.fov,fog:scene.fog.density,intro:0,p:0,x:0,id:0,near:false,out:false,motion:null,pull:0,wheel:0};
  s.spin=!calm;P.aim('#EAE02A','#25246B',0);hud.hidden=false;document.body.classList.add('riding');update();
 }
 function close(){if(!s)return;s.out=true;s.near=false;s.motion=null;guide.stop();sharpen(null);hud.hidden=true}
 function wide(){if(!s)return;s.near=false;s.motion=null;s.spin=false;guide.look(-1);sharpen(null);P.aim('#EAE02A','#25246B',0);update()}
 function go(i){
  if(!s||s.out)return;i=mod(i);if(s.near&&s.id===i&&!s.motion)return;
  const d=mod(i-s.x+N/2)-N/2,len=Math.abs(d);s.motion=len>.001?{x:s.x,d,t:0,time:calm?.01:.55+.36*len**.7}:null;
  s.id=i;s.near=true;s.spin=false;const n=order[i];P.aim(works[n].g,works[n].i,0);guide.look(n);sharpen(panels[i].front);update();
 }
 const settled=()=>s&&s.near&&s.p===1&&!s.motion;
 function inspect(){
  if(!s||s.out)return;if(!s.near){go(Math.round(s.x));return}
  if(settled())closer.open({face:panels[s.id].front,gap:17,back:'작품 고리로',step:d=>{go(s.id+d);return panels[s.id].front}});
 }
 function tick(dt){
  const d=calm?9:dt;
  if(s.out&&!s.p)s.intro=Math.max(0,s.intro-d/1.3);else if(!s.out)s.intro=Math.min(1,s.intro+d/2);
  if(s.out&&!s.intro){show(0);scene.fog.density=s.fog;world.air.visible=world.shards.visible=true;document.body.classList.remove('riding');cam.position.copy(s.start);cam.quaternion.copy(s.q);cam.fov=s.fov;cam.updateProjectionMatrix();s=null;return}
  if(s.intro===1)s.p=clamp(s.p+d*(s.near?1/1.7:-1/1.4),0,1);
  if(s.spin&&s.intro===1&&!s.near)s.x+=dt*.1;
  let arc=0;const p=smooth(s.p),m=s.motion;
  if(m&&s.intro===1){m.t=Math.min(m.time,m.t+dt);const t=smooth(m.t/m.time);s.x=m.x+m.d*t;arc=Math.sin(t*Math.PI)*Math.min(9,3.4*Math.abs(m.d));if(m.t===m.time)s.motion=null}
  const lift=smooth(s.intro/.62),k=cam.aspect<.9?1.42:1,a=s.x*step;show(smooth((s.intro-.42)/.5));
  world.air.visible=world.shards.visible=s.intro<.3;scene.fog.density=lerp(s.fog,.0012,lift);root.userData.ink.color.copy(P.i).lerp(P.g,.15);
  const gap=26+arc,r=lerp(96*k,R+gap,p),y=lerp(84*k,LEVEL+.4,p);
  pose.position.set(C.x+Math.sin(a)*r,y,C.z+Math.cos(a)*r);pose.rotation.set(-lerp(.735,0,p),a,0,'YXZ');
  cam.position.lerpVectors(s.start,pose.position,lift);cam.quaternion.slerpQuaternions(s.q,pose.quaternion,lift);
  const w=panels[s.id].front.userData,outer=Math.max(.44,.55/cam.aspect/k),inner=Math.max(.41,(w.w+2.4)/2/26/cam.aspect);
  cam.fov=lerp(s.fov,2*Math.atan(lerp(outer,inner,p))*180/Math.PI,lift);if(cam.view?.enabled)cam.clearViewOffset();cam.updateProjectionMatrix();
  // 앞에 다가서면 반대편 고리는 비켜 준다: 작품 뒤로 전시관만 보이게
  panels.forEach((o,i)=>{o.g.visible=p<.5||Math.cos((i-s.x)*step)>-.2;o.tag.visible=!closer.on||!!closer.state?.out});
 }
 $('#ringBack').onclick=close;$('#ringWide').onclick=wide;$('#ringSee').onclick=inspect;$('#ringListen').onclick=()=>guide.toggle(order[s.id]);
 $('#ringWest').onclick=()=>go(s.near?s.id-1:Math.round(s.x)-1);$('#ringEast').onclick=()=>go(s.near?s.id+1:Math.round(s.x)+1);
 pick.onchange=()=>{pick.value===''?wide():go(+pick.value);pick.blur()};
 return {open,close,go,wide,inspect,tick,settled,get on(){return !!s},get state(){return s},
  tap(x,y){
   if(s.intro<1||s.out)return;ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
   const hit=ray.intersectObjects(panels.filter(o=>o.g.visible).flatMap(o=>[o.front,o.inner,o.tag]),false)[0];if(!hit)return;
   const i=hit.object.userData.slot;if(settled()&&i===s.id)inspect();else go(i);
  },
  drag(dx){s.pull+=dx;if(!s.near&&s.intro===1&&!s.out){s.spin=false;s.x-=dx*8/innerWidth}},
  release(){if(s?.near&&Math.abs(s.pull)>30)go(s.id-Math.sign(s.pull));if(s)s.pull=0},
  zoom(f){s.wheel+=Math.log(f);if(Math.abs(s.wheel)<.12)return;if(s.wheel<0)inspect();else if(s.near)wide();s.wheel=0},
  key(c){
   if(c==='Escape')s.near?wide():close();else if(c==='ArrowLeft'||c==='KeyA')$('#ringWest').onclick();else if(c==='ArrowRight'||c==='KeyD')$('#ringEast').onclick();
   else if(['Enter','Space','ArrowUp','KeyW'].includes(c))inspect();else if(c==='ArrowDown'||c==='KeyS'){if(s.near)wide()}else return false;return true;
  }};
}
