import {Batch} from './scenery.js'
import * as T from '../lib/three.module.js'

// Silhouettes in normalized artwork coordinates. The wall and the hinged panels
// share UVs, so the hand-painted design stays aligned across the opening.
export function gate(type,texture,view){
  const group=new T.Group()
  const [w,h,a,b,top]=[
    [4.25,5.32,.389,0,.786],
    [3.12,6.22,.358,.63,.838],
    [5.0,4.27,.226,0,.923]
  ][type]
  const x0=type===1?1/3:0, span=type===1?1/3:1
  const face=new T.MeshBasicMaterial({map:texture,alphaTest:.39,side:T.DoubleSide,fog:false})
  function shape(points,holes=[],pivot=0,depth=0,material=face){
    const polygon=pts=>pts.map(([x,y])=>new T.Vector2((x-.5)*w-pivot,y*h))
    const outline=new T.Shape(polygon(points))
    for(const path of holes)outline.holes.push(new T.Path(polygon(path)))
    const g=new T.ShapeGeometry(outline)
    const {position,uv}=g.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,x0+((position.getX(i)+pivot)/w+.5)*span,position.getY(i)/h)
    const obj=new T.Mesh(g,material)
    obj.position.set(pivot,0,depth)
    group.add(obj)
    return obj
  }
  const curve=(from,to)=>Array.from({length:21},(_,i)=>{
    const t=T.MathUtils.lerp(from,to,i/20)
    const y=
      type===1?top-.18*Math.abs(t)-.075*t*t:top
    return [.5+t*a,y]
  })
  const opening=[[.5-a,b],...curve(-1,1),[.5+a,b]]
  opening[0][1]=opening.at(-1)[1]=type===2?.054:type===0?.045:.047
  const sill=opening[0][1]
  shape([[0,0],[1,0],[1,1],[0,1]],[opening])
  // Look through the opening onto the destination's skyline.
  const aura=view&&new T.ShaderMaterial({
    uniforms:{view,center:{value:[.215,.208,.385][type]},dims:{value:new T.Vector2(w,h)}},
    side:T.DoubleSide,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform vec2 dims;uniform sampler2D view;uniform float center;
      void main(){
        vec2 uv=vec2(center+.40*p.x/dims.y,p.y/dims.y);
        vec3 color=texture2D(view,uv).rgb;
        gl_FragColor=vec4(pow(mix(color,vec3(1.,.89,.72),.12),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  })
  const glow=view&&shape(opening,[],0,-.002,aura)
  if(glow)glow.visible=false
  const sides=[-1,1].map(sign=>{
    const points=sign<0?curve(-1,0):curve(0,1)
    const pivot=sign*w*a
    return shape([[points[0][0],sill],...points,[points.at(-1)[0],sill]],[],pivot,.012)
  })
  group.userData.open=t=>{
    if(glow)glow.visible=t>.001
    sides.forEach((m,i)=>{
      const sign=i?1:-1
      if(type===2)m.position.x=sign*w*a*(1+t)
      else m.rotation.y=-sign*t*1.46
    })
  }
  if(type===2){
    const joinery=new Batch()
    const timber='#8c502e',trim='#512d1f',lime='#e9e4d8',granite='#9d9485'
    const wood=(m,x,y,z,l,height,d)=>joinery.box(m,[x,y,z],[l,height,d])
    // The paper panels sit behind the posts and above a shallow raised toenmaru.
    for(const s of [-1,1]){
      wood(lime,2.96*s,2.18,-.115,.92,3.68,.18)
      for(const y of [.65,3.62])wood(timber,2.96*s,y,.01,.94,.12,.19)
      for(const x of [2.48,3.46]){
        wood(timber,x*s,2.22,.04,.26,3.93,.38)
        wood('#b6784a',x*s-.1,2.22,.235,.037,3.6,.016)
        wood(granite,x*s,.21,.01,.39,.42,.46)
        wood(trim,x*s,3.9,.02,.37,.16,.48)
        wood('#ac7043',x*s,3.99,.02,.42,.09,.51)
      }
    }
    wood(timber,0,4.13,0,7.32,.24,.47)
    wood(trim,0,4.26,0,7.34,.05,.48)
    wood(trim,0,.26,.85,7.18,.24,2.18)
    for(let i=0;i<8;i++)wood(['#b27246','#92512d','#ae6738'][i%3],0,.41,.12+i*.25,7.24,.08,.236)
    wood('#b77749',0,.348,1.95,7.24,.115,.12)
    for(const x of [-3.27,-1.55,1.55,3.27])wood(granite,x,.105,1.62,.4,.21,.47)
    wood(granite,0,.11,2.26,3.05,.22,.62)
    const house=joinery.build()
    // Subtle grain follows the direction of the posts and floorboards.
    house.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 timberPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n timberPos=position;')
      shader.fragmentShader='varying vec3 timberPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=timberPos;
        bool upright=p.y>.46&&p.y<3.89;
        float u=upright?p.x+p.z:p.y+p.z;
        float v=upright?p.y:p.x;
        float grain=sin(210.*u+1.8*sin(40.*u+2.*v)+.6*sin(5.*v+u*4.));
        if(vColor.r>vColor.b*2.2)diffuseColor.rgb*=.95+.081*grain+.095*sin(42.*u+.74*sin(4.*v));
        else if(upright)diffuseColor.rgb*=.77+.23*smoothstep(.0,.20,min(p.y-.46,3.89-p.y));`)
    }
    group.add(house)
  }
  group.userData.height=h
  return group
}
