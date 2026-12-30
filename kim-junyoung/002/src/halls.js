import * as T from '../lib/three.module.js'
import {Batch} from './scenery.js'
export const LOWER=-60, UPPER=40
const tau=2*Math.PI
export const floorY=(mode,i)=>mode==='below'?LOWER:mode==='light'?UPPER+i*1.68:0
export function displayPoint(mode,i){
  const angle=i*tau/(mode==='below'?15:10)
  const r=mode==='below'?13.42:11.5
  return [-Math.sin(angle)*r,floorY(mode,i)+.45,-Math.cos(angle)*r,angle]
}
export function makeHalls(scene){
  const vault=new T.Group(),high=new T.Group()
  scene.add(vault,high)
  const copper=new T.MeshStandardMaterial({color:0x91673a,roughness:.38,metalness:.35})
  const cream=new T.MeshBasicMaterial({color:0xffdc99})
  const stone=new T.MeshStandardMaterial({color:0x554848,roughness:.56})
  function add(g,geo,m,x,y,z){
    const a=new T.Mesh(geo,m);a.position.set(x,y,z);g.add(a);return a
  }
  function disk(parent,r,y,m){return add(parent,new T.CylinderGeometry(r,r+.05,.24,96),m,0,y-.12,0)}
  function ring(parent,r,y,m,t=.035){
    const o=add(parent,new T.TorusGeometry(r,t,6,96),m,0,y,0)
    o.rotation.x=Math.PI/2
    return o
  }
  vault.position.y=LOWER
  disk(vault,16,0,stone)
  for(const r of [2,2.2,6,10,12.7,13])ring(vault,r,.015,r===13?cream:copper)
  const hall=new Batch(),gold=new Batch()
  const arch=new T.TorusGeometry(2.76,.22,6,26,Math.PI)
  const inner=new T.TorusGeometry(2.50,.048,4,26,Math.PI)
  for(let i=0;i<15;i++){
    const a=i*tau/15, b=a+tau/30,s=Math.sin(a),c=Math.cos(a)
    const x=-14.25*s,z=-14.25*c
    hall.box('#392932',[x,4,z],[6.1,8.4,.38],[0,a,0])
    hall.put(arch,'#98674a',[x*.956,4.43,z*.956],[1,1,1],[0,a,0])
    gold.put(inner,'#ffd48a',[x*.955,4.43,z*.955],[1,1,1],[0,a,0])
    const cx=-13.62*Math.sin(b),cz=-13.62*Math.cos(b)
    hall.box('#956948',[cx,2.35,cz],[.55,4.7,.57],[0,b,0])
    for(const y of [.25,4.35]){
      hall.box('#9c7b53',[cx,y,cz],[.84,.41,.84],[0,b,0])
      gold.box('#ffc56f',[cx,y,cz],[.86,.05,.86],[0,b,0])
    }
    gold.box('#ffcd88',[x*.916,.15,z*.916],[5.23,.075,.09],[0,a,0])
  }
  vault.add(hall.build(),gold.build(true))
  const ceiling=new T.MeshStandardMaterial({color:0x282633,side:T.BackSide})
  add(vault,new T.ConeGeometry(15,5,60),ceiling,0,10.38,0)
  for(const r of [3,6,9,12,14])ring(vault,r,12.78-r/3,copper,.12)
  const torch=new T.PointLight(0xffc17a,125,25,1.5)
  torch.position.set(0,4,0);vault.add(torch)
  const glass=new T.MeshBasicMaterial({color:0xf9e8c8,opacity:.16,transparent:true,depthWrite:false})
  const lift=new T.Group()
  scene.add(lift)
  disk(lift,2.05,.15,copper);disk(lift,1.97,.19,glass);ring(lift,2,.22,cream,.057)
  const beamMat=new T.ShaderMaterial({
    uniforms:{power:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;uniform float power;
      void main(){float x=u.x*6.283185;
        float v=.1+.04*sin(x*29.)+.055*sin(x*55.)+.07*pow(abs(cos(x*8.)),17.);
        gl_FragColor=vec4(1.,.816,.473,power*v*(1.-u.y*.53));}`
  })
  const beam=add(lift,new T.CylinderGeometry(1.24,1.9,38,100,1,true),beamMat,0,19,0)
  const particles=[]
  for(let i=0;i<580;i++){
    const a=Math.random()*tau,r=Math.random()*1.7
    particles.push(r*Math.sin(a),Math.random()*14,r*Math.cos(a))
  }
  const sparksGeo=new T.BufferGeometry()
  sparksGeo.setAttribute('position',new T.Float32BufferAttribute(particles,3))
  const sparks=new T.Points(sparksGeo,new T.PointsMaterial({color:0xffeeab,size:.046,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  lift.add(sparks)
  const rails=new Batch()
  for(let i=0;i<15;i++){
    const [x,y,z,a]=displayPoint('light',i)
    rails.box('#ffdb90',[x,y-.15,z],[6.75,.055,.58],[0,a,0])
    for(const k of [-1,1])rails.box('#ffe3a8',[x+k*3.34*Math.cos(a),y+10,z-k*3.34*Math.sin(a)],[.018,20,.018])
  }
  high.add(rails.build(true))
  function lightColumn(amount,t,arrived=false){
    beam.visible=sparks.visible=amount>0
    beam.scale.y=Math.max(.001,amount)
    beam.position.y=(arrived?0:10*(1-amount))+19*amount
    beamMat.uniforms.power.value=amount*(.86+.12*Math.cos(t*2))
    beam.rotation.y=t*.13
    sparks.material.opacity=amount
    sparks.rotation.y=t*.23
    sparks.position.y=Math.sin(t*.8)*.72
  }
  return {vault,high,lift,lightColumn}
}
