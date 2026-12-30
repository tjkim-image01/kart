import * as T from 'three';
import {works,halls,under} from './data.js';
import {Bars,weave,vec,random,smooth,damp,lerp} from './bars.js';
import {stands,S} from './nav.js';

export const SEA=-22,ROOM={y:-35.4,r:9.4,step:7.4};   // 땅의 높이, 지하 전시실의 가운데와 벽까지의 거리
export const DISPLAY="'Gasoek One','IBM Plex Sans KR',sans-serif",SANS="'IBM Plex Sans KR',sans-serif";
const loader=new T.TextureLoader();
export const flat=(color,o)=>new T.MeshBasicMaterial({color,toneMapped:false,...o});
export const matte=(color,o)=>new T.MeshStandardMaterial({color,roughness:.86,...o});
export function mesh(to,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);to.add(o);return o}
export const plane=(to,w,h,m,x,y,z)=>mesh(to,new T.PlaneGeometry(w,h),m,x,y,z);
export function draw(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
// 낱말 단위로 줄을 바꿔 쓴다. 마지막 줄의 y 를 돌려준다.
export function write(c,text,x,y,width,line,max=99){
 const words=text.split(/\s+/);let row='',n=0;
 for(let i=0;i<words.length;i++){
  const next=row?row+' '+words[i]:words[i];
  if(row&&c.measureText(next).width>width){
   if(++n===max){while(c.measureText(row+'…').width>width)row=row.slice(0,-1);c.fillText(row+'…',x,y);return y}
   c.fillText(row,x,y);row=words[i];y+=line;
  }else row=next;
 }
 c.fillText(row,x,y);return y;
}
const small=[];
export function picture(n){
 if(!small[n]){const t=small[n]=loader.load(works[n].small);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8}
 return small[n];
}
// 지금 보는 작품 하나만 큰 사진으로 바꿔 그래픽 메모리를 아낀다.
let sharp=null;
export function sharpen(o){
 if(sharp?.o===o)return;
 if(sharp){sharp.o.material.map=picture(sharp.n);sharp.t?.dispose();sharp=null}
 if(!o)return;
 const me=sharp={o,n:o.userData.work,t:null};
 loader.load(works[me.n].src,t=>{
  if(sharp!==me){t.dispose();return}
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;me.t=t;o.material.map=t;
 });
}
// 앞·뒤 면을 뺀 네 테두리 상자. 그림 앞면이 상자 앞면과 겹쳐 깜빡이지 않게 한다.
function rim(w,h,d){
 const g=new T.BoxGeometry(w,h,d);
 g.setIndex(Array.from(g.index.array.slice(0,24)));g.clearGroups();return g;
}
// 작품은 원래 비율과 색 그대로 건다. 빛과 안개의 영향을 받지 않는다.
export function painting(to,n,w,h,x=0,y=0,z=0,depth=.08){
 const k=works[n],f=Math.min(w/k.w,h/k.h),g=new T.Group();g.position.set(x,y,z);to.add(g);
 const bw=k.w*f,bh=k.h*f;
 const side=mesh(g,rim(bw,bh,depth),matte('#f4f2f4'),0,0,depth/2);side.castShadow=true;
 const face=plane(g,bw,bh,flat('#fff',{map:picture(n),fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),0,0,depth);face.castShadow=true;
 face.userData={work:n,w:bw,h:bh};g.userData={face,w:bw,h:bh};return g;
}
export const night=new T.Color('#0d0716');
export function palette(){
 const P={g:new T.Color(halls[0].g),i:new T.Color(halls[0].i),night:0,to:{g:new T.Color(halls[0].g),i:new T.Color(halls[0].i),night:0}};
 P.aim=(g,i,n=0)=>{P.to.g.set(g);P.to.i.set(i);P.to.night=n;P.ui=[g,i]};
 P.tick=(dt,speed=2.2)=>{const k=1-Math.exp(-dt*speed);P.g.lerp(P.to.g,k);P.i.lerp(P.to.i,k);P.night=lerp(P.night,P.to.night,k)};
 return P;
}
export function lights(scene,renderer,phone){
 const hemi=new T.HemisphereLight('#ffffff','#b9b4c4',1.75),sun=new T.DirectionalLight('#fff4e4',2.1);
 sun.position.set(52,86,34);sun.target.position.set(12,-6,-16);sun.castShadow=true;
 sun.shadow.mapSize.setScalar(phone?2048:4096);
 Object.assign(sun.shadow.camera,{left:-66,right:66,top:62,bottom:-62,near:10,far:210});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
 scene.add(hemi,sun,sun.target);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 return {hemi,sun};
}
function silhouette(){
 const s=new T.Shape();
 [[-.5,0],[-.4,0],[-.4,.78],[-.02,.78],[-.02,.1],[.09,.1],[.09,.78],[.42,.78],[.42,.02],[.52,.02],[.52,1.02],[.12,1.08],[.1,2.16],[.02,2.2],[-.06,2.14],[-.36,2.2],[-.44,2.27],[-.54,2.2]].forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));
 return new T.ShapeGeometry(s);
}
const star=()=>draw(64,64,c=>{
 const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.14,'#ffffffcc');g.addColorStop(.36,'#ffffff2c');g.addColorStop(1,'#fff0');
 c.fillStyle=g;c.fillRect(0,0,64,64);c.fillStyle='#fff';c.beginPath();for(const [x,y] of [[32,3],[33.6,30.4],[61,32],[33.6,33.6],[32,61],[30.4,33.6],[3,32],[30.4,30.4]])c.lineTo(x,y);c.fill();
});
export function sky(scene,P){
 const u={g:{value:P.g},i:{value:P.i},night:{value:0},high:{value:0}};
 const dome=mesh(scene,new T.SphereGeometry(460,48,32),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 g;uniform float night,high;
   float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){float y=normalize(d).y;
    vec3 low=mix(g,g*1.12+.03,smoothstep(.0,.2,y)*(1.-night));
    vec3 top=mix(g*.8,mix(g,vec3(.004,.002,.012),.86),night);
    vec3 c=mix(low,top,smoothstep(.02,.95,y));
    c=mix(c,mix(g*.92,g*.35,night),smoothstep(0.,-.8,y)*(1.-high));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)/170.;}`}));
 dome.renderOrder=-20;dome.frustumCulled=false;
 const r=random(77),far=new T.Group();scene.add(far);
 // 먼 곳의 의자 그림자: 작품 뒤편에 겹쳐 선 회색 의자처럼 색의 짙기로만 멀고 가까움을 말한다
 const shape=silhouette(),tints=[.2,.13,.075].map(k=>({k,m:flat('#888',{fog:false,side:T.DoubleSide})}));
 for(let k=0;k<17;k++){
  const layer=k%3,a=k/17*Math.PI*2+.12,R=[130,185,250][layer]+r()*22,h=[30,46,66][layer]*(.8+.4*r());
  const o=mesh(far,shape,tints[layer].m,Math.sin(a)*R+12,SEA-1,Math.cos(a)*R-16);o.scale.set(h*.92*(r()<.5?-1:1),h,1);o.lookAt(12,SEA-1,-16);o.renderOrder=-12+(2-layer);
 }
 const starPos=[];for(let k=0;k<1500;k++){const a=r()*Math.PI*2,y=.03+.97*r(),s=Math.sqrt(1-y*y);starPos.push(420*s*Math.cos(a),420*y,420*s*Math.sin(a))}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(starPos,3));
 const starMap=star(),stars=new T.Points(geo,new T.PointsMaterial({map:starMap,size:5,transparent:true,opacity:0,depthWrite:false,fog:false,blending:T.AdditiveBlending}));
 stars.renderOrder=-15;stars.frustumCulled=false;scene.add(stars);
 // 허공을 지나는 가는 선과 뾰족한 삼각형
 const b=new Bars(),tri=[],ink=flat('#000',{side:T.DoubleSide});
 for(let k=0;k<54;k++){
  const a=r()*Math.PI*2,R=36+r()*62,p=vec(16+Math.sin(a)*R,-16+r()*58,-18+Math.cos(a)*R),e=vec((r()-.5)*34,(r()-.35)*40,(r()-.5)*34);
  b.bar(p,p.clone().add(e),.07+.09*r(),.07,'#fff');
  if(k%4===0){const q=e.clone().normalize(),n=vec(q.y,-q.x,0).multiplyScalar(1.1+r());for(const v of [p,p.clone().addScaledVector(q,9+5*r()),p.clone().addScaledVector(q,3).add(n)])tri.push(v.x,v.y,v.z)}
 }
 const air=b.mesh(ink);air.castShadow=false;scene.add(air);
 const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(tri,3));const shards=mesh(scene,tg,ink);
 // 땅: 그림의 바탕면. 승강로가 지나갈 네모난 자리만 비운다
 const gs=new T.Shape();gs.absarc(0,0,450,0,Math.PI*2);gs.holes.push(square(1.95));
 const land=mesh(scene,new T.ShapeGeometry(gs,64),new T.MeshLambertMaterial({color:'#fff'}),0,SEA,0);land.rotation.x=-Math.PI/2;land.receiveShadow=true;
 scene.fog=new T.FogExp2('#fff',.0042);
 const mixInk=new T.Color();
 return {far,stars,starMap,air,shards,land,dome,tick(cam,t,L,high=0){
  u.night.value=P.night;u.high.value=high;dome.position.copy(cam.position);stars.position.copy(cam.position);stars.rotation.y=t*.004;
  stars.material.opacity=smooth(P.night*1.25)*.95;
  scene.fog.color.copy(P.g).multiplyScalar(1-.08*P.night);land.material.color.copy(P.g);ink.color.copy(P.i);
  for(const {k,m} of tints)m.color.copy(mixInk.copy(P.g).lerp(P.i,P.i.g>P.g.g?k*.34:k));
  L.hemi.intensity=lerp(1.75,1.5,P.night);L.sun.intensity=lerp(2.1,1.15,P.night);
  L.hemi.groundColor.set('#d9d4dd').lerp(P.g,.45);
 }};
}
function square(h){const p=new T.Path();p.moveTo(-h,-h);p.lineTo(-h,h);p.lineTo(h,h);p.lineTo(h,-h);p.closePath();return p}
function floorArt(h,n){
 return draw(2048,2048,(c,w)=>{
  const u=w/20,r=random(9+n),at=v=>(v+10)*u;c.fillStyle=h.floor;c.fillRect(0,0,w,w);
  // 테두리: 겹치는 자리마다 바탕과 선이 색을 바꾸는 격자
  const weaveBand=(x,y,W,H)=>{
   const cut=(len,min,max)=>{const a=[0];while(a.at(-1)<len)a.push(a.at(-1)+min+r()*(max-min));return a};
   const xs=cut(W,.09*u,.62*u),ys=cut(H,.09*u,.62*u);c.save();c.beginPath();c.rect(x,y,W,H);c.clip();c.fillStyle=h.i==='#E8DA45'?'#C2247E':h.i;
   xs.forEach((a,i)=>ys.forEach((b,j)=>{if((i+j)%2)c.fillRect(x+a,y+b,(xs[i+1]??W)-a+.5,(ys[j+1]??H)-b+.5)}));c.restore();
  };
  const o=.34*u,k=.82*u;weaveBand(o,o,w-2*o,k);weaveBand(o,w-o-k,w-2*o,k);weaveBand(o,o,k,w-2*o);weaveBand(w-o-k,o,k,w-2*o);
  const ink=n===2?'#E8DA45':h.i;
  c.strokeStyle=ink;
  for(let q=0;q<26;q++){c.globalAlpha=.16+.4*r();c.lineWidth=1.5+r()*6;const a=at(-8+16*r()),b=at(-8+16*r()),L=u*(2+7*r()),f=r()<.6?(r()<.5?0:Math.PI/2)+(r()-.5)*.1:r()*3;c.beginPath();c.moveTo(a,b);c.lineTo(a+L*Math.cos(f),b+L*Math.sin(f));c.stroke()}
  c.globalAlpha=1;
  // 가운데 자리
  c.lineWidth=.05*u;c.strokeStyle=ink;c.strokeRect(at(-1.75),at(-1.75),3.5*u,3.5*u);c.lineWidth=.02*u;c.strokeRect(at(-1.95),at(-1.95),3.9*u,3.9*u);
  if(n===1){c.fillStyle=ink;for(const [x,y] of [[-.29,-.26],[.29,-.26],[-.29,.26],[.29,.26]])c.fillRect(at(x)-.07*u,at(y)-.07*u,.14*u,.14*u);
   for(let q=0;q<4;q++){c.save();c.translate(at(0),at(0));c.rotate(q*Math.PI/2);c.beginPath();c.moveTo(-.22*u,-1.42*u);c.lineTo(.22*u,-1.42*u);c.lineTo(0,-1.02*u);c.fill();c.restore()}}
  if(n===0){c.lineCap='butt';c.strokeStyle='#D4246F';c.lineWidth=.16*u;for(const [x,y,X,Y] of [[-6.2,3.2,-3.4,2.4],[3.6,-3.2,4.9,-5.4],[1.2,6.6,3.4,7.1]]){c.beginPath();c.moveTo(at(x),at(y));c.lineTo(at(X),at(Y));c.stroke()}}
 });
}
function sign(text,ground,ink,border){return draw(2048,480,(c,w,h)=>{c.fillStyle=border||ground;c.fillRect(0,0,w,h);if(border&&border!==ground){c.fillStyle=ground;c.fillRect(8,8,w-16,h-16)}c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';let s=330;do c.font=`${s}px ${DISPLAY}`;while(c.measureText(text).width>w-190&&(s-=8));c.fillText(text,w/2,h/2+8)})}
export function hallsOf(scene){
 const faces=[],floors=[],slender=[],group=new T.Group();scene.add(group);
 const wood=matte('#fff');
 halls.forEach((h,n)=>{
  const g=new T.Group();g.position.set(h.x,h.h,h.z);group.add(g);
  const giant=weave({W:20,D:20,L:h.h-SEA,B:17,t:1.05,colors:h.colors,spark:h.spark,seed:31+n*7,dense:1.25,lines:18,seat:false}).mesh(wood);
  giant.position.y=-.5;giant.rotation.y=h.back==='w'?Math.PI/2:0;g.add(giant);
  // 좌판. 1관은 승강로 자리를 비운다. 바닥 그림과 겹치지 않게 상자 윗면은 덜어 낸다
  const hole=n===0?1.32:0,sh=new T.Shape([[-S,-S],[S,-S],[S,S],[-S,S]].map(v=>new T.Vector2(...v)));if(hole)sh.holes.push(square(hole));
  const sg=new T.ExtrudeGeometry(sh,{depth:.7,bevelEnabled:false}),cut=sg.groups[0].count/2;
  for(const a of ['position','normal','uv'])sg.setAttribute(a,new T.BufferAttribute(sg.attributes[a].array.slice(cut*sg.attributes[a].itemSize),sg.attributes[a].itemSize));
  sg.clearGroups();
  const slab=mesh(g,sg,matte(h.colors[0]),0,0,0);slab.rotation.x=Math.PI/2;slab.castShadow=slab.receiveShadow=true;
  const top=new T.ShapeGeometry(sh),p=top.attributes.position,uv=top.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+S)/20,(p.getY(i)+S)/20);
  const floor=mesh(g,top,matte('#fff',{map:floorArt(h,n),roughness:.7}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floors.push(floor);
  // 등받이의 이름판: 앞면 재질로 직접 입혀 판과 겹쳐 깜빡이지 않게 한다
  const board=new T.Group();g.add(board);board.rotation.y=h.back==='w'?Math.PI/2:0;
  const frameMat=matte(h.i),signMat=flat('#fff',{map:sign(h.sign,n===2?'#4F0B39':h.i,n===2?'#E8DA45':n?'#EAE02A':'#F0EEF0',h.i)});
  mesh(board,new T.BoxGeometry(12.7,3.05,.3),[frameMat,frameMat,frameMat,frameMat,signMat,frameMat],0,8.1,-S+1.38).castShadow=true;
  // 가장자리 난간: 세로는 가늘게, 가로는 두 줄. 층계 자리는 연다
  const rail=new Bars(),thin=new Bars(),c=n===2?'#E8DA45':h.i,gap={n:n===0,s:n===1,e:n===1,w:n===2};
  for(const [k,f] of [['n',(a,y)=>vec(a,y,-S+.28)],['s',(a,y)=>vec(a,y,S-.28)],['e',(a,y)=>vec(S-.28,y,a)],['w',(a,y)=>vec(-S+.28,y,a)]]){
   const spans=gap[k]?[[-9.72,-1.6],[1.6,9.72]]:[[-9.72,9.72]];
   for(const [a,b] of spans){for(const y of [1.02,.55])rail.bar(f(a,y),f(b,y),y>1?.07:.03,y>1?.07:.03,c);const m=Math.ceil((b-a)/.62);for(let i=0;i<=m;i++)(i%4?thin:rail).bar(f(lerp(a,b,i/m),0),f(lerp(a,b,i/m),1.02),i%4?.022:.06,i%4?.022:.06,c)}
  }
  // 가는 살은 멀리서 한 픽셀보다 가늘어 반짝거리므로 가까이에서만 그린다
  const slats=thin.mesh(wood);slats.userData.at=vec(h.x,h.h,h.z);slender.push(slats);g.add(rail.mesh(wood),slats);
 });
 // 층계 두 곳
 const steps=new Bars(),rails=new Bars();
 for(const [a,b,c,ink,A] of [[vec(0,0,-S),vec(0,4,-24),'#F0EEF0','#17161A','x'],[vec(S,4,-34),vec(24,8,-34),'#FBF7D6','#25246B','z']]){
  const at=(t,s,y=0)=>{const v=a.clone().lerp(b,t);v[A]+=s;v.y+=y;return v};
  for(let i=0;i<28;i++){const p=at((i+.5)/28,0);p.y=a.y+4*(i+1)/28-.07;const l=p.clone(),r=p.clone();l[A]-=1.45;r[A]+=1.45;A==='x'?steps.bar(l,r,.14,.52,c):steps.bar(l,r,.52,.14,c)}
  for(const s of [-1.5,1.5]){
   rails.bar(at(-.02,s,-.28),at(1.02,s,-.28),.12,.5,ink);rails.bar(at(-.02,s,1.05),at(1.02,s,1.05),.075,.075,ink);rails.bar(at(-.02,s,.58),at(1.02,s,.58),.03,.03,ink);
   for(let i=0;i<=22;i++)rails.bar(at(i/22,s,-.2),at(i/22,s,1.05),i%4?.024:.065,i%4?.024:.065,ink);
  }
  const r=random(a.x+5);for(let i=0;i<9;i++){const t=.08+.84*i/8;rails.bar(at(t,-1.5,-.4),at(t+(r()-.5)*.1,1.5,-.5),.22*r()+.08,.2,ink)}
 }
 group.add(steps.mesh(matte('#fff')),rails.mesh(matte('#fff')));
 // 전시벽 15개: 앞에는 작품, 뒤에는 그 그림의 바탕색과 해설 제목
 stands.forEach(s=>{
  const g=new T.Group(),k=works[s.id],h=halls[s.hall];g.position.set(s.x,s.h,s.z);g.rotation.y=s.face;group.add(g);
  const wallMat=matte('#faf9fa',{emissive:'#fff',emissiveIntensity:.16});
  const backMat=flat('#fff',{map:draw(900,912,(c,w,H)=>{c.fillStyle=k.g;c.fillRect(0,0,w,H);c.fillStyle=k.i;c.font=`112px ${DISPLAY}`;write(c,k.name,66,170,w-120,138)})});
  const wall=mesh(g,new T.BoxGeometry(3.5,3.51,.24),[wallMat,wallMat,wallMat,wallMat,wallMat,backMat],0,1.895,0);wall.castShadow=wall.receiveShadow=true;
  const foot=mesh(g,new T.BoxGeometry(3.62,.14,.5),matte(h.i==='#E8DA45'?'#C2247E':h.i),0,.07,0);foot.castShadow=true;
  const pic=painting(g,s.id,2.75,2.55,0,2.15,.12,.09);s.pic=pic;pic.userData.face.userData.stand=s;faces.push(pic.userData.face);
  const cap=new T.Group();cap.position.set(0,.47,.12);g.add(cap);
  mesh(cap,rim(1.9,.4,.025),matte('#eceaec'),0,0,.0125);
  plane(cap,1.9,.4,flat('#fff',{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,map:draw(1140,240,(c,w,H)=>{
   c.fillStyle='#faf9fa';c.fillRect(0,0,w,H);c.textAlign='center';c.fillStyle='#17161A';c.font=`700 88px ${SANS}`;c.fillText(k.t,w/2,96);c.font=`400 62px ${SANS}`;c.fillStyle='#55525a';c.fillText(`${k.y}, ${k.size}, 캔버스에 아크릴`,w/2,190)})}),0,0,.025);
 });
 return {group,faces,floors,slender};
}
// 1관 아래로 뻗은 네모난 승강로와 다섯 벽, 세 층의 지하 전시실
export function basement(scene){
 const shaft=new T.Group(),room=new T.Group();scene.add(shaft,room);room.visible=false;
 const top=-.72,end=ROOM.y+ROOM.step*1.5,H=top-end,dark=flat('#1b0916',{side:T.DoubleSide,fog:false});
 for(let k=0;k<4;k++){const w=plane(shaft,3.7,H,dark);w.position.set(Math.sin(k*Math.PI/2)*1.85,(top+end)/2,Math.cos(k*Math.PI/2)*1.85);w.rotation.y=k*Math.PI/2}
 const rib=new Bars(),lamp=new Bars(),hue=['#E9E733','#D4246F','#4FC9CF','#F0EEF0'];
 for(const x of [-1.9,1.9])for(const z of [-1.9,1.9])rib.bar(vec(x,top,z),vec(x,end,z),.3,.3,'#17161A');
 for(let k=0;k<21;k++){
  const y=top-1-k*(H-1.4)/20,c=hue[k%4];
  for(const [a,b] of [[[-1.76,-1.76],[1.76,-1.76]],[[1.76,-1.76],[1.76,1.76]],[[1.76,1.76],[-1.76,1.76]],[[-1.76,1.76],[-1.76,-1.76]]])lamp.bar(vec(a[0],y,a[1]),vec(b[0],y,b[1]),.075,.075,c);
  if(k%2)for(const s of [-1,1]){rib.bar(vec(-2.1,y,s*1.95),vec(2.1,y+.3,s*1.95),.2,.12,'#17161A');rib.bar(vec(s*1.95,y,-2.1),vec(s*1.95,y+.3,2.1),.12,.2,'#17161A')}
 }
 shaft.add(rib.mesh(matte('#fff')));const lamps=lamp.mesh(flat('#fff',{fog:false}));lamps.castShadow=false;shaft.add(lamps);
 // 방
 room.position.y=ROOM.y;const R=ROOM.r,wide=2*R*Math.tan(Math.PI/5),faces=[],labels=[],ink=new Bars(),line=new Bars(),r=random(5);
 const glow=(g)=>draw(256,128,(c,w,h)=>{const a=new T.Color(g).lerp(new T.Color('#0a0610'),.62),b=new T.Color(g).lerp(new T.Color('#0a0610'),.9);
  c.fillStyle='#'+b.getHexString();c.fillRect(0,0,w,h);c.save();c.translate(w/2,h*.44);c.scale(1.55,1);const d=c.createRadialGradient(0,0,4,0,0,h*.62);d.addColorStop(0,'#'+a.getHexString());d.addColorStop(1,'#'+b.getHexString()+'00');c.fillStyle=d;c.fillRect(-w,-h,w*2,h*2);c.restore()});
 for(let k=0;k<5;k++){
  const bay=new T.Group(),a=-k*Math.PI*2/5;bay.rotation.y=a+Math.PI;room.add(bay);   // 벽의 안쪽이 -z 에서 가운데를 본다
  for(let l=0;l<3;l++){
   const n=under[l][k],w=works[n],y=(1-l)*ROOM.step;
   plane(bay,wide,ROOM.step,flat('#fff',{map:glow(w.g),fog:false}),0,y,-R);
   const pic=painting(bay,n,9.4,5.1,0,y+.42,-R,.22);pic.userData.face.userData.slot=[k,l];faces.push(pic.userData.face);
   labels.push(plane(bay,6.4,.62,flat('#fff',{fog:false,transparent:true,map:draw(1536,148,(c,W,H)=>{c.textAlign='center';c.fillStyle='#fff';c.font=`700 62px ${SANS}`;c.fillText(`${w.t}   ${w.y}   ${w.size}`,W/2,92)})}),0,y-2.62,-R+.14).material);
  }
  // 벽이 만나는 모서리: 세로 막대 묶음. 층 사이: 가로 막대
  const e=a+Math.PI/5,cr=R/Math.cos(Math.PI/5)-.34,at=(o,y)=>vec(Math.sin(e)*cr+Math.cos(e)*o,y,Math.cos(e)*cr-Math.sin(e)*o);
  for(let q=0;q<7;q++){const o=(q-3)*.2+(r()-.5)*.1,y0=-11.1+r()*2.2,y1=11.1-r()*2.2;(q%3===1?line:ink).bar(at(o,y0),at(o+(r()-.5)*.2,y1),.05+.13*r(),.06,q%3===1?hue[(k+q)%3]:'#0b0810')}
  const f=a+Math.PI*2/5+Math.PI/5,at2=y=>vec(Math.sin(f)*cr,y,Math.cos(f)*cr);
  for(const y of [-1.5,-.5,.5,1.5].map(v=>v*ROOM.step))for(let q=0;q<4;q++){const s=(q-1.5)*.13;(q===1?line:ink).bar(at(0,y+s).multiply(vec(.985,1,.985)),at2(y+s+(r()-.5)*.12).multiply(vec(.985,1,.985)),.035+.07*r(),.08,q===1?hue[(k+(y>0?1:2))%4]:'#0b0810')}
 }
 for(const m of [ink.mesh(flat('#fff',{fog:false})),line.mesh(flat('#fff',{fog:false}))]){m.castShadow=false;room.add(m)}
 const deck=draw(1024,1024,(c,w)=>{c.fillStyle='#120912';c.fillRect(0,0,w,w);const q=random(3);for(let i=0;i<150;i++){c.strokeStyle=['#E9E733','#D4246F','#4FC9CF','#f0eef0'][i%4]+(q()<.2?'bb':'30');c.lineWidth=1+q()*3;const a=q()*w,b=q()*w,L=60+q()*380,v=q()<.5;c.beginPath();c.moveTo(a,b);c.lineTo(a+(v?0:L),b+(v?L:0));c.stroke()}});
 const base=mesh(room,new T.CircleGeometry(R*1.25,48),flat('#fff',{map:deck,fog:false}),0,-ROOM.step*1.5,0);base.rotation.x=-Math.PI/2;
 const cs=new T.Shape();cs.absarc(0,0,R*1.25,0,Math.PI*2);cs.holes.push(square(1.86));
 const ceil=mesh(room,new T.ShapeGeometry(cs),flat('#160a15',{fog:false,side:T.DoubleSide}),0,ROOM.step*1.5,0);ceil.rotation.x=Math.PI/2;
 const dust=[];for(let k=0;k<420;k++)dust.push((r()-.5)*18,(r()-.5)*19,(r()-.5)*18);
 const dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 const motes=new T.Points(dg,new T.PointsMaterial({color:'#fff3c4',size:.035,transparent:true,opacity:.6,depthWrite:false,fog:false}));room.add(motes);
 return {shaft,room,faces,motes,labels};
}
