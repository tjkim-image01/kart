// Three round galleries floating above the lake, joined by stair bridges.
// Angle a = 0 is the back wall, +90 is the left side; every wall faces the centre.
import * as T from '../lib/three.module.js'
export const centers=[-50,50,0],bases=[0,6,3],order=[0,2,1]
export const WALL=14.85,RIM=17,GATE=15,LOOP=12.9
export const slots=[148,132,116,64,48,32,16,0,-16,-32,-48,-64,-116,-132,-148].map(d=>d*Math.PI/180)
export const EYE=2.45
const {PI}=Math,rad=d=>d*PI/180,tau=PI*2
export const at=(a,r,y=0)=>[-Math.sin(a)*r,y,-Math.cos(a)*r]

const grain=`
  float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
  float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.27+vn(p*4.3+3.)*.15+vn(p*9.1)*.08;}
`
// Each material paints its own grain in metres, so nothing reads as flat plastic.
const recipes={
  wood:`float g=fbm(vec2(vSt.x*26.,vSt.y*.9)),ringed=.5+.5*sin(vSt.x*58.+fbm(vec2(vSt.x*4.,vSt.y*.5))*15.);
    diffuseColor.rgb*=.60+.52*g+.14*ringed;hgt=g*.004;rgh=.82+.3*g;`,
  brick:`float row=floor(vSt.y/.078);vec2 q=vec2(vSt.x/.215+.5*mod(row,2.),vSt.y/.078),c=floor(q),f=fract(q);
    float e=min(min(f.x,1.-f.x)*.215,min(f.y,1.-f.y)*.078),body=smoothstep(.003,.0075,e),n=fbm(vSt*17.);
    vec3 fired=diffuseColor.rgb*(.62+.6*h21(c)+.28*(n-.5));
    diffuseColor.rgb=mix(vec3(.23,.21,.19)*(.7+.5*n),fired,body);hgt=body*.007+n*.004;rgh=1.05;`,
  stone:`float row=floor(vSt.y/.46);vec2 q=vec2(vSt.x/.92+.5*mod(row,2.),vSt.y/.46),f=fract(q);
    float e=min(min(f.x,1.-f.x)*.92,min(f.y,1.-f.y)*.46),body=smoothstep(.001,.007,e);
    float n=fbm(vSt*2.6),pit=smoothstep(.70,.80,vn(vSt*vec2(24.,41.)));
    diffuseColor.rgb*=(.70+.46*n+.13*h21(floor(q)))*(1.-.2*pit)*(.72+.28*body);hgt=body*.005-pit*.004+n*.004;rgh=.94;`,
  plaster:`float n=fbm(vSt*1.4+3.),t=fbm(vSt*vec2(19.,13.));
    diffuseColor.rgb*=.83+.2*n+.09*t;hgt=t*.0022;rgh=1.;`,
  metal:`float n=fbm(vSt*vec2(9.,2.));diffuseColor.rgb*=.76+.42*n;rgh=.75+.6*n;`
}
export function surface(kind,options={},glow=0){
  const m=new T.MeshStandardMaterial({vertexColors:true,...options})
  m.customProgramCacheKey=()=>kind+glow
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec2 st;varying vec2 vSt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSt=st;')
    s.fragmentShader='varying vec2 vSt;\n'+grain+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat hgt=0.,rgh=1.;{'+recipes[kind]+'}')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*rgh,.05,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {vec3 p=-vViewPosition,sx=dFdx(p),sy=dFdy(p),r1=cross(sy,normal),r2=cross(normal,sx);
        float det=dot(sx,r1);hgt*=exp(-length(p)*.09);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(hgt)*r1+dFdy(hgt)*r2)+1e-9);}`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        ${glow?`{float dn=2.05-vSt.y,sp=.55+dn*.42;
          float pool=exp(-pow(abs(vSt.x)/sp,2.4))*smoothstep(-.05,.35,dn)*exp(-dn*.30);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.80,.55)*pool*${glow.toFixed(2)};}`:''}`)
  }
  return m
}
// Collects many small parts into one buffer; st holds metres along the longest side.
export class Kit{
  p=[];n=[];c=[];s=[]
  put(geo,paint,pos=[0,0,0],scale=[1,1,1],rot,span){
    const o=new T.Object3D(),v=new T.Vector3(),k=new T.Color(paint)
    o.position.set(...pos);o.scale.set(...scale)
    if(rot?.isQuaternion)o.quaternion.copy(rot);else if(rot)o.rotation.set(...rot)
    o.updateMatrix()
    const nm=new T.Matrix3().getNormalMatrix(o.matrix),{position:P,normal:N,uv:U}=geo.attributes,idx=geo.index
    for(let i=0,l=idx?idx.count:P.count;i<l;i++){
      const j=idx?idx.getX(i):i
      if(span)this.s.push(U.getX(j)*span[0],U.getY(j)*span[1])
      else{
        const nx=Math.abs(N.getX(j)),ny=Math.abs(N.getY(j))
        const axes=nx>.6?[1,2]:ny>.6?[0,2]:[0,1]
        const l0=scale[axes[0]],l1=scale[axes[1]],val=[P.getX(j),P.getY(j),P.getZ(j)]
        const [a,b]=l0>l1?[axes[1],axes[0]]:axes
        this.s.push(val[a]*scale[a],val[b]*scale[b])
      }
      v.fromBufferAttribute(P,j).applyMatrix4(o.matrix);this.p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(N,j).applyNormalMatrix(nm);this.n.push(v.x,v.y,v.z)
      this.c.push(k.r,k.g,k.b)
    }
  }
  box(paint,pos,size,rot){this.put(cube,paint,pos,size,rot)}
  rod(paint,a,b,r,sides=tube){
    const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length()
    this.put(sides,paint,A.addScaledVector(d,.5).toArray(),[r,l,r],new T.Quaternion().setFromUnitVectors(up,d.normalize()),[tau*r,l])
  }
  ring(paint,profile,y=0,from=0,arc=tau,n=128){
    // Lathe measured with this file's angle convention.
    const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),Math.ceil(n*arc/tau),PI+from,arc)
    this.put(g,paint,[0,y,0],[1,1,1],null,[arc*profile[0][0],1.4])
  }
  build(material){
    const g=new T.BufferGeometry()
    for(const [name,data,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['st',this.s,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size))
    const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=true
    m.matrixAutoUpdate=false
    return m
  }
}
const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,8,1,true),post=new T.CylinderGeometry(1,1,1,20),up=new T.Vector3(0,1,0)
const square=(r0,r1,y0,y1)=>[[r0,y0],[r1,y0],[r1,y1],[r0,y1],[r0,y0]]

// Bridges run between the two gates; k = 0 is Seoul–Ink, 1 is Ink–Israel.
export const bridges=[[0,2],[2,1]].map(([a,b],k)=>{
  const lift=i=>i===2?.39:.1
  // A gate leads to the room it depicts, so the porch belongs to the ink-wash door.
  return {a,b,x0:centers[a]+GATE,x1:centers[b]-GATE,y0:bases[a]+lift(b),y1:bases[b]+lift(a),k}
})
const FLAT=3.7,STEPS=18
export function bridgeY({x0,x1,y0,y1},x){
  return y0+(y1-y0)*T.MathUtils.clamp((x-x0-FLAT)/(x1-x0-2*FLAT),0,1)
}
export function roomAt(x){return x<-25?0:x>25?1:2}
// Ground height under any reachable point, including the porch steps.
export function groundY(x,z){
  for(const b of bridges)if(x>b.x0&&x<b.x1)return bridgeY(b,x)
  const i=roomAt(x),dx=x-centers[i],r=Math.abs(dx)
  if(r<12.4||Math.abs(z)>2.6)return bases[i]
  const b=bridges.find(b=>dx>0?b.a===i:b.b===i)
  if(!b)return bases[i]
  const top=(dx>0?b.y0:b.y1)-bases[i]
  return bases[i]+top*T.MathUtils.smoothstep(r,12.45,13.35)
}

export function pavilions(scene,{shared,rooms,art,title}){
  const brass=new T.MeshStandardMaterial({color:0xc99a55,roughness:.34,metalness:.85})
  const lamp=new T.MeshBasicMaterial({vertexColors:true,fog:false})
  const glass=new T.MeshStandardMaterial({color:0xcfe6ea,transparent:true,opacity:.13,roughness:.06,metalness:.5,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  const mats={
    wood:surface('wood',{roughness:.72}),brick:surface('brick',{roughness:.86}),
    stone:surface('stone',{roughness:.74}),metal:surface('metal',{roughness:.42,metalness:.75}),
    wall:[surface('plaster',{roughness:.92},1.5),surface('stone',{roughness:.86},.95),surface('plaster',{roughness:.94},.95)]
  }
  const wash=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:shared,
    vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;uniform float time;${grain}
      void main(){float d=1.-u.y;
        float s=vn(vec2(u.x*420.,d*4.-time*2.6))*vn(vec2(u.x*130.+3.,d*2.-time*1.7));
        s=smoothstep(.30-.1*(1.-d),.72,s);
        gl_FragColor=vec4(.80,.91,.95,s*.42*pow(1.-d,1.6));}`
  })
  const low=[],halls=[]
  rooms.forEach((_,i)=>{
    const g=new T.Group(),under=new T.Group();g.position.set(centers[i],bases[i],0);g.add(under);scene.add(g)
    const seoul=i===0,israel=i===1,ink=i===2
    const wood=new Kit(),brick=new Kit(),stone=new Kit(),metal=new Kit(),wall=new Kit(),glowing=new Kit()
    const sides=[bridges.some(b=>b.b===i)?1:0,bridges.some(b=>b.a===i)?-1:0]
    const gateSides=sides.filter(Boolean),deck=['#5a4a48','#c9b18a','#6b7371'][i]
    // Deck edge and hull.
    stone.ring(deck,[[RIM,-.62],[RIM,.03],[16.24,.03],[16.24,-.2]])
    const hull=new Kit()
    hull.ring(['#3b3034','#8c7650','#39464a'][i],[[.02,-4.1],[1.4,-4.0],[4,-3.35],[8,-2.3],[12.4,-1.45],[16.1,-.86],[RIM,-.62]])
    for(let k=0;k<24;k++){
      const a=k*tau/24
      for(const [r0,y0,r1,y1] of [[16.6,-.78,12.4,-1.5],[12.4,-1.5,8,-2.36],[8,-2.36,1.6,-4.0]])hull.rod('#7a5a34',at(a,r0,y0),at(a,r1,y1),.055)
    }
    under.add(hull.build(mats.metal))
    const halo=new Kit()
    for(const [r,y,t] of [[16.78,-.72,.045],[10,-1.96,.035],[4,-3.42,.03]])halo.put(new T.TorusGeometry(r,t,6,128).rotateX(PI/2),'#ffcf87',[0,y,0],[1,1,1],null,[1,1])
    under.add(halo.build(lamp))
    const curtain=new T.Mesh(new T.CylinderGeometry(RIM+.03,RIM+.3,8.5,128,1,true),wash);curtain.position.y=-4.3;curtain.renderOrder=3;under.add(curtain)

    // Display walls: one size, one height, one distance.
    const wallPaint=['#6a746d','#dccdb0','#efe9da'][i]
    for(const a of slots){
      wall.box(wallPaint,at(a,WALL+.09,2.375),[3.7,4.05,.18],[0,a,0])
      metal.box('#b98a48',at(a,WALL+.09,.33),[3.72,.05,.2],[0,a,0])
      metal.box('#b98a48',at(a,WALL+.09,4.42),[3.72,.05,.2],[0,a,0])
      const [x,,z]=at(a,WALL-.32)
      metal.rod('#c39a5c',at(a,WALL,4.36),[x,4.42,z],.014)
      metal.rod('#c39a5c',[x-.8*Math.cos(a),4.4,z+.8*Math.sin(a)],[x+.8*Math.cos(a),4.4,z-.8*Math.sin(a)],.03)
      glowing.box('#ffe6b4',[x,4.366,z],[1.5,.012,.03],[0,a,0])
    }
    const posts=[...new Set([156,140,124,108,72,56,40,24,8].flatMap(d=>[d,-d]))].map(rad)
    const span=(from,to,fn)=>fn((from+to)/2,2*15.15*Math.sin((to-from)/2))
    if(ink){
      for(const a of posts){
        wood.put(post,'#7d4527',at(a,15.15,2.72),[.155,5.1,.155],[0,a,0],[1,5.1])
        stone.put(post,'#a39c8d',at(a,15.15,.12),[.27,.26,.27],null,[1.7,.26])
        wood.box('#6b3a22',at(a,15.0,5.0),[.16,.2,1.15],[0,a,0])
      }
      wood.ring('#74401f',square(15.0,15.3,5.1,5.42));wood.ring('#8b5230',square(12.72,12.9,5.33,5.5))
      // Slim lattice above each picture wall, as in a hanok transom.
      for(const a of slots){
        const [x,,z]=at(a,15.15),c=Math.cos(a),s=Math.sin(a)
        for(const y of [4.58,4.8,5.02])wood.box('#8b5230',[x,y,z],[3.9,.03,.04],[0,a,0])
        for(let k=-9;k<=9;k++)wood.box('#8b5230',[x+k*.2*c,4.8,z-k*.2*s],[.026,.55,.036],[0,a,0])
      }
      for(let k=0;k<60;k++){const a=k*tau/60;wood.rod('#8a5230',at(a,12.5,5.56),at(a,16.95,5.5),.058)}
    }
    if(seoul){
      for(const a of posts){
        brick.box('#98583f',at(a,15.2,2.5),[.5,5.0,.5],[0,a,0])
        stone.box('#9b8f86',at(a,15.2,.13),[.62,.26,.62],[0,a,0]);stone.box('#9b8f86',at(a,15.2,5.03),[.6,.14,.6],[0,a,0])
        metal.rod('#26352f',at(a,14.96,4.75),at(a,14.6,4.75),.018)
        metal.put(new T.CylinderGeometry(.03,.12,.12,14),'#26352f',at(a,14.6,4.7),[1,1,1],null,[1,1])
        glowing.put(new T.SphereGeometry(.07,14,10),'#ffdc9b',at(a,14.6,4.6),[1,1,1],null,[1,1])
      }
      for(const [y0,y1,r0,r1] of [[5.1,5.14,15.02,15.38],[5.14,5.36,15.18,15.22],[5.36,5.4,15.02,15.38]])metal.ring('#2d4339',square(r0,r1,y0,y1))
      metal.ring('#2d4339',square(12.74,12.82,5.32,5.5))
      for(const a of slots){
        const [x,,z]=at(a,15.2);metal.box('#2d4339',[x,4.75,z],[3.7,.05,.06],[0,a,0])
        for(let k=-4;k<=4;k++)metal.box('#2d4339',[x+k*.42*Math.cos(a),4.76,z-k*.42*Math.sin(a)],[.03,.62,.03],[0,a,0])
      }
      for(let k=0;k<48;k++){const a=k*tau/48;metal.box('#2d4339',at(a,14.75,5.48),[.05,.13,4.3],[0,a,0])}
    }
    if(israel){
      const arch=new T.Shape();arch.moveTo(-2.1,0);arch.lineTo(-2.1,.98);arch.lineTo(2.1,.98);arch.lineTo(2.1,0);arch.lineTo(1.86,0)
      for(let k=0;k<=20;k++){const t=k/20*PI;arch.lineTo(1.86*Math.cos(t),.72*Math.sin(t))}
      const vault=new T.ExtrudeGeometry(arch,{depth:.36,bevelEnabled:false}).translate(0,0,-.18)
      for(const a of posts){
        stone.put(post,'#d9c39a',at(a,15.15,2.25),[.2,3.9,.2],[0,a,0],[1.25,3.9])
        stone.box('#cdb78d',at(a,15.15,.16),[.56,.32,.56],[0,a,0]);stone.box('#e3cfa8',at(a,15.15,4.27),[.58,.26,.52],[0,a,0])
        stone.put(new T.TorusGeometry(.215,.035,8,28).rotateX(PI/2),'#e3cfa8',at(a,15.15,4.08),[1,1,1],null,[1,1])
      }
      for(const a of slots)stone.put(vault,'#d6c096',at(a,15.15,4.4),[1,1,1],[0,a,0],[1,1])
      stone.ring('#dcc79e',square(14.93,15.37,5.1,5.44));stone.ring('#cdb78d',square(14.86,15.44,5.38,5.48))
      wood.ring('#80552f',square(12.74,12.88,5.34,5.5))
      for(let k=0;k<48;k++){const a=k*tau/48;wood.box('#80552f',at(a,14.75,5.56),[.085,.13,4.3],[0,a,0])}
    }
    glowing.ring('#ffd793',square(12.7,12.74,5.31,5.335))
    // Railings where a wall gives way to the view.
    function rail(from,to){
      const n=Math.max(2,Math.round((to-from)*15.6/1.25))
      for(let k=0;k<=n;k++){
        const a=from+(to-from)*k/n
        metal.rod('#6f5535',at(a,15.62,0),at(a,15.62,1.06),.022)
        if(k)for(const [y,r] of [[1.08,.032],[.62,.01],[.38,.01],[.84,.01]])metal.rod('#b8894a',at(a-(to-from)/n,15.62,y),at(a,15.62,y),r)
      }
    }
    rail(rad(156),rad(204))
    for(const s of [1,-1]){
      if(!gateSides.includes(s)){s>0?rail(rad(72),rad(108)):rail(rad(-108),rad(-72));continue}
      const half=[4.25*.95,3.12*.8,7.34*.87][s>0?bridges.find(b=>b.b===i).a:bridges.find(b=>b.a===i).b]/2+.12
      const open=Math.asin(half/15.62)
      for(const e of [1,-1]){
        const a=s*rad(90)+e*open,b=s*rad(90)+e*rad(17.2)
        if(Math.abs(b-a)>.03)rail(Math.min(a,b),Math.max(a,b))
      }
    }
    const canopy=new T.Mesh(new T.RingGeometry(12.6,17.05,128).rotateX(-PI/2),glass);canopy.position.y=5.66;canopy.renderOrder=4;g.add(canopy)

    for(const [kit,m] of [[wood,mats.wood],[brick,mats.brick],[stone,mats.stone],[metal,mats.metal],[wall,mats.wall[i]],[glowing,lamp]])
      if(kit.p.length)g.add(kit.build(m))
    // All fifteen name plates share one canvas.
    const sheet=document.createElement('canvas');sheet.width=1536;sheet.height=15*88
    const plates=new T.CanvasTexture(sheet);plates.colorSpace=T.SRGBColorSpace;plates.anisotropy=8
    const pg=new Kit(),plate=new T.PlaneGeometry(3.5,.2005)
    slots.forEach((a,k)=>{const q=plate.clone(),u=q.attributes.uv;for(let j=0;j<u.count;j++)u.setY(j,1-(k+1-u.getY(j))/15);pg.put(q,'#fff',at(a,WALL-.012,.7),[1,1,1],[0,a,0],[1,1])})
    const geo=pg.build().geometry;geo.setAttribute('uv',geo.attributes.st)
    const names=new T.Mesh(geo,new T.MeshBasicMaterial({map:plates,transparent:true,alphaTest:.02}));g.add(names)
    const write=()=>{
      const c=sheet.getContext('2d');c.clearRect(0,0,1536,1320);c.textBaseline='middle';c.textAlign='center'
      rooms[i].forEach((id,k)=>{
        const w=art(id),y=k*88+44,main=title(id),sub=w.year||''
        c.fillStyle=seoul?'#fff3da':'#1f1d19';c.font='46px Batang,serif'
        let size=46;while(c.measureText(main).width>1240&&size>28){size-=2;c.font=size+'px Batang,serif'}
        const mw=c.measureText(main).width;c.fillText(main,768-(sub?56:0),y)
        if(sub){c.font='32px Sans,sans-serif';c.globalAlpha=.72;c.textAlign='left';c.fillText(sub,768-56+mw/2+26,y+2);c.textAlign='center';c.globalAlpha=1}
      })
      plates.needsUpdate=true
    }
    write();Promise.all([document.fonts.load('46px Batang','단비'),document.fonts.load('32px Sans','2024')]).then(write).catch(()=>{})
    under.traverse(o=>{o.castShadow=o.receiveShadow=false})
    low.push(under);halls.push(g)
  })
  const spans=new T.Group();scene.add(spans)
  const slab=new Kit(),steel=new Kit(),lights=new Kit()
  for(const b of bridges){
    const {x0,x1}=b,run=(x1-x0-2*FLAT)/STEPS,y=x=>bridgeY(b,x),rise=(b.y1-b.y0)/STEPS
    for(const [x,h] of [[x0+FLAT/2-.02,b.y0],[x1-FLAT/2+.02,b.y1]])slab.box('#8f8b80',[x,h-.07,0],[FLAT+.04,.14,3.1])
    for(let k=0;k<STEPS;k++){
      const x=x0+FLAT+(k+.5)*run,h=b.y0+rise*(k+.5)
      slab.box('#97928a',[x,h-.05,0],[run+.05,.1,3.1]);lights.box('#ffd595',[x-run/2-.005,h-.085,0],[.018,.022,2.9])
    }
    const xs=[x0,x0+FLAT,x1-FLAT,x1]
    for(const z of [-1.6,1.6]){
      for(let k=1;k<4;k++){
        const p=[xs[k-1],y(xs[k-1]),z],q=[xs[k],y(xs[k]),z]
        steel.rod('#4a4032',[p[0],p[1]-.16,z],[q[0],q[1]-.16,z],.11)
        for(const [h,r] of [[1.05,.034],[.8,.01],[.56,.01],[.32,.01]])steel.rod('#b8894a',[p[0],p[1]+h,z],[q[0],q[1]+h,z],r)
      }
      for(let k=0;k<=15;k++){const x=x0+(x1-x0)*k/15;steel.rod('#6f5535',[x,y(x)-.1,z],[x,y(x)+1.05,z],.021)}
      const mid=(x0+x1)/2,curve=new T.QuadraticBezierCurve3(new T.Vector3(x0-.5,b.y0-1.1,z),new T.Vector3(mid,(b.y0+b.y1)/2+.6,z),new T.Vector3(x1+.5,b.y1-1.1,z))
      steel.put(new T.TubeGeometry(curve,40,.085,8),'#4a4032',[0,0,0],[1,1,1],null,[20,.5])
    }
  }
  spans.add(slab.build(mats.stone),steel.build(mats.metal),lights.build(lamp))
  return {halls,low,spans,mats,brass,glass}
}
