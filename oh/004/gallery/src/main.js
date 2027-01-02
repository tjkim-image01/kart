import * as T from 'three';
import {works,halls,byId} from './data.js';
import {vec,smooth,clamp,damp,lerp} from './bars.js';
import {palette,lights,sky,hallsOf,basement,sharpen,SEA} from './world.js';
import {ground,hallAt,open,route,stands,standOf,front,blocked,onStairs,S} from './nav.js';
import {visitor,roster} from './visitor.js';
import {rides,approach,homes,order} from './rides.js';
import {guide} from './guide.js';
import {closeup} from './closeup.js';
import {ring} from './ring.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const q=new URLSearchParams(location.search),calm=matchMedia('(prefers-reduced-motion: reduce)').matches,phone=matchMedia('(pointer: coarse)').matches;
// 홈페이지 첫 화면에 끼워 쓸 때(?banner): 글자는 홈페이지 것이고 여기서는 장면만 보여 준다. 들어가면 홈페이지가 이 창을 화면 가득 넓힌다.
const banner=q.has('banner')&&parent!==window,tellHome=m=>banner&&parent.postMessage({gallery:m,g:P.ui[0],i:P.ui[1]},location.origin);
document.body.classList.toggle('banner',banner);if(document.documentElement.dataset.home){$('#home').hidden=false;$('#home').href=document.documentElement.dataset.home}
const canvas=$('#scene'),scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.25,700);
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
canvas.addEventListener('webglcontextlost',()=>{$('#load').hidden=false;$('#load p').textContent='그래픽 연결이 끊겼습니다. 페이지를 새로 열어 주세요.'});
// 그림판에 쓰는 글자가 먼저 있어야 이름표가 제 글꼴로 나온다. 늦으면 기본 글꼴로 연다.
const letters=[...new Set(works.map(w=>w.t+w.name+w.text+w.size).join('')+'자아, 짓다. OH YOUNGSOOK THE CHAIR 0123456789캔버스에 아크릴')].join('');
await Promise.race([Promise.all([`40px "Gasoek One"`,`400 40px "IBM Plex Sans KR"`,`700 40px "IBM Plex Sans KR"`].map(f=>document.fonts.load(f,letters))).catch(()=>{}),new Promise(r=>setTimeout(r,4500))]);
const P=palette(),L=lights(scene,renderer,phone),world=sky(scene,P),hall=hallsOf(scene),base=basement(scene);
const people=roster.map((_,i)=>visitor(i,scene));
let wall=null,who=0,mode='tour',pov=q.get('pov')==='eye'?'eye':'chase',yaw=0,pitch=.24,look=0,guided=false,pending=-1,spin=!calm,angle=.72,tilt=.2,far=1,tourTime=0,snap=true,showOthers=true;
const active=()=>people[who],keys=new Set(),joy={x:0,z:0};
[[.6,5.4],[-5.6,2.6],[3.6,-38],[30,-38.5]].forEach(([x,z],i)=>{people[i].p.set(x,ground(x,z),z);people[i].body.rotation.y=Math.PI});
const closer=closeup({cam,calm}),collection=ring({scene,cam,P,world,order,closer,calm});
const ride=rides({closer,scene,cam,P,world,base,hallGroup:hall.group,active,calm,others:v=>{showOthers=v},view:y=>{yaw=y;look=0;pitch=.24;snap=true;setMode('walk')}});
// 화면
let ratio=Math.min(devicePixelRatio,phone?1.5:1.8);
function size(){cam.aspect=innerWidth/innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);cam.updateProjectionMatrix()}
size();addEventListener('resize',size);
let hint;const tell=(t,ms=2600)=>{const o=$('#caption');o.textContent=t;o.hidden=false;clearTimeout(hint);hint=setTimeout(()=>o.hidden=true,ms)};
let theme='';
function paint(){
 const [g,i]=P.ui;if(theme===g+i)return;theme=g+i;
 const s=document.documentElement.style;s.setProperty('--g',g);s.setProperty('--i',i);$('meta[name=theme-color]').content=g;tellHome('color');
}
function setMode(m){
 mode=m;document.body.dataset.mode=m;$('#overview').setAttribute('aria-pressed',String(m==='tour'));$('#spin').hidden=m!=='tour';
 $$('[data-pov]').forEach(b=>b.setAttribute('aria-pressed',String(m==='walk'&&b.dataset.pov===pov)));
 if(m==='tour'){active().route=[];pending=-1}snap=true;
}
function setSpin(on){spin=on;$('#spin').textContent=on?'회전 멈춤':'회전 시작'}
setSpin(spin);
const veil=(fn)=>{$('#fade').classList.add('on');setTimeout(()=>{fn();$('#fade').classList.remove('on')},calm?20:330)};
function enter(){
 if(!document.body.classList.contains('intro'))return;document.body.classList.remove('intro');tellHome('enter');$('#intro').inert=true;$$('header,nav,#pad').forEach(o=>o.inert=false);canvas.focus({preventScroll:true});
}
// 다른 전시관이면 그 관의 어귀로 옮긴 뒤 걸어간다
function goTo(n,then){
 enter();if(ride.on)return;
 const v=active(),walk=()=>{v.route=route(v.p,then);guided=true};
 const from=hallAt(v.p);
 if(from===n){if(mode==='tour')setMode('walk');walk();return}
 veil(()=>{const h=halls[n],c={x:h.x+(n===2?-6.6:0),z:h.z+(n===2?0:7.2)};v.p.set(c.x,h.h,c.z);yaw=n===2?-Math.PI/2:0;look=0;v.body.rotation.y=yaw+Math.PI;setMode('walk');walk()});
}
function request(n){pending=-1;goTo(n,approach(n));setTimeout(()=>{pending=n},hallAt(active().p)===n?0:calm?40:380);tell(['의자에 앉으면 지하 전시실로 내려갑니다','하늘에서 의자가 내려옵니다','의자에 앉아 망원경을 봅니다'][n],3200)}
// 벽의 작품을 누르면 그 자리에서 카메라만 다가간다
function visit(id){
 if(ride.on||collection.on||closer.on)return;enter();const v=active();v.route=[];pending=-1;keys.clear();$('#caption').hidden=true;
 let at=order.indexOf(id);const face=()=>{const st=standOf(order[at]),f=st.pic.userData.face;sharpen(f);wall=halls[st.hall];return f};
 closer.open({face:face(),gap:3.3,back:'전시장으로',step:d=>{at=(at+d+15)%15;return face()},done:()=>{sharpen(null);wall=null;guide.stop()}});
}
function gather(){if(ride.on||collection.on||closer.on)return;enter();active().route=[];pending=-1;keys.clear();$('#caption').hidden=true;collection.open()}
// 홈페이지 첫 화면으로 돌아간다. 의자에 앉아 있거나 작품을 보던 중이면 장면을 새로 연다.
function goHome(){
 if(ride.on||collection.on||closer.on){location.reload();return}
 guide.stop();$$('dialog[open]').forEach(d=>d.close());document.body.classList.add('intro');$$('header,nav,#pad').forEach(o=>o.inert=true);keys.clear();joy.x=joy.z=0;$('#caption').hidden=true;
 tourTime=0;angle=.72;tilt=.2;far=1;setSpin(!calm);setMode('tour');theme='';
}
$('#home').onclick=e=>{if(banner){e.preventDefault();tellHome('home')}};
$$('[data-hall]').forEach(b=>b.onclick=()=>{const n=+b.dataset.hall,h=halls[n];if(hallAt(active().p)===n&&mode==='walk')goTo(n,{x:h.x+(n===2?-3.4:0),z:h.z+(n===2?0:3.6)});else{const v=active();if(mode==='tour'){goTo(n,{x:h.x+(n===2?-4.4:0),z:h.z+(n===2?0:4.6)})}else{v.route=route(v.p,{x:h.x+(n===2?-4.4:0),z:h.z+(n===2?0:4.6)});guided=true;tell(`${h.name}으로 걸어갑니다`)}}});
$$('[data-ride]').forEach(b=>b.onclick=()=>request(+b.dataset.ride));
$$('[data-pov]').forEach(b=>b.onclick=()=>{pov=b.dataset.pov;setMode('walk')});
$('#overview').onclick=()=>setMode(mode==='tour'?'walk':'tour');$('#spin').onclick=()=>setSpin(!spin);
$('#walkIn').onclick=()=>{enter();yaw=0;look=0;setMode('walk');tell(phone?'왼쪽 막대로 걷고, 화면을 끌어 둘러보세요':'방향키로 걷고, 바닥을 눌러 이동하세요',4200)};
// 관람객 고르기: 얼굴 사진은 여기서 바로 찍는다
function portraits(){
 const s=new T.Scene(),c=new T.PerspectiveCamera(24,1,.1,10),v=roster.map((_,i)=>{const o=visitor(i,s);o.body.visible=false;return o}),r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 r.setSize(220,220,false);s.add(new T.HemisphereLight('#fff','#cbbfd0',2.2));const d=new T.DirectionalLight('#fff',2);d.position.set(1,2,3);s.add(d);c.position.set(.42,1.5,2.05);
 const out=v.map((o,i)=>{o.body.visible=true;c.lookAt(0,1.3*roster[i].scale,0);r.render(s,c);o.body.visible=false;return r.domElement.toDataURL()});r.dispose();r.forceContextLoss();return out;
}
const faces=portraits();
roster.forEach((p,i)=>{const b=document.createElement('button');b.innerHTML=`<img alt="" src="${faces[i]}"><strong>${p.name}</strong><span>${p.note}</span>`;b.style.setProperty('--c',p.coat);b.onclick=()=>{who=i;pick();$('#team').close();active().route=[];yaw=active().body.rotation.y-Math.PI;setMode('walk')};$('#teamList').append(b)});
function pick(){$('#person img').src=faces[who];$('#person span').textContent=roster[who].name;[...$('#teamList').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===who)))}
pick();$('#person').onclick=()=>$('#team').showModal();$('#help').onclick=()=>$('#info').showModal();
$$('dialog .close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close()}));
$('#browse').onclick=gather;
// 걷기
function walk(dt){
 people.forEach((v,i)=>{
  let dx=0,dz=0,speed=0;
  if(i===who){
   const turn=joy.x+(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0),go=-joy.z+(keys.has('ArrowUp')||keys.has('KeyW')?1:0)-(keys.has('ArrowDown')||keys.has('KeyS')?1:0);
   if(Math.abs(turn)>.12||Math.abs(go)>.12){
    if(mode!=='walk')setMode('walk');v.route=[];guided=false;pending=-1;
    yaw-=clamp(turn,-1,1)*dt*1.75;look=damp(look,0,6,dt);
    if(Math.abs(go)>.12){dx=-Math.sin(yaw)*go;dz=-Math.cos(yaw)*go;speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?5:2.7)*Math.min(1,Math.abs(go))}
    else v.body.rotation.y+=Math.atan2(Math.sin(yaw+Math.PI-v.body.rotation.y),Math.cos(yaw+Math.PI-v.body.rotation.y))*(1-Math.exp(-dt*9));
   }
  }else if(!v.route.length&&(v.wait-=dt)<0){const near=stands.filter(s=>s.hall===Math.max(0,hallAt(v.p))),list=Math.random()<.75&&near.length?near:stands,p=front(list[Math.floor(Math.random()*list.length)],2.3+Math.random());v.route=route(v.p,p);v.wait=4+Math.random()*7}
  if(v.route.length){const t=v.route[0];dx=t.x-v.p.x;dz=t.z-v.p.z;speed=i===who?3.5:1.25+i*.08;if(Math.hypot(dx,dz)<speed*dt+.02){v.p.x=t.x;v.p.z=t.z;v.route.shift();dx=dz=0;if(!v.route.length)speed=0}}
  const d=Math.hypot(dx,dz);let moved=0;
  if(d>1e-4){dx*=speed*dt/d;dz*=speed*dt/d;const free=v.route.length>0;
   if(free||open(v.p.x+dx,v.p.z+dz)){v.p.x+=dx;v.p.z+=dz;moved=speed}else if(open(v.p.x+dx,v.p.z)){v.p.x+=dx;moved=speed*.6}else if(open(v.p.x,v.p.z+dz)){v.p.z+=dz;moved=speed*.6}
   const a=Math.atan2(dx,dz)-v.body.rotation.y;v.body.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*10));
  }
  v.floor();v.pose(dt,moved,0);
  if(i===who&&guided&&v.route.length){const t=v.route[0],a=Math.atan2(-(t.x-v.p.x),-(t.z-v.p.z))-yaw;yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*3.2));look=damp(look,0,3,dt)}
  v.body.visible=i===who?!(mode==='walk'&&pov==='eye'):showOthers;
 });
 const v=active();
 if(pending>=0&&!v.route.length&&mode==='walk'){const n=pending,a=approach(n);pending=-1;if(Math.hypot(v.p.x-a.x,v.p.z-a.z)<.7){guided=false;$('#caption').hidden=true;ride.start(n)}}
}
const goal=vec(),eye=vec();let dist=4;
function camera(dt){
 const v=active();
 if(mode==='walk'){
  scene.fog.density=.0042;const wide=cam.aspect<.8,f=pov==='eye'?(wide?76:62):(wide?64:50),a=yaw+look,y=v.p.y;
  if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}
  if(pov==='eye'){cam.position.set(v.p.x,snap?y+v.eye:damp(cam.position.y,y+v.eye,14,dt),v.p.z);cam.rotation.set(-(pitch-.24)*1.5,a,0,'YXZ');snap=false}
  else{
   goal.set(v.p.x,y+1.42,v.p.z);let r=3.9;const c=Math.cos(pitch),here=hallAt(v.p);
   for(let k=.7;k<=3.9;k+=.15){const x=goal.x+Math.sin(a)*k*c,z=goal.z+Math.cos(a)*k*c,h=goal.y+Math.sin(pitch)*k-y,n=hallAt({x,z});if((h<3.7&&blocked(x,z,.18))||(here>=0&&n!==here&&!onStairs(x,z))||(here>=0&&!onStairs(x,z)&&Math.max(Math.abs(x-halls[here].x),Math.abs(z-halls[here].z))>S-.6)){r=k-.15;break}}
   dist=snap?r:damp(dist,r,r<dist?16:3.5,dt);
   cam.position.set(goal.x+Math.sin(a)*dist*c,goal.y+Math.sin(pitch)*dist,goal.z+Math.cos(a)*dist*c);
   // 어깨 너머로 조금 비켜서 작품을 가리지 않는다
   eye.set(Math.cos(a),0,-Math.sin(a)).multiplyScalar(wide?.15:.42);cam.position.add(eye);cam.lookAt(goal.add(eye));snap=false;
  }
  const n=hallAt(v.p),h=halls[n];if(h)P.aim(h.g,h.i,h.night);
  else{const up=v.p.x>S?[1,2,(v.p.x-S)/14]:[0,1,(-v.p.z-S)/14],b=halls[up[2]<.5?up[0]:up[1]];P.aim(b.g,b.i,b.night)}
  return;
 }
 // 전경: 거대한 의자 셋을 천천히 돌며 한 채씩 다가간다
 const intro=document.body.classList.contains('intro');
 if(spin){tourTime+=dt;angle+=dt*(calm?0:.055)}
 const slot=Math.floor(tourTime/13)%4,mix=T.MathUtils.smootherstep(tourTime%13,8.5,13),focus=[null,...halls],A=focus[slot],B=focus[(slot+1)%4];
 const slim=cam.aspect<.9,whole=vec(15,5,-19),R0=(slim?(intro?190:165):intro?110:88)*far,spot=h=>h?vec(h.x,h.h+3.5,h.z):whole,R=h=>h?(slim?62:43)*far:R0;
 goal.copy(spot(A)).lerp(spot(B),mix);const r=lerp(R(A),R(B),mix)+7*Math.sin(mix*Math.PI),t=tilt+.07*Math.sin(mix*Math.PI);
 if(cam.fov!==46){cam.fov=46}
 cam.position.set(goal.x+Math.sin(angle)*Math.cos(t)*r,Math.max(SEA+4,goal.y+Math.sin(t)*r),goal.z+Math.cos(angle)*Math.cos(t)*r);cam.lookAt(goal);
 scene.fog.density=.0042*Math.min(1,95/r);   // 세로 화면은 멀리서 보므로 안개를 덜어 의자 색을 지킨다
 const sx=intro&&!slim?-.19:0,sy=intro&&slim?.31:.02;cam.setViewOffset(innerWidth,innerHeight,innerWidth*sx,innerHeight*sy,innerWidth,innerHeight);
 const h=mix>.55?B:A;h?P.aim(h.g,h.i,h.night):P.aim('#EAE02A','#25246B',0);
}
const pins=$$('#pins [data-ride]'),pv=vec();
function labels(){
 pins.forEach((b,n)=>{
  const h=halls[n],y=n===1?ride.chairs[1].position.y+1.7:h.h+(mode==='tour'?3:1.95);pv.set(h.x,y,h.z).project(cam);
  const x=(pv.x+1)*innerWidth/2,Y=(1-pv.y)*innerHeight/2,here=mode==='tour'||hallAt(active().p)===n;
  const off=ride.on||collection.on||closer.on||document.body.classList.contains('intro')||!here||pv.z>1||x<20||x>innerWidth-20||Y>innerHeight-120||active().route.length&&pending>=0;
  b.hidden=off;if(!off)b.style.transform=`translate(${clamp(x,96,innerWidth-96)}px,${Math.max(118,Y)}px) translate(-50%,-100%)`;
 });
}
// 누르기, 끌기, 확대
const ray=new T.Raycaster(),fingers3=new Map();let moved=0;
function tap(x,y){
 if(closer.on){closer.tap(x,y);return}
 if(collection.on){collection.tap(x,y);return}
 if(ride.on){ride.tap(x,y);return}
 ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
 const pic=ray.intersectObjects(hall.faces,false)[0],chair=ray.intersectObjects(ride.chairs,true)[0],hit=ray.intersectObjects(hall.group.children,true)[0],near=o=>o&&(!hit||o.distance<hit.distance+.06);
 if(chair&&near(chair)){request(ride.chairs.findIndex(c=>{let o=chair.object;while(o){if(o===c)return true;o=o.parent}return false}));return}
 if(near(pic)){visit(pic.object.userData.work);return}
 if(!hit)return;
 const p=hit.point,v=active();
 if(mode==='tour'){const n=halls.findIndex(h=>Math.hypot(p.x-h.x,p.z-h.z)<15);if(n>=0)goTo(n,{x:halls[n].x+(n===2?-4.4:0),z:halls[n].z+(n===2?0:4.6)});return}
 if(Math.abs(ground(p.x,p.z)-p.y)<.4){pending=-1;v.route=route(v.p,{x:p.x,z:p.z});guided=true}
}
const swing=(dx,dy)=>{if(spin)setSpin(false);angle-=dx*.005;tilt=clamp(tilt+dy*.003,-.12,1.1)};
const spread=()=>{const [a,b]=[...fingers3.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0};
function zoom(f,x,y){if(closer.on)closer.zoom(1/f,x,y);else if(collection.on)collection.zoom(f);else if(ride.on)ride.zoom(f,x,y);else if(mode==='tour')far=clamp(far*f,.45,1.5)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);fingers3.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=fingers3.size>1?99:0};
canvas.onpointermove=e=>{
 const p=fingers3.get(e.pointerId);if(!p)return;const old=spread(),dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.hypot(dx,dy);
 if(old){const [a,b]=[...fingers3.values()];zoom(old/Math.max(1,spread()),(a.x+b.x)/2,(a.y+b.y)/2);return}
 if(moved<6)return;
 if(closer.on){closer.drag(dx,dy);return}
 if(collection.on){collection.drag(dx);return}
 if(ride.on){ride.drag(dx,dy);return}
 if(mode==='tour')swing(dx,dy);
 else{guided=false;yaw-=dx*.0052;pitch=clamp(pitch+dy*.004,-.5,.95)}
};
canvas.onpointerup=e=>{fingers3.delete(e.pointerId);if(moved<6)tap(e.clientX,e.clientY);else if(!closer.on&&!fingers3.size){if(collection.on)collection.release();else if(ride.on)ride.release()}};
canvas.onpointercancel=e=>fingers3.delete(e.pointerId);
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0011),e.clientX,e.clientY)};
const pad=$('#pad');
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
pad.onpointermove=e=>{if(!pad.hasPointerCapture(e.pointerId))return;const b=pad.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2,f=Math.max(34,Math.hypot(x,z));joy.x=x/f*.8;joy.z=z/f;pad.firstElementChild.style.transform=`translate(${34*x/f}px,${34*z/f}px)`};
pad.onlostpointercapture=()=>{joy.x=joy.z=0;pad.firstElementChild.style.transform=''};
addEventListener('keydown',e=>{
 if($('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.target.matches('button,a')&&['Space','Enter'].includes(e.code))return;if(e.target.matches('input')&&e.code.startsWith('Arrow'))return;
 if(closer.on){if(closer.key(e))e.preventDefault();return}
 if(collection.on){if(collection.key(e.code))e.preventDefault();return}
 if(ride.on){if(e.code==='Enter'){ride.inspect();e.preventDefault()}else if(ride.key(e.code))e.preventDefault();return}
 if(document.body.classList.contains('intro')){if(/^Arrow|^Key[WASD]$/.test(e.code)){$('#walkIn').click();e.preventDefault()}return}
 if(/^Arrow|^Key[WASD]$|^Shift/.test(e.code)){keys.add(e.code);e.preventDefault()}
 if(e.code==='Escape')setMode(mode==='tour'?'walk':'tour');
});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
// 그리기 시작하는 거리를 가장 가까운 물체에 맞춘다. 멀리서 볼 때 너무 가까이 두면 깊이가 뭉개져 겹친 면이 깜빡인다.
function depth(){
 const p=cam.position;let d=99;
 if(ride.on)d=0;else for(const h of halls){d=Math.min(d,Math.hypot(Math.max(0,Math.abs(p.x-h.x)-12),Math.max(0,p.y-h.h-18),Math.max(0,Math.abs(p.z-h.z)-12)));}
 if(collection.on)d=Math.min(d,Math.hypot(Math.hypot(p.x-17,p.z+17)-47,Math.max(0,Math.abs(p.y-12)-12)));
 const floor=ride.on?.1:mode==='tour'&&!closer.on?.5:.22;
 const n=clamp(d*.5,floor,12);if(Math.abs(n-cam.near)>cam.near*.04){cam.near=n;cam.updateProjectionMatrix()}
 for(const o of hall.slender)o.visible=p.distanceTo(o.userData.at)<48;
}
let last=0,slow=0,count=0;
function frame(now){
 const raw=(now-last)/1000,dt=Math.min(.05,Math.max(0,raw));last=now;const t=now/1000;
 if($('dialog[open]')){keys.clear();paint();return}
 ride.idle(t);if(!ride.on&&!collection.on){showOthers=true;walk(dt)}
 if(collection.on)collection.tick(dt);
 else if(ride.on){if(cam.view?.enabled)cam.clearViewOffset();people.forEach((v,i)=>{if(i!==who)v.body.visible=showOthers});ride.tick(dt)}
 else{if(mode==='walk'&&cam.view?.enabled)cam.clearViewOffset();camera(dt)}
 if(closer.on){closer.tick(dt);if(wall)P.aim(wall.g,wall.i,wall.night);if(closer.deep)people.forEach(v=>v.body.visible=false)}
 depth();P.tick(dt);world.tick(cam,t,L,ride.state?.kind===1||ride.state?.kind===2?1:0);labels();paint();renderer.render(scene,cam);
 if(++count>40&&count<220){slow+=raw>.03?1:0;if(count===219&&slow>90){ratio=1;L.sun.shadow.mapSize.setScalar(2048);L.sun.shadow.map?.dispose();L.sun.shadow.map=null;size()}}
}
if(q.has('review'))window.review={scene,cam,renderer,P,ride,people,halls,works,byId,request,visit,closer,collection,setMode,goTo,walkIn:()=>$('#walkIn').click(),get mode(){return mode},get yaw(){return yaw},set yaw(v){yaw=v},set angle(v){angle=v},set tilt(v){tilt=v},set tourTime(v){tourTime=v},setSpin,frame};
setMode('tour');$$('header,nav,#pad').forEach(o=>o.inert=true);renderer.compile(scene,cam);
renderer.setAnimationLoop(frame);requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#load').hidden=true;tellHome('ready')}));
if(banner)window.gallery={visible:v=>renderer.setAnimationLoop(v?frame:null),swing,tap,home:goHome,act:n=>n==='walk'?$('#walkIn').click():request(+n)};
const tour=q.get('tour'),n=['under','sky','scope'].indexOf(tour);
if(n>=0){enter();const a=approach(n),v=active();v.p.set(a.x,halls[n].h,a.z);v.body.rotation.y=homes[n].yaw;setMode('walk');ride.start(n)}
else if(tour==='walk')$('#walkIn').click();else if(tour==='overview')enter();else if(tour==='works')gather();
