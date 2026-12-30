import * as T from '../lib/three.module.js'
const V=(...p)=>new T.Vector3(...p),tau=Math.PI*2
const gold=new T.MeshStandardMaterial({color:0xc69b52,metalness:.54,roughness:.31})
const light=new T.MeshBasicMaterial({color:0xffdb8b})
const slate=new T.MeshStandardMaterial({color:0x273b3f,roughness:.37,metalness:.3})

export function sculpture(kind){
  const root=new T.Group(), crown=new T.Group()
  let seed=1456+kind*991
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const pick=(a,b)=>a+(b-a)*random()
  const almond=kind===0,acacia=kind===1,willow=kind===2
  const positions=[],colors=[],indices=[]
  const leaves=[],blossoms=[]
  const fruit=almond?[0xffc1bb,0xfff2e7,0xffffff,0xf79ea9]:[0xe2a34a,0xffdf81]
  const foliage=acacia?[0x4b6338,0x7f8a42,0x2b4631,0x8d9850,0x6c7038]:willow?
    [0x2c5544,0x4d7350,0x7d9558,0x688d5c,0x244e43,0x9a9a56]:[0x777232,0x9b9750]
  const wood=acacia?0x4d3a2c:willow?0x493d32:0x4d3a31
  function limb(points,r1,r2,sides=6){
    const base=positions.length/3,axis=V(0,0,1),normal=V(),radial=V()
    const t=V(),c=new T.Color(wood)
    for(let i=0;i<points.length;i++){
      t.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]).normalize()
      if(Math.abs(t.dot(axis))>.995)axis.set(1,0,0)
      normal.crossVectors(t,axis).normalize()
      axis.crossVectors(normal,t).normalize()
      const radius=T.MathUtils.lerp(r1,r2,i/(points.length-1))
      for(let j=0;j<sides;j++){
        const a=j*tau/sides,variation=.78+.23*Math.sin(j*79)+.18*random()
        radial.copy(normal).multiplyScalar(Math.cos(a)).addScaledVector(axis,Math.sin(a))
        radial.multiplyScalar(radius*(.94+.065*Math.cos(j*13+i*.6))).add(points[i])
        positions.push(...radial.toArray())
        colors.push(c.r*variation,c.g*variation,c.b*variation)
        if(i){
          const l=base+i*sides+j,r=base+i*sides+(j+1)%sides
          indices.push(l-sides,l,r-sides,r-sides,l,r)
        }
      }
    }
  }
  function curve(a,b,r,thin,bend=0,n=5){
    const points=[]
    const dx=pick(-.23,.23),dz=pick(-.18,.18)
    for(let i=0;i<=n;i++){
      const f=i/n,k=Math.sin(Math.PI*f)
      const p=a.clone().lerp(b,f)
      p.x+=k*(dx+.035*Math.sin(6*f))
      p.z+=k*dz
      p.y+=k*bend
      points.push(p)
    }
    limb(points,r,thin,r>.16?12:r>.06?7:4)
    return points
  }
  const trunk=[V(0,.13,0),V(-.12,.48,.05),V(.03,1.1,0),V(.2,1.64,-.15),V(.18,2.12,-.12),V(-.06,2.66,0),V(-.15,3.02,.08)]
  limb(trunk,.52,.23,20)
  for(let k=0;k<11;k++){
    const a=k*tau/11
    curve(V(0,.78,0),V(1.38*Math.cos(a),.21,1.38*Math.sin(a)),.235,.017,-.17,6)
  }
  function leaf(point,width,length,angle,tilt,flower=false){
    const pool=flower?fruit:foliage
    const o=new T.Object3D()
    o.position.copy(point)
    o.rotation.set(tilt,angle,willow?pick(-.37,.37):pick(-1.3,1.3),'YXZ')
    o.scale.set(width,length,width)
    o.updateMatrix()
    const c=new T.Color(pool[Math.floor(random()*pool.length)])
    ;(flower?blossoms:leaves).push([o.matrix,c])
  }
  function tuft(p,s){
    const count=almond?26:44
    for(let i=0;i<count;i++){
      let q=V(pick(-1,1),pick(-1,1),pick(-1,1)).normalize().multiplyScalar(s*Math.pow(random(),.36))
      q.y*=acacia?.47:.87
      q.add(p)
      const flower=almond&&random()<.84
      if(flower){
        const r=pick(.038,.105)
        leaf(q,r,r,random()*tau,pick(-1.2,1.2),true)
      }else leaf(q,willow?.03:.045,pick(.12,.2),random()*tau,pick(.55,1.8))
    }
  }
  // Willow shoots curve out of a branch, then hang under their own weight.
  function cascade(p){
    const path=[p],len=Math.min(p.y-.61,pick(1.14,4.1))
    const bend=pick(-.38,.38)
    for(let j=1;j<=20;j++){
      const f=j/20
      const q=p.clone().add(V(bend*f+.10*Math.sin(5*f),-len*f,.12*Math.sin(f*6)))
      path.push(q)
      for(let side of [-1,1]){
        const tip=q.clone().add(V(side*.06,-pick(.03,.12),pick(-.1,.1)))
        leaf(tip,pick(.013,.027),pick(.13,.25),random()*tau,pick(-.44,.44))
      }
    }
    limb(path,.013,.002,3)
  }
  for(let i=0;i<11;i++){
    const a=i*2.4,base=trunk[3+i%4]
    const reach=i<7?pick(1.45,2.31):pick(.36,1.35)
    const height=acacia?4.1+pick(-.4,.5):3.48+pick(0,1.36)+.9*(i>=7)
    const fork=V(Math.cos(a)*reach,height,Math.sin(a)*reach)
    const bough=curve(base,fork,.187,.055,-.24,7)
    for(let j=0;j<6;j++){
      const angle=a+pick(-1.35,1.35),d=pick(.7,1.55)*(acacia?1.25:1)
      const origin=bough[4+j%4]
      const end=fork.clone().add(V(Math.cos(angle)*d,pick(.29,acacia?.94:1.32),Math.sin(angle)*d))
      curve(origin,end,.06,.013,willow?.48:0,4)
      for(let k=0;k<6;k++){
        const dir=random()*tau,l=pick(.2,.76)
        const tip=end.clone().add(V(l*Math.sin(dir),pick(-.22,acacia?.37:.69),l*Math.cos(dir)))
        curve(end,tip,.02,.003,.08,3)
        if(willow){
          if(k<4)cascade(tip)
          if(k%2===0)tuft(tip,.32)
        }else{
          tuft(tip,acacia?.49:.38)
          if(almond&&k%2===0)tuft(end,.26)
        }
      }
    }
  }
  const bark=new T.BufferGeometry()
  bark.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  bark.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  bark.setIndex(indices)
  bark.computeVertexNormals()
  crown.add(new T.Mesh(bark,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82})))
  function batch(list,flowers){
    if(!list.length)return
    const shape=new T.BufferGeometry()
    const pts=flowers?[]:[0,.44,0, -1,0,0, 0,-.72,.24, 1,0,0]
    const tris=[0,1,2,0,2,3]
    if(flowers){
      pts.push(0,0,.3)
      tris.length=0
      for(let i=0;i<10;i++){
        const a=i*tau/10,r=i%2?.56:1
        pts.push(r*Math.cos(a),r*Math.sin(a),0)
        tris.push(0,i+1,1+(i+1)%10)
      }
    }
    shape.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    shape.setIndex(tris);shape.computeVertexNormals()
    const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({side:T.DoubleSide}),list.length)
    list.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
    crown.add(mesh)
  }
  batch(leaves,false);batch(blossoms,true)
  root.add(crown)
  for(const [r,y,h,m] of [[2.1,.044,.095,slate],[2.025,.107,.04,light],[1.96,.155,.09,gold],[1.88,.213,.07,slate]]){
    const plinth=new T.Mesh(new T.CylinderGeometry(r,r+.028,h,72),m)
    plinth.position.y=y;root.add(plinth)
  }
  root.userData.crown=crown
  return root
}
