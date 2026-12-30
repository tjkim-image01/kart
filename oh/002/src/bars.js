// 작가의 그림처럼 곧은 막대만으로 의자를 짠다. 막대 하나가 InstancedMesh 의 상자 하나다.
import * as T from 'three';
export const vec=(...p)=>new T.Vector3(...p);
export const {clamp,damp,lerp}=T.MathUtils;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function random(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const box=new T.BoxGeometry(1,1,1),up=vec(0,1,0);
export class Bars{
 constructor(){this.list=[]}
 // w 는 가로로 누운 막대의 세로 두께, d 는 앞뒤 두께
 bar(a,b,w,d,color){
  const dir=vec().subVectors(b,a),len=dir.length();if(len<1e-4)return this;
  const q=new T.Quaternion().setFromUnitVectors(up,dir.divideScalar(len));
  this.list.push([new T.Matrix4().compose(vec().addVectors(a,b).multiplyScalar(.5),q,vec(w,len,d)),color]);return this;
 }
 mesh(material){
  const m=new T.InstancedMesh(box,material,this.list.length),c=new T.Color();
  this.list.forEach(([mat,color],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c.set(color))});
  m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();return m;
 }
}
// 원점은 좌판 윗면의 가운데, 앞은 +z. W D 좌판, L 다리 길이, B 등받이 높이, t 막대 두께
export function weave(o){
 const {W,D,L,B,t,colors,spark=[],seed=1,dense=1,lines=10,seat=true}=o,b=new Bars(),r=random(seed);
 const j=s=>(r()-.5)*2*s,pick=()=>r()<.07&&spark.length?spark[Math.floor(r()*spark.length)]:colors[Math.floor(r()*r()*colors.length)];
 const X=W/2-t*.7,Z=D/2-t*.7;
 // 네 모서리의 다리와 등받이 기둥: 길이가 저마다 다른 막대의 묶음
 for(const sx of [-1,1])for(const sz of [-1,1])for(let k=0;k<5;k++){
  const x=sx*X+j(t*.75),z=sz*Z+j(t*.75),w=t*(.42+.62*r());
  const top=sz<0?B*(k<2?1:.62+.38*r()):-t*.2,low=-L*(k<2?1:.72+.27*r());
  b.bar(vec(x+j(t*.12),low,z),vec(x+j(t*.12),top,z),w,t*(.42+.62*r()),k===4&&spark.length?spark[0]:pick());
 }
 const side=(n,fn)=>{for(let k=0;k<n;k++)for(const [ax,s] of [['x',1],['x',-1],['z',1],['z',-1]])fn(ax,s,k)};
 // 좌판 아래 앞면: 가로줄과 세로줄이 겹쳐 격자가 된다
 const skirt=L*.27;
 side(6,(ax,s,k)=>{
  const y=-t*.5-skirt*(k+.4*r())/5.4,e=t*(1+1.6*r()),w=t*(.16+.34*r()),off=t*.3*r();
  if(ax==='x')b.bar(vec(-X-e,y,s*(Z+off)),vec(X+e*r(),y+j(t*.25),s*(Z+off)),w,t*.34,pick());
  else b.bar(vec(s*(X+off),y,-Z-e*r()),vec(s*(X+off),y+j(t*.25),Z+e),t*.34,w,pick());
 });
 side(Math.round(17*dense),(ax,s)=>{
  const p=j(1),y=-t*.3-skirt*.25*r(),len=skirt*(.35+.85*r()),w=t*(.12+.34*r()),off=t*(.1+.4*r());
  if(ax==='x')b.bar(vec(p*X,y,s*(Z+off)),vec(p*X+j(t*.2),y-len,s*(Z+off)),w,t*.2,pick());
  else b.bar(vec(s*(X+off),y,p*Z),vec(s*(X+off),y-len,p*Z+j(t*.2)),t*.2,w,pick());
 });
 for(const f of [.5,.68,.83])side(2,(ax,s,k)=>{
  const y=-L*f+j(L*.05),w=t*(.25+.4*r()),off=(k-.5)*t*.12;   // 두 줄이 겹쳐도 앞면이 같은 깊이에 놓이지 않는다
  if(ax==='x')b.bar(vec(-X-t*r()*2,y,s*(Z+off)),vec(X+t*r()*2,y+j(t*.8),s*(Z+off)),w,t*.36,pick());
  else b.bar(vec(s*(X+off),y,-Z-t*r()*2),vec(s*(X+off),y+j(t*.8),Z+t*r()*2),t*.36,w,pick());
 });
 // 등받이: 가로 살, 아래쪽 절반의 촘촘한 세로 살
 for(let k=0;k<13;k++){
  const y=B*(.2+.78*k/12)+j(B*.02),e=t*2*r();
  b.bar(vec(-X-e,y,-Z+j(t*.4)),vec(X+t*2*r(),y+j(t*.5),-Z+j(t*.4)),t*(k%3?.2+.35*r():.8+.35*r()),t*.36,pick());
 }
 for(let k=0;k<24*dense;k++){
  const x=j(X),y=B*(.16+.34*r());b.bar(vec(x,y,-Z+j(t*.55)),vec(x+j(t*.25),y+B*(.12+.3*r()),-Z+j(t*.55)),t*(.13+.4*r()),t*.2,pick());
 }
 if(seat){
  b.bar(vec(-W/2,-t*.32,0),vec(W/2,-t*.32,0),t*.6,D,colors[0]);
  for(let k=0;k<9;k++){const z=-D*.46+D*.92*k/8;b.bar(vec(-W/2-t*r(),t*.02,z),vec(W/2+t*r(),t*.02,z),t*.12,D*.05*(1+r()),colors[(k*2+1)%colors.length])}
 }
 // 화면을 가로지르는 가는 선
 for(let k=0;k<lines;k++){
  const s=r()<.5?-1:1,a=vec(s*(X+j(W*.1)),lerp(-L*.8,B*.8,r()),j(Z));
  const e=a.clone().add(vec(s*W*(.12+.45*r()),j((L+B)*.32),j(D*.2)));
  b.bar(a.clone().lerp(e,-.4),e,t*.075,t*.075,colors[0]);
 }
 return b;
}
