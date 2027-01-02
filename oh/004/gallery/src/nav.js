// 걸을 수 있는 곳과 길 찾기. 좌판 한 변은 20m, 층계는 14m 에 4m 를 오른다.
import {halls} from './data.js';
export const S=10,rise=14,half=1.45;
const prog=(d,a)=>Math.min(1,Math.max(0,(d-a)/rise));
export const ground=(x,z)=>z>-24?4*prog(-z,S):4+4*prog(x,S);
export const onStairs=(x,z)=>(z<-S&&z>-24&&Math.abs(x)<=half+.3)||(x>S&&x<24&&Math.abs(z+34)<=half+.3);
export const hallAt=p=>halls.findIndex(h=>Math.abs(p.x-h.x)<=S&&Math.abs(p.z-h.z)<=S);
// 전시벽: 가운데를 바라보며 선다
export const stands=halls.flatMap((h,n)=>h.at.map((deg,k)=>{
 const a=deg*Math.PI/180,r=deg%90===45?9:7.9,x=h.x+Math.sin(a)*r,z=h.z-Math.cos(a)*r;
 return {x,z,h:h.h,hall:n,id:h.works[k],face:Math.atan2(h.x-x,h.z-z)};
}));
export const standOf=id=>stands.find(s=>s.id===id);
export const front=(s,d)=>({x:s.x+Math.sin(s.face)*d,z:s.z+Math.cos(s.face)*d});
export function blocked(x,z,pad=.4){
 return stands.some(s=>{const u=x-s.x,v=z-s.z,c=Math.cos(s.face),n=Math.sin(s.face);return Math.abs(u*c-v*n)<1.75+pad&&Math.abs(u*n+v*c)<.2+pad});
}
export function open(x,z){
 if(z<=-S+.9&&z>=-24.9&&Math.abs(x)<half-.2)return true;
 if(x>=S-.9&&x<=24.9&&Math.abs(z+34)<half-.2)return true;
 const n=halls.findIndex(h=>Math.abs(x-h.x)<S-.75&&Math.abs(z-h.z)<S-.75);if(n<0)return false;
 if(n!==1&&Math.max(Math.abs(x-halls[n].x),Math.abs(z-halls[n].z))<1.65)return false;
 return !blocked(x,z);
}
export function clear(a,b){
 const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.12);
 for(let i=1;i<n;i++)if(!open(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true;
}
const d=.4,N=138,ox=-10.4,oz=-44.4,cells=new Uint8Array(N*N);
for(let i=0;i<N*N;i++)cells[i]=open(ox+(i%N)*d,oz+Math.floor(i/N)*d)?1:0;
const at=i=>({x:ox+(i%N)*d,z:oz+Math.floor(i/N)*d});
function nearest(p){
 let best=1e9,n=-1;for(let i=0;i<N*N;i++)if(cells[i]){const c=at(i),q=(c.x-p.x)**2+(c.z-p.z)**2;if(q<best){best=q;n=i}}return n;
}
export function route(from,to){
 const goal=open(to.x,to.z)?{x:to.x,z:to.z}:at(nearest(to));
 if(clear(from,goal))return [goal];
 const s=nearest(from),e=nearest(goal),prev=new Int32Array(N*N).fill(-1),q=[s];prev[s]=s;
 for(let k=0;k<q.length&&prev[e]<0;k++){
  const i=q[k],x=i%N;
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const n=i+dx+dz*N;if(x+dx<0||x+dx>=N||n<0||n>=N*N||!cells[n]||prev[n]>=0)continue;
   if(dx&&dz&&(!cells[i+dx]||!cells[i+dz*N]))continue;prev[n]=i;q.push(n);
  }
 }
 if(prev[e]<0)return [];
 const path=[goal];for(let i=e;i!==s;i=prev[i])path.push(at(i));path.reverse();
 const out=[];let p=from;
 for(let i=0;i<path.length;){let k=path.length-1;while(k>i&&!clear(p,path[k]))k--;out.push(p=path[k]);i=k+1}
 return out;
}
