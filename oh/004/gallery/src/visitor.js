// 관람객. 곧게 걷다가 의자 앞에서 돌아서서 앉는다. 앞은 +z, 엉덩이와 무릎을 굽힌다.
import * as T from 'three';
import {damp,lerp} from './bars.js';
import {ground,onStairs} from './nav.js';
export const roster=[
 {name:'레몬',note:'노란 외투, 남색 바지',coat:'#E9DF2A',legs:'#25246B',hair:'#2b1d18',cut:'bob',skin:'#f0c4a2',scale:.97},
 {name:'남색',note:'남색 외투, 회색 바지',coat:'#2b2a86',legs:'#77747c',hair:'#17161A',cut:'short',skin:'#e8b48e',scale:1.05},
 {name:'자주',note:'분홍 외투, 자주 바지',coat:'#D4246F',legs:'#4F0B39',hair:'#4a2a1c',cut:'bun',skin:'#f3cdb0',scale:.95},
 {name:'초록',note:'초록 외투, 연두 목도리',coat:'#1c6a4f',legs:'#24302c',hair:'#8d8a8d',cut:'short',skin:'#edbd98',scale:1,scarf:'#D3D03A'},
];
export const SEAT=.42;
export function visitor(n,scene){
 const p=roster[n],body=new T.Group(),fig=new T.Group();body.add(fig);fig.scale.setScalar(p.scale);scene?.add(body);
 const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.82}),coat=mat(p.coat),legs=mat(p.legs),skin=mat(p.skin),hair=mat(p.hair),shoe=mat('#1b1a1f');
 const add=(to,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;to.add(o);return o};
 const hub=(to,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);to.add(g);return g};
 const limb=(to,r1,r2,len,m)=>{const o=add(to,new T.CylinderGeometry(r1,r2,len,14),m,0,-len/2);add(to,new T.SphereGeometry(r1,14,10),m);return o};
 const hips=hub(fig,0,.8,0),torso=hub(hips,0,0,0);
 add(torso,new T.LatheGeometry([[0,-.1],[.2,-.1],[.205,-.04],[.18,.14],[.185,.3],[.165,.42],[.09,.5],[0,.51]].map(v=>new T.Vector2(...v)),28),coat).scale.z=.78;
 add(torso,new T.CylinderGeometry(.05,.058,.1,14),skin,0,.53);
 if(p.scarf)add(torso,new T.TorusGeometry(.088,.042,10,24),mat(p.scarf),0,.5).rotation.x=Math.PI/2;
 const head=hub(torso,0,.72,0);
 const face=add(head,new T.SphereGeometry(.158,32,24),skin);face.scale.set(.94,1.04,.96);
 for(const s of [-1,1]){
  add(head,new T.SphereGeometry(.0165,12,10),shoe,s*.056,.005,.146).scale.z=.5;
  add(head,new T.SphereGeometry(.026,12,8),new T.MeshStandardMaterial({color:'#e58f7c',roughness:1,transparent:true,opacity:.42}),s*.086,-.044,.122).scale.z=.3;
  add(head,new T.SphereGeometry(.027,10,8),skin,s*.15,-.005,0);
 }
 add(head,new T.SphereGeometry(.015,10,8),skin,0,-.025,.156);
 const smile=add(head,new T.TorusGeometry(.028,.0045,6,14,Math.PI),mat('#8f3b34'),0,-.055,.143);smile.rotation.z=Math.PI;
 const cap=add(head,new T.SphereGeometry(.174,32,20,0,Math.PI*2,0,1.62),hair,0,.014,-.012);cap.rotation.x=-.42;
 if(p.cut==='bob'){const b=add(head,new T.SphereGeometry(.178,28,18,Math.PI,Math.PI,.5,1.75),hair,0,-.02,-.008);b.scale.set(1.04,1.12,1)}
 else add(head,new T.SphereGeometry(.171,28,16,Math.PI,Math.PI,.5,1.25),hair,0,.006,-.006);
 if(p.cut==='bun')add(head,new T.SphereGeometry(.072,18,14),hair,0,.155,-.1);
 const L=[-1,1].map(s=>{
  const hip=hub(hips,s*.088,0,0);limb(hip,.078,.064,.38,legs);
  const knee=hub(hip,0,-.38,0);limb(knee,.063,.048,.36,legs);
  const f=add(knee,new T.SphereGeometry(.066,16,12),shoe,0,-.375,.035);f.scale.set(.82,.68,1.55);return {hip,knee};
 });
 const A=[-1,1].map(s=>{
  const arm=hub(torso,s*.178,.4,0);limb(arm,.056,.047,.235,coat);arm.rotation.z=s*.13;
  const elbow=hub(arm,0,-.235,0);limb(elbow,.047,.04,.2,coat);add(elbow,new T.SphereGeometry(.043,14,10),skin,0,-.235);return {arm,elbow};
 });
 let phase=n*2,walk=0,time=n*3;
 const me={body,fig,hips,head,p:body.position,route:[],wait:1+n*2,sit:0,eye:1.52*p.scale,...{name:p.name},
  pose(dt,speed,sit=0){
   time+=dt;walk=damp(walk,speed>.05?1:0,10,dt);phase+=dt*(4.2+speed*1.9)*(speed>.05?1:.0);me.sit=sit;
   const run=T.MathUtils.clamp((speed-2.6)/2,0,1),st=Math.sin(phase),w=walk*(1-sit);
   const low=SEAT/p.scale+.072;
   hips.position.y=lerp(.8+Math.abs(Math.cos(phase))*.024*w-.012*w,low,sit);hips.position.z=lerp(0,-.07,sit);
   torso.rotation.x=lerp(.05*w+.13*run*w,-.04,sit)+Math.sin(sit*Math.PI)*.42;
   torso.rotation.y=st*.09*w;head.rotation.x=lerp(-.03,.02,sit)+Math.sin(time*.9)*.018;head.rotation.y=Math.sin(time*.37+n)*.1*(1-w);
   L.forEach(({hip,knee},k)=>{
    const s=k?1:-1,q=Math.sin(phase+(k?0:Math.PI));
    hip.rotation.x=lerp(-q*(.5+.25*run)*w,-Math.PI/2+.02,sit);hip.rotation.y=sit*s*-.05;
    knee.rotation.x=lerp(Math.max(0,Math.cos(phase+(k?0:Math.PI)))*(.85+.4*run)*w+.03,Math.PI/2-.06,sit);
    const a=A[k];a.arm.rotation.x=lerp(q*(.42+.3*run)*w,-.42,sit);a.elbow.rotation.x=lerp(-.16-.75*run*w,-.92,sit);a.arm.rotation.z=s*lerp(.13,.07,sit);
   });
  },
  floor(){
   const {x,z}=body.position;let y=ground(x,z);if(onStairs(x,z))y=Math.ceil(y*7-.02)/7;
   body.position.y=Math.abs(body.position.y-y)>1?y:damp(body.position.y,y,18,.016);
  }};
 me.pose(0,0);return me;
}
