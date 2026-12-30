import * as T from '../lib/three.module.js'

// One sky for the dome, the lake and every wet floor: colour is looked up by
// direction, so reflections stay correct wherever the camera floats.
const skyLib=`
  uniform sampler2D town,desert,crags,heavenTex;
  uniform vec3 weights;
  uniform float altitude;
  vec3 skyAt(vec3 d){
    float s=d.x/max(.0001,length(d.xz));
    float u=.5+.485*(.42*s+.58*asin(clamp(s,-1.,1.))*.63662);
    float el=degrees(asin(clamp(d.y,-1.,1.)));
    float v=el/57.;
    vec3 c=texture2D(town,vec2(u,min(.985,.232+v))).rgb*weights.x
      +texture2D(desert,vec2(u,min(.985,.243+v))).rgb*weights.y
      +texture2D(crags,vec2(u,min(.985,.205+v))).rgb*weights.z;
    vec3 zenith=vec3(.17,.12,.23)*weights.x+vec3(.24,.25,.30)*weights.y+vec3(.17,.23,.26)*weights.z;
    c=mix(c,zenith,smoothstep(24.,43.,el));
    vec3 h=texture2D(heavenTex,vec2(u,clamp(.33+el/62.,.01,.985))).rgb;
    return mix(c,h,altitude);
  }
  float rand(vec2 p){return fract(sin(dot(p,vec2(113.31,19.73)))*43758.5);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
  }
`
const passWorld=`
  varying vec3 pos;varying vec4 screen;
  void main(){
    pos=(modelMatrix*vec4(position,1.)).xyz;
    screen=projectionMatrix*viewMatrix*vec4(pos,1.);
    gl_Position=screen;
  }`
export const LAKE=-12
export const DECK=16.3

export function atmosphere(scene,loader,centers,bases){
  const clock={value:0},mix={value:new T.Vector3(0,0,1)},altitude={value:0}
  const load=url=>{const t=loader.load(url);t.wrapS=T.MirroredRepeatWrapping;return {value:t}}
  const photos=[load('img/seoul-night.webp'),load('img/1.webp'),load('img/2.webp')]
  const shared={time:clock,weights:mix,altitude,hush:{value:1},town:photos[0],desert:photos[1],crags:photos[2],heavenTex:load('img/clouds.webp')}

  const dome=new T.Mesh(new T.SphereGeometry(300,48,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,uniforms:shared,
    vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:skyLib+`varying vec3 d;
      void main(){gl_FragColor=vec4(pow(max(skyAt(normalize(d)),0.),vec3(2.2)),1.);
      #include <colorspace_fragment>
      }`
  }))
  dome.frustumCulled=false;dome.renderOrder=-1000
  dome.onBeforeRender=(_,__,cam)=>{dome.position.copy(cam.position);dome.updateMatrixWorld();dome.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,dome.matrixWorld)}
  scene.add(dome)

  // The lake far below. Undersides of the three gardens are traced analytically.
  const lake=new T.Mesh(new T.PlaneGeometry(620,620).rotateX(-Math.PI/2),new T.ShaderMaterial({
    transparent:true,
    uniforms:{...shared,cs:{value:centers.map((x,i)=>new T.Vector2(x,bases[i]))}},
    vertexShader:passWorld,
    fragmentShader:skyLib+`varying vec3 pos;uniform float time;uniform vec2 cs[3];
      void main(){
        vec3 v=pos-cameraPosition;float dist=length(v);v/=dist;
        float calm=exp(-dist*.012);
        vec2 p=pos.xz;
        vec2 n=vec2(noise(p*vec2(.35,1.3)+time*.35)-.5,noise(p*vec2(1.1,.42)-time*.28)-.5)
          +.6*vec2(noise(p*3.1+time*.8)-.5,noise(p*3.7-time*.7)-.5)*calm;
        vec3 r=normalize(vec3(v.x+n.x*.2,-v.y,v.z+n.y*.2));
        vec3 c=skyAt(r)*.74;
        for(int i=0;i<3;i++){
          float t=(cs[i].y-1.6-pos.y)/max(.02,r.y);
          float q=length(pos.xz+r.xz*t-vec2(cs[i].x,0.));
          float a=1.-smoothstep(12.,19.5,q);
          c=mix(c,vec3(.035,.055,.066),a*.15);
        }
        c=mix(c,vec3(.02,.075,.09),.16+.34*max(0.,-v.y));
        float far=1.-smoothstep(130.,280.,dist);
        gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),far);
        #include <colorspace_fragment>
      }`
  }))
  lake.position.y=LAKE;lake.renderOrder=-900;scene.add(lake)

  const mirrorMap=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType})
  const splash={value:new T.Vector3(0,0,-10)}
  const tints=[[.050,.030,.055],[.120,.078,.045],[.022,.052,.060]]
  const floors=centers.map((x,i)=>{
    const m=new T.Mesh(new T.CircleGeometry(DECK,128).rotateX(-Math.PI/2),new T.ShaderMaterial({
      uniforms:{...shared,splash,refl:{value:mirrorMap.texture},own:{value:0},center:{value:new T.Vector2(x,0)},bed:{value:new T.Vector3(...tints[i])}},
      vertexShader:passWorld,
      fragmentShader:skyLib+`varying vec3 pos;varying vec4 screen;
        uniform sampler2D refl;uniform vec3 splash,bed;uniform vec2 center;uniform float time,own;
        float rings(vec2 q,float speed){
          vec2 cell=floor(q);float seed=rand(cell);
          vec2 p=fract(q)-.5+.28*vec2(seed-.5,rand(cell+9.)-.5);
          float r=length(p),age=fract(time*speed+seed*12.),d=r-.38*age;
          return cos(d*110.)*exp(-abs(d)*27.)*(1.-age)*smoothstep(0.,.055,age);
        }
        float line(float d,float w){float f=fwidth(d);return 1.-smoothstep(w,w+f*1.5,abs(d));}
        void main(){
          vec2 uv=screen.xy/screen.w*.5+.5,p=pos.xz-center;
          vec3 v=pos-cameraPosition;float dist=length(v);v/=dist;
          float close=exp(-dist*.075),rad=length(p),ang=atan(p.x,-p.y);
          float drops=(rings(pos.xz*.8,.8)+rings(pos.xz*1.25+12.3,.62))*close;
          float age=time-splash.z;
          if(age<2.){float k=length(pos.xz-splash.xy)-age*1.5;drops+=cos(k*22.)*exp(-abs(k)*4.)*(2.-age)*.4;}
          float wave=noise(pos.xz*vec2(2.1,2.4)+time*.35)+noise(pos.xz*vec2(5.2,4.6)-time*.5)*.5-.75;
          vec3 r=normalize(vec3(v.x+wave*.03+drops*.03,-v.y,v.z+wave*.03));
          vec3 mirrored=mix(skyAt(r)*.8,pow(max(texture2D(refl,vec2(uv.x,1.-uv.y)+vec2(wave*.0045+drops*.004,wave*.009+drops*.012)).rgb,0.),vec3(.4545)),own);
          float grain=noise(p*1.3)*.5+noise(p*6.)*.3+noise(p*31.)*.2;
          vec3 stone=bed*(.7+1.1*grain);
          // Honed paving: concentric joints with staggered radial cuts.
          float course=rad/1.9,ringId=floor(course),count=10.+ringId*8.;
          float joint=max(line((fract(course)-.5)*1.9-.95,.012),line((fract(course)-.5)*1.9+.95,.012));
          float cut=(fract(ang/6.28318*count+.5*mod(ringId,2.))-.5)*6.28318*rad/count;
          joint=max(joint,line(abs(cut)-3.14159*rad/count,.01));
          stone*=1.-.5*joint*step(3.,rad);
          float fres=mix(.36,.93,pow(1.-clamp(-v.y,0.,1.),2.4));
          vec3 c=mix(stone,mirrored,fres);
          float inlay=max(line(rad-12.9,.045),line(rad-4.9,.03));
          c=mix(c,vec3(.86,.62,.33)*(.55+.6*mirrored),inlay*.8);
          c+=vec3(.5,.6,.64)*max(0.,drops)*.26;
          c*=.72+.28*smoothstep(16.3,14.6,rad);
          gl_FragColor=vec4(pow(max(c,0.),vec3(2.2)),1.);
          #include <colorspace_fragment>
        }`
    }))
    m.position.set(x,bases[i],0);scene.add(m);return m
  })

  const DROPS=3400,drops=new T.BufferGeometry(),pts=[],seeds=[],heads=[]
  for(let i=0;i<DROPS;i++){
    const p=[Math.random()*52,Math.random()*26,Math.random()*52],a=Math.random()
    pts.push(...p,...p);seeds.push(a,a);heads.push(0,1)
  }
  drops.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  drops.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
  drops.setAttribute('head',new T.Float32BufferAttribute(heads,1))
  const rain=new T.LineSegments(drops,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:shared,
    vertexShader:`attribute float seed,head;uniform float time,hush;varying float mist;
      void main(){
        vec3 size=vec3(52.,26.,52.),p=position;
        p.y-=time*(9.+seed*6.);
        p=mod(p-cameraPosition+size*.5,size)-size*.5+cameraPosition;
        p.y+=head*(.16+seed*.42);p.x+=head*.012;
        vec4 v=modelViewMatrix*vec4(p,1.);
        mist=hush*(.09+.17*seed)*(1.-head*.9)*smoothstep(.8,5.,-v.z)*smoothstep(27.,14.,-v.z);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float mist;void main(){gl_FragColor=vec4(.80,.91,1.,mist);}`
  }))
  rain.frustumCulled=false;scene.add(rain)

  // The homepage banner still, used only while its five paintings glide in.
  const still=loader.load('../001/film/lake.webp'),veil={value:0}
  const curtain=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms:{photo:{value:still},veil,aspect:{value:1}},
    vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D photo;uniform float veil,aspect;varying vec2 tex;
      void main(){vec2 q=vec2(.5+(tex.x-.5)*min(1.,aspect/1.7778),.5+(tex.y-.5)*min(1.,1.7778/aspect));
        gl_FragColor=vec4(pow(texture2D(photo,q).rgb,vec3(2.2)),veil);
        #include <colorspace_fragment>
      }`
  }))
  curtain.frustumCulled=false;curtain.renderOrder=50;scene.add(curtain)

  const mirror=new T.PerspectiveCamera()
  function reflect(renderer,camera,base,hidden){
    mirror.copy(camera)
    mirror.position.y=2*base-mirror.position.y
    mirror.rotation.x*=-1
    mirror.updateMatrixWorld()
    const seen=[lake,rain,curtain,...floors,...hidden].map(o=>[o,o.visible])
    for(const [o] of seen)o.visible=false
    renderer.setRenderTarget(mirrorMap);renderer.render(scene,mirror);renderer.setRenderTarget(null)
    for(const [o,v] of seen)o.visible=v
  }
  return {photos,clock,mix,altitude,splash,floors,lake,rain,dome,veil,curtain,reflect,shared,resize(w,h){
    curtain.material.uniforms.aspect.value=w/h
    const s=Math.min(.72,1100/w,760/h)
    mirrorMap.setSize(Math.round(w*s),Math.round(h*s))
  }}
}
