import * as T from '../lib/three.module.js'
const color=c=>new T.Color(c)
const cube=new T.BoxGeometry(),twig=new T.CylinderGeometry(.6,1,1,5)
const up=new T.Vector3(0,1,0)
// Bake small, fixed components to one vertex-colour buffer per material.
export class Batch{
  p=[]; c=[]; n=[]
  put(shape,paint,pos,scale,rot){
    const mesh=new T.Object3D()
    mesh.position.fromArray(pos)
    mesh.scale.fromArray(scale)
    if(rot?.isQuaternion)mesh.quaternion.copy(rot)
    else if(rot)mesh.rotation.set(...rot)
    mesh.updateMatrix()
    const m=mesh.matrix,nm=new T.Matrix3().getNormalMatrix(m)
    const a=shape.attributes,pt=new T.Vector3(),rgb=color(paint)
    const idx=shape.index
    for(let i=0;i<(idx?idx.count:a.position.count);i++){
      const v=idx?idx.getX(i):i
      pt.fromBufferAttribute(a.position,v).applyMatrix4(m)
      this.p.push(pt.x,pt.y,pt.z)
      pt.fromBufferAttribute(a.normal,v).applyNormalMatrix(nm)
      this.n.push(pt.x,pt.y,pt.z)
      this.c.push(rgb.r,rgb.g,rgb.b)
    }
  }
  box(paint,pos,scale,rot){this.put(cube,paint,pos,scale,rot)}
  branch(a,b,r,paint){
    const d=b.clone().sub(a),l=d.length()
    this.put(twig,paint,a.clone().lerp(b,.5).toArray(),[r,l,r],new T.Quaternion().setFromUnitVectors(up,d.normalize()))
  }
  build(unlit=false){
    const g=new T.BufferGeometry()
    for(const [name,data] of [['position',this.p],['normal',this.n],['color',this.c]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,3))
    const material=unlit?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.18})
    return new T.Mesh(g,material)
  }
}
