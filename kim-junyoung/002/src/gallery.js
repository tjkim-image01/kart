import * as T from '../lib/three.module.js'
import {atmosphere} from './sky.js'
import {pavilions,bridges,centers,bases,order,slots,at,groundY,roomAt,WALL,GATE,LOOP,EYE} from './pavilion.js'
import {setupPanel} from './panel.js'
import {sculpture} from './trees.js'
import {visitor} from './visitor.js'
import {gate} from './gates.js'
import {makeHalls,displayPoint,floorY,LOWER,UPPER} from './halls.js'
import {createCloseup} from './closeup.js'
import {createMusic} from './music.js'

const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const locations=['서울','이스라엘','수묵']
const sceneKeys=['seoul','israel','ink']
const names=['아몬드나무','싯딤나무','버드나무']
const plantArt=[99,14,40]
const rooms=[
  [33,19,54,99,3,34,7,31,2,25,45,52,56,60,76],
  [5,4,8,16,17,28,91,6,22,9,27,30,13,100,98],
  [32,23,40,15,18,11,24,14,26,1,20,21,10,38,39]
]
// Blank borders in a few source photographs: left, top, right, bottom.
const margins={5:[.017,.05,.015,.016],32:[0,.049,.012,.178],21:[.01,.01,.008,.008],60:[.016,0,0,0],20:[0,0,.026,0],76:[.19,.02,.21,.02]}
const art=id=>works.find(w=>w.id===id), title=id=>art(id).title||'작품 번호 '+id
const params=new URLSearchParams(location.search)
const embedded=window.parent!==window&&params.get('from')==='lake'
const announce=message=>{if(embedded)parent.postMessage(message,location.origin)}
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const {lerp,damp,clamp}=T.MathUtils,pi=Math.PI
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const V=(...p)=>new T.Vector3(...p)
const scene=new T.Scene(),canvas=$('#scene'),panel=$('#panel')
const camera=new T.PerspectiveCamera(54,1,.1,620)
const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
const player=visitor(scene), point=player.p
const keys=new Set(),stick=new T.Vector2()
const zoneButtons=all('[data-zone]'),doorLabels=all('[data-door]'),roomLabels=all('[data-room]')
const requested=params.get('tour')
const TREE=3,LIFT=6.4
let room=({seoul:0,israel:1,ink:2,under:0,light:1,lens:2})[requested]??2
let mode='ground',focus=-1,auto=false,moving=!reduced,started=0,last=0,elapsed=0,autoTime=0
let action=null,tween=null,destination=null,angle=0,tilt=0,zoom=0,orbit=.06,rise=.3,mobile=false,gates=[],trees=[],halls
let W,H,quality=1,focusAngle=0,closeup=null,openCloseup=null,inspectWork=null,soundTouched=false,lastMusicTitle=''
const soundBtn=$('#sound'),soundLabel=soundBtn.querySelector('span')
const syncSound=m=>{
  soundBtn.setAttribute('aria-pressed',String(m.on))
  soundBtn.title=m.on?'전시실 음악 끄기 · '+m.title:'전시실별 음악과 빗소리 켜기'
  soundLabel.textContent=m.on?m.title:'음악 켜기'
  if(m.on&&lastMusicTitle&&lastMusicTitle!==m.title){
    soundBtn.classList.remove('changed');void soundBtn.offsetWidth;soundBtn.classList.add('changed')
  }
  lastMusicTitle=m.title
}
const music=createMusic(syncSound)
syncSound(music)
const currentSceneKey=()=>mode==='ground'?sceneKeys[room]:mode
const ui=setupPanel({rooms,locations,art,title,visit,stop:()=>{stopTour();keys.clear();stick.set(0,0)},room:()=>room,inspect:id=>inspectWork?inspectWork(id):ui.showArt(id)})
const homeCam=V(),target=V(),aim=V(),next=V(),pos=V(),projection=V(),livePos=V()
function exit(e){
  if(panel.open){e.preventDefault();panel.close();return}
  if(closeup?.on){e.preventDefault();closeup.leave();return}
  if(e.type==='keydown'&&(mode!=='ground'||focus>=0)){e.preventDefault();home();return}
  if(embedded){e.preventDefault();announce('gallery-exit')}
  else if(e.type==='keydown')location.href='../001/'
}
for(const a of all('[data-exit]'))a.onclick=exit
addEventListener('keydown',e=>{if(e.key==='Escape')exit(e)})
function setTour(on){
  auto=on;autoTime=performance.now()
  $('#tour').textContent=on?'관람 멈춤':'자동 관람'
  $('#tour').setAttribute('aria-pressed',on)
}
function stopTour(){setTour(false)}
function release(){
  focus=-1;destination=null;keys.clear();stick.set(0,0)
  $('#focusName').hidden=true
  $('#hint').style.opacity='0'
  changeLabels()
}
// The camera glides from where it is; a height makes it soar over the lake.
function glide(seconds,height=0){
  if(!reduced)tween={start:performance.now(),duration:seconds*1000,height,pos:camera.position.clone(),aim:aim.clone()}
}
function snapRoom(i){
  room=i;mode='ground';focus=-1;tilt=zoom=0
  const s=i===0?-1:1
  angle=s*.2
  point.set(centers[i]+s*(mobile?3.6:5.6),bases[i],mobile?7.2:4.9)
  player.body.rotation.y=pi+s*.35
  changeLabels()
}
function changeLabels(){
  const plain=mode==='ground',above=mode==='above'
  $('#year').textContent=above?'45점':journey[room][0]
  $('h1').textContent=plain?locations[room]:above?'단비의 정원':mode==='below'?'지하 회랑':'빛의 계단'
  $('#treeName').textContent=above?'':names[room]+'  ↗'
  $('#reset').textContent=above?'정원으로':plain?(focus>=0?'방 둘러보기':'전체 보기'):'정원으로'
  const label=plain?['지하로 내려가기','빛줄기 타기','돋보기로 보기'][room]:'정원으로 돌아가기'
  const icon=!plain?'M5 11h14M5 11l6-6m-6 6 6 6':room===2?'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M14 15l7 7':room===0?'M12 3v17m-7-7 7 7 7-7':'M12 21V4m-7 7 7-7 7 7'
  $('#theme').innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg>'+label
  $('#theme').classList.toggle('dock',!plain)
  $('#world').classList.toggle('above',above)
  zoneButtons.forEach(b=>b.setAttribute('aria-pressed',!above&&+b.dataset.zone===room))
  $('#pad').hidden=!plain
  music.setScene(currentSceneKey())
}
function home(){
  if(action)return
  if(closeup?.on)closeup.cancel()
  const was=mode
  stopTour()
  if(was==='below'||was==='light'){release();return transit('return',room)}
  if(was==='above')glide(2.6)
  mode='ground';release();snapRoom(room)
}
function overlook(){
  if(action||!gl)return
  if(closeup?.on)closeup.cancel()
  stopTour();glide(2.8,6);mode='above';orbit=mobile?1.25:-.03;rise=mobile?.42:.27;zoom=0;release()
}
function transit(type,to){
  if(action)return
  if(closeup?.on)closeup.cancel()
  release()
  action={type,to,from:point.clone(),start:performance.now(),duration:reduced?1:type==='return'?1300:3300}
  $('#passage').style.background=type==='below'||mode==='below'?'#191113':'#fff2cf'
  $('#status').textContent=type==='below'?'서울  ·  지하 회랑':type==='light'?'이스라엘  ·  빛의 계단':locations[to]
  $('#world').classList.add('crossing')
}
function visit(i){
  if(action||!gl)return
  if(closeup?.on)closeup.cancel()
  stopTour()
  if(mode==='below'||mode==='light')return transit('return',i)
  if(i===room&&mode==='ground'){home();return}
  glide(mode==='above'?2.7:3.4,mode==='above'?0:15)
  mode='ground';release();snapRoom(i)
}
// Walk around the tree, through the door, over the bridge and into the next room.
function useDoor(g){
  if(action||!g||mode!=='ground')return
  if(closeup?.on)closeup.cancel()
  stopTour();release()
  const {b,to,x}=g.userData,here=centers[room],side=Math.sign(x-here),there=centers[to]
  const path=[point.clone().setY(0)]
  const inside=Math.abs(point.x-here)<LOOP-.6
  if(inside){
    const a=Math.atan2(point.z,point.x-here),b2=side>0?0:pi
    const turn=wrap(b2-a),n=Math.max(1,Math.ceil(Math.abs(turn)/.35)),r0=Math.hypot(point.x-here,point.z)
    for(let k=1;k<=n;k++){const t=k/n,r=lerp(r0,10.6,t);path.push(V(here+Math.cos(a+turn*t)*r,0,Math.sin(a+turn*t)*r))}
  }
  path.push(V(x+side*1,0,0),V(there-side*(GATE+1),0,0),V(there-side*10.2,0,0),V(there-side*8.2,0,3.4))
  const curve=new T.CatmullRomCurve3(path,false,'centripetal')
  const length=curve.getLength()
  if(reduced){visit(to);return}
  action={type:'door',to,side,curve,length,travelled:0,pace:0}
  $('#status').textContent=''
  $('#world').classList.add('crossing')
}
function endWalk(){action=null;$('#world').classList.remove('crossing')}
function theme(){
  if(action||!gl)return
  stopTour()
  if(mode!=='ground'){home();return}
  if(room===2){ui.showArt(rooms[room][focus<0?7:focus],true);return}
  transit(room===0?'below':'light',room)
}
function step(n,keep=false){
  if(action)return
  if(!keep)stopTour()
  if(mode==='above'){glide(2.6);mode='ground'}
  const fresh=focus===-1
  destination=null;tilt=zoom=0
  focus=fresh?(n<0?14:0):(focus+n+15)%15
  if(fresh)focusAngle=slots[focus]
  $('#focusName').hidden=false
  $('#focusName').textContent=String(focus+1).padStart(2,'0')+' / 15　'+title(rooms[room][focus])
  $('#hint').style.opacity='0'
  changeLabels()
}
function manual(){
  if(mode!=='ground')return false
  if(action){if(action.type!=='door')return false;endWalk()}
  if(auto)stopTour()
  if(focus>=0){angle=wrap(slots[focus]);focus=-1;changeLabels()}
  destination=null
  $('#focusName').hidden=true;$('#hint').style.opacity='0'
  return true
}
function label(el,p,pin=false){
  projection.copy(p).project(camera)
  const behind=projection.z>1,x=behind?-Math.sign(projection.x||1)*2:projection.x
  const out=behind||Math.abs(x)>.94
  el.hidden=out&&!pin||!out&&(projection.y<-.6||projection.y>.9)
  el.classList.toggle('pinned',out)
  const half=el.offsetWidth/2+12
  el.style.left=clamp((clamp(x,-1,1)*.5+.5)*W,half,W-half)+'px'
  el.style.top=clamp((.5-(out?.06:projection.y)*.5)*H,mobile?170:112,H*.7)+'px'
}
function face(dx,dz,dt){
  const y=player.body.rotation.y
  player.body.rotation.y+=wrap(Math.atan2(dx,dz)-y)*(1-Math.exp(-9*dt))
}
function drawMap(){
  const y=T.MathUtils.lerp(25,point.x<0?41:42,Math.min(1,Math.abs(point.x)/50))
  const x=mode==='above'?centers[room]:point.x
  $('#pin').setAttribute('transform','translate('+(210+x*2.8)+' '+(y+(mode==='above'?0:point.z*.9))+')')
}
const doorOf=(i,side)=>gates.find(g=>g.userData.room===i&&g.userData.side===side)
// Keep the visitor on the ring of floor around each tree, or on a bridge.
function confine(p,old){
  const i=roomAt(p.x),cx=centers[i],dx=p.x-cx,r=Math.hypot(dx,p.z),g=doorOf(i,Math.sign(dx))
  const half=Math.abs(Math.abs(dx)-GATE)<1.4?.62:1.2
  if(Math.abs(dx)>LOOP-.35&&g&&Math.abs(old.x-cx)>LOOP-.6&&Math.abs(old.z)<1.45){p.z=clamp(p.z,-half,half);return}
  if(r>LOOP){
    if(g&&Math.abs(p.z)<1.5&&Math.abs(dx)>LOOP-1){p.z=clamp(p.z,-.62,.62);return}
    p.x=cx+dx/r*LOOP;p.z=p.z/r*LOOP
  }else if(r<TREE){const a=r>.01?Math.atan2(dx,p.z):0;p.x=cx+Math.sin(a)*TREE;p.z=Math.cos(a)*TREE}
}
const before=V()
let turning=false
function walk(dt){
  const key=(l,r)=>Number(keys.has(l))-Number(keys.has(r))
  const turn=clamp(key('d','a')+key('ArrowRight','ArrowLeft')+stick.x*.85,-1,1)
  const go=clamp(key('w','s')+key('ArrowUp','ArrowDown')-stick.y,-1,1)
  turning=Math.abs(turn)>.12
  let dx=0,dz=0,speed=0
  if(turning||Math.abs(go)>.12){
    destination=null
    if(turning)angle=wrap(angle-turn*dt*1.75)
    if(Math.abs(go)>.12){
      dx=-Math.sin(angle)*go;dz=-Math.cos(angle)*go
      speed=(keys.has('Shift')?7.4:4.3)*Math.min(1,Math.abs(go))
    }else{
      face(-Math.sin(angle),-Math.cos(angle),dt)
      return 0
    }
  }else if(destination){
    dx=destination.x-point.x;dz=destination.z-point.z
    if(Math.hypot(dx,dz)<.2){destination=null;return 0}
    speed=keys.has('Shift')?7.4:4.3
  }
  const len=Math.hypot(dx,dz)
  if(len<.01)return 0
  before.copy(point)
  face(dx,dz,dt)
  point.x+=dx/len*dt*speed;point.z+=dz/len*dt*speed
  confine(point,before)
  point.y=groundY(point.x,point.z)
  const moved=before.distanceTo(point)
  if(destination&&moved<dt*speed*.12)destination=null
  settle()
  return moved/Math.max(.001,dt)
}
function settle(){const n=roomAt(point.x);if(n!==room){room=n;changeLabels()}}
function applyKeys(){
  addEventListener('keydown',e=>{
    if(panel.open||e.ctrlKey||e.metaKey||e.altKey)return
    if(closeup?.active){if(closeup.key(e))e.preventDefault();return}
    if(closeup?.on)return
    const k=e.key.length===1?e.key.toLowerCase():e.key
    if(['w','s','a','d','Shift','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)){
      e.preventDefault()
      if(mode==='above'){if(!e.repeat&&k!=='Shift'){const n=order.indexOf(room)+(['a','ArrowLeft'].includes(k)?-1:1);visit(order[clamp(n,0,2)])}}
      else if(mode!=='ground'){if(!e.repeat&&k!=='Shift')step(['a','s','ArrowLeft','ArrowDown'].includes(k)?-1:1)}
      else if(manual())keys.add(k)
    }
    if(action)return
    if(k==='Home')home()
    if(['1','2','3'].includes(k))visit(order[+k-1])
    if(k==='0')overlook()
    if(k==='e')theme()
  })
  addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key))
  addEventListener('blur',()=>{keys.clear();stick.set(0,0)})
  const pad=$('#pad')
  function steer(e){
    const r=pad.getBoundingClientRect()
    stick.set((e.clientX-r.left-r.width/2)/24,(e.clientY-r.top-r.height/2)/24).clampLength(0,1)
    $('#pad b').style.transform='translate('+stick.x*20+'px,'+stick.y*20+'px)'
  }
  pad.onpointerdown=e=>{if(manual()){pad.setPointerCapture(e.pointerId);steer(e)}}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)}
  pad.onlostpointercapture=()=>{stick.set(0,0);$('#pad b').style.transform='none'}
}
function start(){
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.info.autoReset=false
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false
  const fog=new T.FogExp2(0x6d868d,.0055)
  scene.fog=fog
  const loader=new T.TextureLoader(new T.LoadingManager())
  const sky=atmosphere(scene,loader,centers,bases)
  const world=pavilions(scene,{shared:sky.shared,rooms,art,title})
  const fill=new T.HemisphereLight(0xffffff,0xffffff,1),sun=new T.DirectionalLight(0xffffff,2)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03
  sun.shadow.intensity=.42;sun.shadow.radius=5;Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:60})
  const ember=new T.PointLight(0xffc27a,46,17,1.6)
  scene.add(fill,sun,sun.target,ember)
  // Light follows each sky: night city, desert dusk, grey-green mountains.
  const tones=[
    {up:[.62,.58,.84],down:[.42,.27,.24],sun:[1,.72,.55],fog:[.20,.15,.21],k:[1.9,1.4]},
    {up:[1,.90,.76],down:[.66,.47,.30],sun:[1,.80,.52],fog:[.56,.48,.39],k:[1.35,2.5]},
    {up:[.80,.92,.96],down:[.36,.45,.46],sun:[1,.93,.80],fog:[.34,.46,.48],k:[1.5,1.7]}
  ]
  const blend=(key,w)=>[0,1,2].map(c=>tones[0][key][c]*w.x+tones[1][key][c]*w.y+tones[2][key][c]*w.z)
  halls=makeHalls(scene)
  trees=rooms.map((_,i)=>{
    const tree=sculpture(i)
    tree.position.set(centers[i],bases[i],0)
    tree.traverse(o=>{if(o.isMesh)o.castShadow=true})
    scene.add(tree)
    return tree
  })
  gates=bridges.flatMap(b=>[[b.a,b.b,1],[b.b,b.a,-1]].map(([here,to,side])=>{
    const texture=loader.load('img/'+['seoul','doors','hanji-interior'][to]+'.webp')
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
    const g=gate(to,texture),k=[.95,.8,.87][to],x=centers[here]+side*GATE
    g.scale.setScalar(k);g.position.set(x,bases[here]-(to===2?0:.16),0);g.rotation.y=-side*pi/2
    Object.assign(g.userData,{room:here,to,side,x,b,top:g.userData.height*k})
    g.userData.open(0);scene.add(g)
    return g
  }))
  const textures=new Map(),plane=new T.PlaneGeometry(),box=new T.BoxGeometry()
  function texture(id){
    if(!textures.has(id)){
      const entry={ratio:1,ready:false,wait:[]},tex=loader.load('../001/img/'+id+'.webp',()=>{
        const [l,t,r,b]=margins[id]||[0,0,0,0]
        entry.ratio=tex.image.width*(1-l-r)/(tex.image.height*(1-t-b));entry.ready=true
        entry.wait.forEach(f=>f())
      })
      const [l,t,r,b]=margins[id]||[0,0,0,0]
      tex.colorSpace=T.SRGBColorSpace;tex.offset.set(l,b);tex.repeat.set(1-l-r,1-t-b)
      tex.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
      entry.tex=tex;entry.material=new T.MeshBasicMaterial({map:tex,fog:false})
      textures.set(id,entry)
    }
    return textures.get(id)
  }
  function sharpen(id){
    const w=art(id),entry=textures.get(id)
    if(!w?.large||!entry)return null
    let alive=true,hi=null
    hi=loader.load('../001/img/'+id+'-large.webp',t=>{
      if(!alive){t.dispose();return}
      const [l,top,r,b]=margins[id]||[0,0,0,0]
      t.colorSpace=T.SRGBColorSpace;t.offset.set(l,b);t.repeat.set(1-l-r,1-top-b)
      t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8)
      entry.material.map=t;entry.material.needsUpdate=true
    },undefined,()=>{hi=null})
    return ()=>{
      alive=false
      if(entry.material.map!==entry.tex){entry.material.map=entry.tex;entry.material.needsUpdate=true}
      hi?.dispose()
    }
  }
  closeup=createCloseup({camera,art,title,locations,rooms,reduced,sharpen})
  const fit=(ratio,w,h)=>{const s=Math.min(w,h*ratio);return [s,s/ratio]}
  // Works hang on both faces of every wall, so the overlook shows them too.
  const frameMat=world.brass,unit=new T.Object3D()
  const hung=rooms.map((ids,i)=>{
    const frames=new T.InstancedMesh(box,frameMat,30);frames.frustumCulled=false;scene.add(frames)
    const holder=new T.Group();holder.position.set(centers[i],bases[i],0);scene.add(holder)
    const works=ids.map((id,k)=>{
      const front=new T.Mesh(plane,undefined),back=new T.Mesh(plane,undefined),a=slots[k]
      front.position.set(...at(a,WALL-.045,EYE));front.rotation.y=a
      back.position.set(...at(a,WALL+.225,EYE));back.rotation.y=a+pi
      front.visible=back.visible=false;front.userData.index=k
      holder.add(front,back)
      unit.scale.setScalar(0);unit.updateMatrix();frames.setMatrixAt(k*2,unit.matrix);frames.setMatrixAt(k*2+1,unit.matrix)
      return {id,front,back,a,size:null}
    })
    return {frames,works,loaded:false}
  })
  function frame(i,k,show=true){
    const {frames,works}=hung[i],w=works[k];if(!w.size)return
    for(const [n,r] of [[0,WALL-.017],[1,WALL+.197]]){
      const [x,y,z]=at(w.a,r,EYE)
      unit.position.set(centers[i]+x,bases[i]+y,z);unit.rotation.set(0,w.a,0)
      unit.scale.set(show?w.size[0]+.075:0,show?w.size[1]+.075:0,.05);unit.updateMatrix()
      frames.setMatrixAt(k*2+n,unit.matrix)
    }
    frames.instanceMatrix.needsUpdate=true
  }
  function hang(i){
    if(hung[i].loaded)return
    hung[i].loaded=true
    hung[i].works.forEach((w,k)=>{
      const t=texture(w.id);w.front.material=w.back.material=t.material
      const set=()=>{
        w.size=fit(t.ratio,3.15,3)
        w.front.scale.set(...w.size,1);w.back.scale.set(...w.size,1)
        w.front.visible=w.back.visible=true;frame(i,k)
      }
      t.ready?set():t.wait.push(set)
    })
  }
  hang(room);hang(2)
  const pinArt=[11,24,14,26,1],flying=room===2&&!reduced
  const origin=embedded?parent.document.querySelectorAll('.screens button'):[]
  // A second, movable set for the vault and the stair of light.
  const extra=rooms[0].map((_,i)=>{
    const group=new T.Group(),work=new T.Mesh(plane,undefined),edge=new T.Mesh(box,world.brass)
    group.add(edge,work);work.position.z=.05;work.userData.index=i;group.visible=false;scene.add(group)
    return {group,work,edge}
  })
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  let rects=[],first=true,firstSample=0,samples=0,refreshed=-1,opening=reduced?1:0,landed=false,skyHeight=0,skyX=centers[room],shadowRoom=-1,envRoom=-1,envs=[]
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight;mobile=W/H<1
    camera.aspect=W/H;camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2500000/(W*H)))*quality)
    renderer.setSize(W,H,false);sky.resize(W,H)
    rects=Array.from(origin,el=>{
      const b=el.getBoundingClientRect()
      return {x:(b.left+b.width/2)/W,y:(b.top+b.height/2)/H,w:b.width/W,h:b.height/H}
    })
    refreshed=-1
  }
  resize()
  addEventListener('resize',resize)
  function bake(){
    // Image-based light from each sky keeps metal and wet stone in tune with it.
    const room3=new T.Scene(),gen=new T.PMREMGenerator(renderer),keep=sky.mix.value.clone()
    room3.add(new T.Mesh(sky.dome.geometry,sky.dome.material))
    envs=[0,1,2].map(i=>{sky.mix.value.set(0,0,0).setComponent(i,1);return gen.fromScene(room3,0,.1,1000).texture})
    sky.mix.value.copy(keep);gen.dispose()
  }
  function keepInside(p){
    // The lens never leaves the hall except over a bridge.
    const cx=centers[room],px=point.x-cx,pz=point.z,R=14.0
    if(Math.hypot(px,pz)>LOOP+.3){
      const i=roomAt(p.x),d=Math.abs(p.x-centers[i])
      if(d>12.2&&d<17.4)p.z=clamp(p.z,-.7,.7)
      return
    }
    const x=p.x-cx,z=p.z
    if(Math.hypot(x,z)<=R||Math.abs(z)<.7&&doorOf(room,Math.sign(x)))return
    const vx=x-px,vz=z-pz,a=vx*vx+vz*vz,b=px*vx+pz*vz,c=px*px+pz*pz-R*R
    const t=(-b+Math.sqrt(Math.max(0,b*b-a*c)))/a
    p.x=cx+px+vx*t;p.z=pz+vz*t
  }
  function defaultPose(){
    const crossing=action?.type==='door'||Math.hypot(point.x-centers[room],point.z)>LOOP
    const d=(mobile?6.4:6.8)+zoom-(crossing?1.6:0),s=Math.sin(angle),c=Math.cos(angle),shift=crossing?0:mobile?.2:1.25*(room===0?-1:1)*-1
    const h=crossing?2.35:mobile?2.9:2.75
    homeCam.set(point.x+s*d+c*shift,point.y+h,point.z+c*d-s*shift)
    keepInside(homeCam)
    // A tall screen is too narrow for the paintings' way round the tree: glance after them.
    const t=(last-started)/1000,glance=mobile&&flying&&!landed&&focus<0?-.4*ease((t-.9)/1.3)*(1-ease((t-3.5)/2)):0
    target.set(homeCam.x-Math.sin(angle+glance)*10,point.y+h-(mobile?.1:.12)+tilt*10,homeCam.z-Math.cos(angle+glance)*10)
  }
  function abovePose(){
    const sway=moving&&!drag?Math.sin(elapsed*.09)*(mobile?.05:.09):0,a=orbit+sway,r=(mobile?134:90)+zoom*6
    target.set(0,mobile?2:1,0)
    homeCam.set(Math.sin(a)*r*Math.cos(rise),3+Math.sin(rise)*r,Math.cos(a)*r*Math.cos(rise))
  }
  function focusPose(dt){
    if(mode==='ground'){
      const goal=slots[focus]
      focusAngle+=wrap(goal-focusAngle)*(reduced?1:1-Math.exp(-dt*4.2))
      const cx=centers[room],y=bases[room],d=mobile?8.9:6.5
      const [wx,,wz]=at(focusAngle,WALL),s=Math.sin(focusAngle),c=Math.cos(focusAngle)
      homeCam.set(cx+wx+s*d,y+2.5,wz+c*d);target.set(cx+wx,y+(mobile?2.25:1.98),wz)
      const [gx,,gz]=at(goal,WALL),gs=Math.sin(goal),gc=Math.cos(goal)
      next.set(cx+gx+gs*1.9-gc*2.3,y,gz+gc*1.9+gs*2.3)
      const dx=next.x-point.x,dz=next.z-point.z,dist=Math.hypot(dx,dz)
      if(dist>.2)face(dx,dz,dt);else face(-gs*.8+gc*.5,-gc*.8-gs*.5,dt)
      const go=reduced?1:Math.min(1,dt*2.6,dt*8/(dist||1))
      point.x+=dx*go;point.z+=dz*go
      const rx=point.x-cx,r=Math.hypot(rx,point.z)
      if(r<TREE&&r>.01){point.x=cx+rx/r*TREE;point.z*=TREE/r}
      point.y=y
      return dist>.2?3:0
    }
    const [x,,z,a]=displayPoint(mode,focus),light=mode==='light',base=floorY(mode,focus)
    const xx=x+centers[room],r=light?11.5:3.1,side=light?-1.43:-2.55
    next.set(xx+r*Math.sin(a)+side*Math.cos(a),base+(light?.2:0),z+r*Math.cos(a)-side*Math.sin(a))
    const dx=next.x-point.x,dz=next.z-point.z,dist=Math.hypot(dx,dz)
    if(light){point.x=next.x;point.z=next.z}
    else{
      if(dist>.24)face(dx,dz,dt);else face(-Math.sin(a),-Math.cos(a),dt)
      point.lerp(next,reduced?1:Math.min(1,dt*2.8,dt*9/(dist||1)))
    }
    const depth=light?(mobile?25:17.5):mobile?10:8
    homeCam.set(xx+depth*Math.sin(a),base+(light?3.05:2.9),z+depth*Math.cos(a))
    target.set(xx,base+(light?3.2:2.8),z)
    if(light){
      point.y=damp(halls.lift.position.y+.2,base+.2,4,dt)
      halls.lift.position.set(0,point.y-.2,0);face(-Math.sin(a),-Math.cos(a),dt)
      halls.lightColumn(.28,elapsed,true)
    }
    return dist>.23&&!light?3:0
  }
  function updateWalkway(dt){
    const w=action,t=w.travelled/w.length
    w.pace=damp(w.pace,t>.93?3.2:7.8,2.4,dt)
    w.travelled=Math.min(w.length,w.travelled+w.pace*dt)
    const u=w.travelled/w.length
    w.curve.getPointAt(u,next);w.curve.getTangentAt(u,pos)
    point.set(next.x,groundY(next.x,next.z),next.z)
    face(pos.x,pos.z,dt)
    // Arriving, the view swings round to the long back wall.
    const yaw=w.length-w.travelled<7.5?-w.side*.62:Math.atan2(-pos.x,-pos.z)
    angle+=wrap(yaw-angle)*(1-Math.exp(-dt*2.4))
    tilt=damp(tilt,0,3,dt);zoom=damp(zoom,0,3,dt)
    settle();defaultPose()
    if(u>=1)endWalk()
    return w.pace
  }
  function updateAction(ms,dt){
    if(action.type==='door')return updateWalkway(dt)
    const {type,to,from,start,duration}=action
    const t=clamp((ms-start)/duration,0,1),cx=centers[room],isReturn=type==='return'
    const cut=isReturn?.5:.76
    $('#passage').style.opacity=ease((t-(isReturn?0:.5))/(cut-(isReturn?0:.5)))*(1-ease((t-cut-.03)/(.97-cut)))
    $('#status').style.opacity=Math.sin(t*pi)**4
    let speed=0
    if(t>=cut&&!action.switched){
      action.switched=true
      if(isReturn)snapRoom(to)
      else{
        mode=type;focus=0
        point.set(cx,mode==='below'?LOWER:UPPER+.2,mode==='below'?-5.8:0)
        player.body.rotation.y=pi;changeLabels()
      }
    }
    if(action.switched)mode==='ground'?defaultPose():focusPose(dt)
    else if(!isReturn){
      const isLight=type==='light',base=bases[room],go=ease(t/.3)
      const height=(isLight?13:-2.2)*ease((t-.32)/.44)**1.4
      point.x=lerp(from.x,cx,go);point.z=lerp(from.z,LIFT,go)
      const rx=point.x-cx,r=Math.hypot(rx,point.z);if(r<TREE&&r>.01){point.x=cx+rx/r*TREE;point.z*=TREE/r}
      point.y=base+.2*go+height
      if(go<.98){face(cx-from.x,LIFT-from.z,dt);speed=2.8}else face(0,1,dt)
      halls.lift.position.set(0,base+height,LIFT)
      halls.lightColumn(isLight?ease((t-.12)/.3):0,elapsed)
      homeCam.set(cx+1.2,base+3+Math.max(0,height)*.92,13.7);target.set(cx,base+1.9+height*.9,LIFT-1)
      skyHeight=isLight?ease((t-.42)/.34)*.6:0
    }else{homeCam.copy(camera.position);target.copy(aim)}
    if(t===1){
      endWalk();$('#status').textContent='';$('#passage').style.opacity=0
      if(mode!=='ground'){focus=-1;step(1)}
    }
    return speed
  }
  // The five banner paintings leave the homepage picture in single file, circle the
  // willow on its open right side and step out to the back wall one after another.
  // Everything runs in polar terms round the trunk, so no path can cut through the crown.
  const RAIL=9.3,CRUISE=.92,RAMP=.9,GAP=mobile?.5:.38,DEPART=.75
  const queue=pinArt.map(()=>null)
  // Distance covered at a shared cruising speed, with a soft start and a soft stop.
  function cruise(t,distance){
    const total=distance/CRUISE+RAMP
    t=clamp(t,0,total)
    const soft=x=>CRUISE*(x*x*x/(RAMP*RAMP)-x*x*x*x/(2*RAMP*RAMP*RAMP))
    if(t<RAMP)return soft(t)
    if(t>total-RAMP)return distance-soft(total-t)
    return CRUISE*(t-RAMP/2)
  }
  function flight(seconds){
    const {works}=hung[2]
    let landing=0
    pinArt.forEach((id,h)=>{
      const k=rooms[2].indexOf(id),w=works[k]
      if(!w.size)return
      if(queue[h]==='hung'){landing++;return}
      const m=w.front,r=rects[h]||{x:.5+(h-2)*.102,y:.51,w:.091,h:.42}
      const t=seconds-DEPART-(pinArt.length-1-h)*GAP
      if(t<=0||!queue[h]){
        // Waiting in the banner row, close to the lens and well clear of the branches.
        const d=5,size=2*d*Math.tan(camera.fov*pi/360)
        pos.set((r.x-.5)*size*camera.aspect,(.5-r.y)*size,-d).applyQuaternion(camera.quaternion).add(camera.position)
        pos.x-=centers[2];pos.y-=bases[2]
        queue[h]={a:Math.atan2(-pos.x,-pos.z),r:Math.hypot(pos.x,pos.z),y:pos.y,w:r.w*size*camera.aspect,h:r.h*size,q:camera.quaternion.clone()}
      }
      const from=queue[h],distance=w.a-from.a,gone=cruise(t,distance),a=from.a+gone,left=distance-gone
      if(left<1e-4){
        m.position.set(...at(w.a,WALL-.045,EYE));m.rotation.set(0,w.a,0);m.scale.set(...w.size,1);m.geometry=plane
        frame(2,k);queue[h]='hung';landing++;return
      }
      const out=ease(gone/.75),dock=1-ease(left/.7),turn=ease(gone/.4)
      m.position.set(...at(a,lerp(lerp(from.r,RAIL,out),WALL-.045,dock),lerp(lerp(from.y,EYE+.45,out),EYE,dock)))
      // Turn from the lens towards the trunk, the way the works hang on the ring.
      const lens=Math.atan2(camera.position.x-centers[2]-m.position.x,camera.position.z-m.position.z)
      unit.rotation.set(0,lens+wrap(a-lens)*ease((a+2.3)/1.7),0)
      m.quaternion.copy(from.q).slerp(unit.quaternion,turn)
      // Widen slowly, so a painting passing close to the lens stays inside the picture.
      const grow=ease(gone/1.5),sw=lerp(from.w,w.size[0],grow),sh=lerp(from.h,w.size[1],grow);m.scale.set(sw,sh,1)
      // Begin with the banner's tall crop and widen to the whole painting.
      if(m.geometry===plane)m.geometry=plane.clone()
      const ratio=w.size[0]/w.size[1],fx=Math.min(1,sw/sh/ratio),fy=Math.min(1,ratio*sh/sw)
      const u0=(1-fx)*lerp([.63,.56,.5,.5,.21][h],.5,grow),v0=(1-fy)*.5,uv=m.geometry.attributes.uv
      uv.setXY(0,u0,v0+fy);uv.setXY(1,u0+fx,v0+fy);uv.setXY(2,u0,v0);uv.setXY(3,u0+fx,v0);uv.needsUpdate=true
      frame(2,k,false)
    })
    if(landing===pinArt.length){landed=true;renderer.shadowMap.needsUpdate=true}
  }
  function placeExtra(keep=-1){
    const show=mode==='below'||mode==='light',cx=centers[room],light=mode==='light',lift=halls.lift.position.y
    extra.forEach(({group,work,edge},i)=>{
      group.visible=show&&(!light||Math.abs(floorY(mode,i)-lift)<12||i===keep||closeup?.on&&closeup.index===i);if(!group.visible)return
      const [x,,z,a]=displayPoint(mode,i),t=texture(rooms[room][i]),[w,h]=fit(t.ratio,light?5.6:3.5,light?5.1:3.35)
      work.material=t.material;work.visible=t.ready
      group.position.set(cx+x,floorY(mode,i)+(light?.42+h/2:2.75),z);group.rotation.y=a
      work.scale.set(w,h,1);edge.scale.set(w+.08,h+.08,.08)
    })
  }
  openCloseup=idx=>{
    if(action||mode==='above')return
    if(flying&&!landed)flight(Infinity)
    stopTour();keys.clear();stick.set(0,0);destination=null
    $('#focusName').hidden=true
    if(mode!=='ground'){focus=idx;placeExtra(idx)}
    const mesh=mode==='ground'?hung[room].works[idx]?.front:extra[idx]?.work
    if(!mesh||!mesh.visible)return
    let cur=idx
    const back=mode==='ground'?locations[room]+' 회랑으로':mode==='below'?'지하 회랑으로':'빛의 계단으로'
    closeup.open({
      mesh,id:rooms[room][idx],room,index:idx,back,
      step(d){
        cur=(cur+d+15)%15
        if(mode!=='ground'){focus=cur;placeExtra(cur)}
        else{focus=cur;focusAngle=slots[cur];changeLabels()}
        const nextMesh=mode==='ground'?hung[room].works[cur]?.front:extra[cur]?.work
        if(!nextMesh||!nextMesh.visible)return null
        return {mesh:nextMesh,id:rooms[room][cur],index:cur}
      },
      done(){
        if(focus>=0){
          $('#focusName').hidden=false
          $('#focusName').textContent=String(focus+1).padStart(2,'0')+' / 15　'+title(rooms[room][focus])
        }
      }
    })
  }
  inspectWork=id=>{
    if(action)return
    const r=rooms.findIndex(group=>group.includes(id))
    if(r<0){ui.showArt(id);return}
    const k=rooms[r].indexOf(id)
    if(closeup?.on)closeup.cancel()
    stopTour()
    if(mode==='above'||r!==room){snapRoom(r);hang(r);focus=k;focusAngle=slots[k]}
    const launch=()=>{
      if(room!==r)return
      if(mode!=='ground'){focus=k;placeExtra(k)}
      const mesh=mode==='ground'?hung[room].works[k]?.front:extra[k]?.work
      if(mesh?.visible&&(mode!=='ground'||hung[room].works[k].size))openCloseup(k)
      else texture(id).wait.push(()=>room===r&&openCloseup(k))
    }
    launch()
  }
  let lastWet=0
  function placeWorld(ms,dt){
    const cx=centers[room],garden=mode==='ground',above=mode==='above'
    hang(room);if(action?.to>=0)hang(action.to);if(above)[0,1,2].forEach(hang)
    const below=mode==='below',high=mode==='light',outside=!below&&!high
    skyX=damp(skyX,above?centers[room]*.0:camera.position.x,above||tween?2.2:6,dt)
    if(first||reduced)skyX=above?0:camera.position.x
    const m=sky.mix.value.set(0,0,0),side=skyX<0?0:1,share=ease((Math.abs(skyX)-13)/22)
    m.setComponent(2,1-share);m.setComponent(side,share)
    if(action?.type!=='light')skyHeight=0
    sky.altitude.value=high?1:skyHeight
    sky.rain.visible=outside&&!above;sky.lake.visible=outside;sky.dome.visible=!below
    sky.shared.hush.value=damp(sky.shared.hush.value,closeup?.deep?.14:focus>=0&&garden?.3:1,4,dt)
    sky.floors.forEach((f,i)=>{f.visible=outside;f.material.uniforms.own.value=garden&&i===room?1:0})
    sky.clock.value=elapsed
    sky.veil.value=1-ease((opening-.05)/.5);sky.curtain.visible=opening<.56
    scene.background=below?new T.Color(0x161015):null
    scene.fog=below?null:fog
    fog.density=above?.0021:high?.004:.0055
    fog.color.setRGB(...blend('fog',m),T.SRGBColorSpace)
    fill.color.setRGB(...blend('up',m),T.SRGBColorSpace);fill.groundColor.setRGB(...blend('down',m),T.SRGBColorSpace)
    sun.color.setRGB(...blend('sun',m),T.SRGBColorSpace)
    const k=blend('k',m)
    fill.intensity=below?.76:k[0];sun.intensity=below?.66:k[1]
    scene.environmentIntensity=below?.2:.85
    if(envs.length&&envRoom!==room){envRoom=room;scene.environment=envs[room]}
    if(shadowRoom!==room||opening<1){
      sun.position.set(cx-9,bases[room]+19,11);sun.target.position.set(cx,bases[room],0)
      renderer.shadowMap.needsUpdate=true;shadowRoom=room
    }
    ember.position.set(cx,bases[room]+3.4,below?0:3.6);ember.visible=outside
    halls.vault.visible=below;halls.high.visible=high
    halls.vault.position.x=halls.high.position.x=halls.lift.position.x=cx
    halls.lift.visible=high||!!action&&['below','light'].includes(action.type)
    world.halls.forEach(h=>h.visible=outside);world.spans.visible=outside
    hung.forEach((h,i)=>{h.frames.visible=outside;h.works[0].front.parent.visible=outside})
    trees.forEach(t=>{
      t.visible=outside;t.scale.setScalar(1.12)
      t.userData.crown.rotation.z=.007*Math.sin(elapsed*.68)
    })
    gates.forEach(g=>{
      g.visible=outside
      const near=garden&&focus<0?ease((6.2-Math.hypot(point.x-g.userData.x,point.z))/3):0
      const u=g.userData;u.amount=reduced?+(near>.3):damp(u.amount||0,near,7,dt);u.open(u.amount)
    })
    if(flying&&!landed)flight(Math.max(0,(ms-started-(embedded?260:80))/1000))
    placeExtra()
    doorLabels.forEach((b,i)=>{
      const g=doorOf(room,i?1:-1)
      if(!g||!garden||focus>=0||action||tween||opening<1||closeup?.on||Math.hypot(point.x-cx,point.z)>LOOP+.4){b.hidden=true;return}
      const dest=locations[g.userData.to]
      b.textContent=i?dest+'  →':'←  '+dest
      b.setAttribute('aria-label',dest+' 문 열기')
      label(b,pos.set(g.position.x,g.position.y+g.userData.top+.45,0),true)
    })
    roomLabels.forEach(b=>{
      const i=+b.dataset.room
      if(!above||tween||closeup?.on){b.hidden=true;return}
      label(b,pos.set(centers[i],bases[i]+9.6,0))
    })
    drawMap()
    if(garden&&elapsed-lastWet>.395&&player.speed>.35&&Math.abs(point.y-bases[room])<.05){
      sky.splash.value.set(point.x,point.z,elapsed);lastWet=elapsed
    }
  }
  const back=V(),backAim=V()
  function draw(ms){
    music.setDucked(!!closeup?.active||panel.open)
    if(document.hidden||panel.open&&!first){last=ms;return}
    const dt=Math.min(.07,(ms-last)/1000)
    last=ms
    if(!started)started=ms
    if(moving)elapsed+=dt
    opening=reduced?1:clamp((ms-started-(embedded?260:80))/3000,0,1)
    if(auto&&ms>autoTime&&!action&&!tween){
      if(focus===14&&mode==='ground'){
        const to=order[(order.indexOf(room)+1)%3]
        glide(3.4,15);focus=-1;snapRoom(to);hang(to);autoTime=ms+4600
      }else{step(1,true);autoTime=ms+4600}
    }
    let speed=0
    if(action)speed=updateAction(ms,dt)
    else if(mode==='above')abovePose()
    else if(focus>=0)speed=focusPose(dt)
    else{speed=walk(dt);defaultPose()}
    const snap=first||reduced||action?.switched
    if(closeup?.on){camera.position.copy(livePos);camera.fov=54}
    if(tween){
      const t=clamp((ms-tween.start)/tween.duration,0,1),f=t*t*t*(t*(t*6-15)+10)
      camera.position.lerpVectors(tween.pos,homeCam,f);camera.position.y+=Math.sin(f*pi)*tween.height
      aim.lerpVectors(tween.aim,target,f)
      if(t===1)tween=null
    }else{
      const quick=focus>=0?4.6:drag||turning?12:7
      camera.position.lerp(homeCam,snap?1:1-Math.exp(-dt*quick))
      aim.lerp(target,snap?1:1-Math.exp(-dt*quick))
    }
    camera.rotation.order='YXZ'
    camera.lookAt(aim);camera.updateMatrixWorld()
    livePos.copy(camera.position)
    player.speed=speed
    player.pose(moving||speed>0?dt:0,speed)
    player.body.visible=!closeup?.deep&&mode!=='above'&&opening>.5&&!(tween&&tween.height>10)
    placeWorld(ms,dt)
    if(closeup?.on){closeup.tick(dt);camera.updateMatrixWorld()}
    renderer.info.reset()
    if(mode==='ground'&&!(tween&&tween.height)&&(ms-refreshed>30||opening<1||action||!moving)){
      const far=[...world.low,world.spans,...world.halls.filter((_,i)=>i!==room),...trees.filter((_,i)=>i!==room),...gates.filter(g=>g.userData.room!==room),
        ...hung.flatMap((h,i)=>i===room?[]:[h.frames,h.works[0].front.parent])]
      sky.reflect(renderer,camera,bases[room],far);refreshed=ms
    }
    renderer.render(scene,camera)
    if(first){first=false;announce('gallery-ready');started=performance.now()}
    if(opening>.68)document.body.classList.add('ready')
    if(opening===1&&!action){
      if(samples===0)firstSample=ms
      if(++samples===46){
        const fps=45000/(ms-firstSample)
        if(fps<26&&quality>.7){quality=Math.max(.68,quality*.84);resize()}
        if(params.has('stats'))console.info('garden',Math.round(fps),'fps',renderer.info.render.calls,'draws',renderer.info.render.triangles,'triangles',renderer.getPixelRatio().toFixed(2))
        samples=0
      }
    }else samples=0
  }
  let drag=null,pinchDist=0
  const pointers=new Map()
  const ball=new T.Sphere()
  function pick(e,water=false){
    pointer.set(e.clientX/W*2-1,1-e.clientY/H*2)
    ray.setFromCamera(pointer,camera)
    let nearest={distance:Infinity}
    const offer=(kind,value,distance)=>{if(distance<nearest.distance)nearest={kind,value,distance}}
    if(mode==='above'){
      centers.forEach((x,i)=>{
        ball.set(pos.set(x,bases[i]+1,0),16)
        const hit=ray.ray.intersectSphere(ball,next);if(hit)offer('room',i,hit.distanceTo(camera.position))
      })
      return nearest
    }
    if(mode==='ground'){
      for(const g of gates)if(g.userData.room===room){const hit=ray.intersectObject(g,true)[0];if(hit)offer('door',g,hit.distance)}
      // Ray-test a compact proxy for the crown rather than thousands of leaves.
      ball.set(pos.set(centers[room],bases[room]+5.2,0),2.3)
      const hit=ray.ray.intersectSphere(ball,next);if(hit)offer('tree',0,hit.distanceTo(camera.position))
      hung[room].works.forEach((w,i)=>{if(!w.front.visible)return;const h=ray.intersectObject(w.front,false)[0];if(h)offer('art',i,h.distance)})
      if(water&&!nearest.kind){const h=ray.intersectObject(sky.floors[room],false)[0];if(h)return {kind:'water',value:h.point}}
    }else extra.forEach(({group,work},i)=>{if(!group.visible)return;const h=ray.intersectObject(work,false)[0];if(h)offer('art',i,h.distance)})
    return nearest
  }
  canvas.onpointerdown=e=>{
    if(closeup?.on){
      if(!closeup.active)return
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false})
      canvas.setPointerCapture(e.pointerId)
      if(pointers.size===2){
        const [a,b]=[...pointers.values()]
        pinchDist=Math.hypot(a.x-b.x,a.y-b.y)
      }
      return
    }
    drag={x:e.clientX,y:e.clientY,angle,tilt,orbit,rise,moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(closeup?.on){
      if(!closeup.active)return
      const p=pointers.get(e.pointerId)
      if(!p){canvas.style.cursor=closeup.zoomed?'grab':'zoom-in';return}
      const dx=e.clientX-p.x,dy=e.clientY-p.y
      p.x=e.clientX;p.y=e.clientY
      if(Math.hypot(p.x-p.sx,p.y-p.sy)>6)p.moved=true
      if(pointers.size===2){
        const [a,b]=[...pointers.values()]
        a.moved=b.moved=true
        const d=Math.hypot(a.x-b.x,a.y-b.y)
        if(pinchDist>8&&d>8)closeup.zoom(d/pinchDist,(a.x+b.x)/2,(a.y+b.y)/2)
        pinchDist=d
      }else if(pointers.size===1&&closeup.zoomed){
        canvas.style.cursor='grabbing'
        closeup.drag(dx,dy)
      }
      return
    }
    if(!drag){
      if(action)return
      const hit=pick(e)
      canvas.style.cursor=hit.kind?'pointer':'grab'
      roomLabels.forEach(b=>b.classList.toggle('hot',hit.kind==='room'&&+b.dataset.room===hit.value))
      if(focus<0){
        $('#focusName').hidden=hit.kind!=='art'
        if(hit.kind==='art')$('#focusName').textContent=title(rooms[room][hit.value])
      }
      return
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<=6)return
    if(mode==='above'){drag.moved=true;orbit=drag.orbit-dx*.004;rise=clamp(drag.rise+dy*.003,.06,1.2);return}
    if(!drag.moved){if(!manual())return;drag.moved=true;drag.angle=angle;drag.tilt=tilt}
    angle=drag.angle+dx*.0042
    tilt=clamp(drag.tilt+dy*.0017,-.26,.3)
  }
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinchDist=0;drag=null}
  canvas.onpointerup=e=>{
    if(pointers.has(e.pointerId)){
      const p=pointers.get(e.pointerId)
      pointers.delete(e.pointerId)
      if(pointers.size<2)pinchDist=0
      if(!closeup?.active)return
      canvas.style.cursor=closeup.zoomed?'grab':'zoom-in'
      if(pointers.size===0&&!p.moved)closeup.tap(e.clientX,e.clientY)
      else if(pointers.size===0&&!closeup.zoomed&&e.pointerType==='touch'&&Math.abs(e.clientX-p.sx)>62&&Math.abs(e.clientY-p.sy)<64)closeup.step(e.clientX<p.sx?1:-1)
      return
    }
    if(!drag)return
    const dx=e.clientX-drag.x,moved=drag.moved||Math.hypot(dx,e.clientY-drag.y)>=7
    drag=null
    if(action||closeup?.on)return
    if(!moved){
      const hit=pick(e,true)
      if(hit.kind==='room')visit(hit.value)
      if(hit.kind==='door')useDoor(hit.value)
      if(hit.kind==='tree')theme()
      if(hit.kind==='art')openCloseup(hit.value)
      if(hit.kind==='water'&&manual()){
        destination=hit.value.clone();confine(destination,destination)
        sky.splash.value.set(destination.x,destination.z,elapsed)
      }
    }else if((mode==='below'||mode==='light')&&Math.abs(dx)>55)step(dx<0?1:-1)
  }
  let lastWheel=0
  canvas.onwheel=e=>{
    e.preventDefault()
    if(closeup?.on){if(closeup.active)closeup.zoom(Math.exp(-e.deltaY*.0022),e.clientX,e.clientY);return}
    if(action&&action.type!=='door')return
    if(mode==='above')zoom=clamp(zoom+e.deltaY*.006,-6,5)
    else if(mode!=='ground'){
      if(performance.now()-lastWheel>540){step(e.deltaY>0?1:-1);lastWheel=performance.now()}
    }else if(manual())zoom=clamp(zoom+e.deltaY*.006,-3.6,4)
  }
  applyKeys()
  snapRoom(room)
  let running=false
  const begin=()=>{
    if(running)return
    running=true
    renderer.setAnimationLoop(draw)
    if(['under','light','lens'].includes(requested))setTimeout(theme,reduced?200:3300)
  }
  loader.manager.onLoad=()=>{if(!envs.length)bake();begin()}
  setTimeout(()=>{if(!running){bake();begin()}},4200)
  setTimeout(()=>[0,1,2].forEach(hang),3300)
  if(params.has('stats'))window.garden={camera,point,renderer,scene,useDoor,doorOf,overlook,step,visit,theme,state:()=>({mode,room,focus,action:action?.type,tween:!!tween,angle,opening})}
}
for(const button of zoneButtons)button.onclick=()=>visit(+button.dataset.zone)
for(const button of roomLabels)button.onclick=()=>visit(+button.dataset.room)
doorLabels.forEach((b,i)=>b.onclick=()=>useDoor(doorOf(room,i?1:-1)))
$('#treeName').onclick=()=>mode!=='above'&&(inspectWork?inspectWork(plantArt[room]):ui.showArt(plantArt[room]))
$('#theme').onclick=theme
$('#reset').onclick=()=>mode==='ground'&&focus<0?overlook():home()
$('#next').onclick=()=>step(1)
$('#prev').onclick=()=>step(-1)
$('#tour').onclick=()=>setTour(!auto)
$('#motion').onclick=()=>{
  moving=!moving
  $('#motion').textContent=moving?'Ⅱ':'▷'
  $('#motion').setAttribute('aria-pressed',moving)
  $('#motion').setAttribute('aria-label',moving?'비와 움직임 멈추기':'비와 움직임 재생')
}
if(reduced){moving=true;$('#motion').click()}
$('#full').hidden=!document.fullscreenEnabled
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
setTimeout(()=>$('#hint').style.opacity='0',9500)
if(!gl){
  document.body.classList.add('ready')
  $('#status').textContent='3D를 표시할 수 없어 작품 목록으로 열었습니다.'
  $('#status').style.opacity=1
  for(const sel of ['#portals','#pad','#map','#theme','#transport'])$(sel).hidden=true
  ui.shelf()
  announce('gallery-ready')
}else start()
soundBtn.onclick=()=>{soundTouched=true;music.toggle()}
const autoArmSound=e=>{
  if(soundTouched||music.on)return
  if(e.target?.closest?.('#sound,[data-exit]'))return
  soundTouched=true
  music.setEnabled(true)
}
addEventListener('pointerdown',autoArmSound,{capture:true,passive:true})
addEventListener('keydown',autoArmSound,{capture:true})
addEventListener('pagehide',()=>music.dispose(),{once:true})
if(params.get('sound')==='on')music.setEnabled(true)
