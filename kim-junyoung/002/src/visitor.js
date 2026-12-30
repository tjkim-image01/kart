// A grown visitor in a long coat, sheltering under an umbrella. Local +Z is forward.
import * as T from '../lib/three.module.js'
const {damp,lerp}=T.MathUtils
export function visitor(scene){
  const body=new T.Group(),fig=new T.Group();body.add(fig);scene.add(body)
  const mat=(color,roughness=.85,more={})=>new T.MeshStandardMaterial({color,roughness,...more})
  const coat=mat(0x2c3136),dark=mat(0x15181b),hair=mat(0x1d1713,.6),skin=mat(0xd9ac8a,.7),shoe=mat(0x0f0f10,.35),scarf=mat(0xa9977c)
  const add=(to,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;to.add(o);return o}
  const hub=(to,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);to.add(g);return g}
  const profile=(pts,n=28)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n)
  const trunk=hub(fig,0,.9,0)
  // Coat: narrow shoulders, belted waist, skirt falling below the knee.
  const cloth=profile([[.215,-.43],[.205,-.3],[.178,-.05],[.150,.12],[.158,.26],[.182,.42],[.176,.5],[.10,.575],[.058,.6]],40)
  const p=cloth.attributes.position
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i)),low=Math.max(0,.1-y)
    const k=1+low*.16*Math.sin(a*7)+low*.05*Math.sin(a*13+1)
    p.setX(i,p.getX(i)*k*1.08);p.setZ(i,p.getZ(i)*k*.72)
  }
  cloth.computeVertexNormals()
  add(trunk,cloth,coat)
  add(trunk,new T.TorusGeometry(.152,.012,6,30).rotateX(Math.PI/2).scale(1.08,1,.74),dark,0,.12)
  add(trunk,new T.TorusGeometry(.066,.03,8,20).rotateX(Math.PI/2),scarf,0,.61)
  const head=hub(trunk,0,.745,.012)
  add(head,new T.SphereGeometry(.098,24,18),skin).scale.set(.86,1.13,.96)
  const cap=add(head,new T.SphereGeometry(.112,26,18,0,Math.PI*2,0,Math.PI*.62),hair,0,.014,-.014);cap.scale.set(.93,1.08,1.02);cap.rotation.x=-.3
  add(head,new T.SphereGeometry(.062,16,12),hair,0,-.055,-.075).scale.set(1.25,1,.7)
  const legs=[-1,1].map(s=>{
    const hip=hub(trunk,s*.078,-.08,0);add(hip,new T.CylinderGeometry(.074,.056,.4,12),dark,0,-.2)
    const knee=hub(hip,0,-.4,0);add(knee,new T.CylinderGeometry(.054,.04,.38,12),dark,0,-.19)
    const foot=add(knee,new T.SphereGeometry(.052,14,10),shoe,0,-.385,.045);foot.scale.set(.85,.62,1.95)
    return {hip,knee}
  })
  function arm(s){
    const shoulder=hub(trunk,s*.186,.49,0);add(shoulder,new T.CylinderGeometry(.051,.043,.29,12),coat,0,-.135);add(shoulder,new T.SphereGeometry(.054,12,10),coat)
    const elbow=hub(shoulder,0,-.28,0);add(elbow,new T.CylinderGeometry(.043,.036,.25,12),coat,0,-.12);add(elbow,new T.SphereGeometry(.032,10,8),skin,0,-.265)
    return {shoulder,elbow}
  }
  const left=arm(-1),right=arm(1)
  right.shoulder.rotation.set(-.5,0,.13);right.elbow.rotation.x=-1.62
  // Umbrella with eight scalloped gores.
  const shade=hub(trunk,.13,.62,.13)
  const gores=8,R=.66,rings=9,seg=64,pos=[],idx=[]
  for(let i=0;i<=rings;i++)for(let j=0;j<=seg;j++){
    const f=i/rings,a=j/seg*Math.PI*2,w=.5-.5*Math.cos(a*gores)
    const r=R*f*(1-.055*w*f*f),y=.44*Math.cos(f*1.42)-.12+.022*w*f*f
    pos.push(r*Math.sin(a),y+.42,r*Math.cos(a))
    if(i&&j){const k=i*(seg+1)+j;idx.push(k-seg-2,k-1,k-seg-1,k-seg-1,k-1,k)}
  }
  const silk=new T.BufferGeometry();silk.setAttribute('position',new T.Float32BufferAttribute(pos,3));silk.setIndex(idx);silk.computeVertexNormals()
  add(shade,silk,mat(0xa64a26,.62,{side:T.DoubleSide}))
  add(shade,new T.CylinderGeometry(.007,.007,1.02,8),shoe,0,.17)
  add(shade,new T.ConeGeometry(.012,.07,8),shoe,0,.71)
  for(let i=0;i<gores;i++){
    const a=i/gores*Math.PI*2,rib=add(shade,new T.CylinderGeometry(.003,.003,.62,4),dark,Math.sin(a)*.32,.555,Math.cos(a)*.32)
    rib.rotation.set(0,a,0);rib.rotateX(Math.PI/2+.34)
  }
  shade.rotation.set(.07,0,-.09)
  let phase=0,walk=0,time=0
  return {body,p:body.position,pose(dt,speed){
    time+=dt;walk=damp(walk,speed>.1?1:0,8,dt);phase+=dt*Math.min(10.5,3.4+speed*1.35)*(speed>.1?1:0)
    const s=Math.sin(phase)
    trunk.position.y=.9+(Math.abs(Math.cos(phase))*.022-.01)*walk+Math.sin(time*1.3)*.002
    trunk.rotation.set(.045*walk,s*.05*walk,0)
    head.rotation.set(-.05,Math.sin(time*.4)*.16*(1-walk),0)
    legs.forEach(({hip,knee},k)=>{
      const q=Math.sin(phase+(k?0:Math.PI)),c=Math.cos(phase+(k?0:Math.PI))
      hip.rotation.x=-q*.42*walk;knee.rotation.x=Math.max(0,c)*.7*walk+.02
    })
    left.shoulder.rotation.set(s*.34*walk,0,-.09);left.elbow.rotation.x=-.16-.2*walk
    shade.rotation.z=-.09+Math.sin(time*.9)*.012+s*.012*walk
  }}
}
