// 오디오 해설. 한 번 켜면 다음 작품으로 옮길 때마다 이어서 들려주고, 끄면 멈춘다.
import {works} from './data.js';
const au=new Audio();au.preload='none';
let on=false,id=-1,failed=false;const subs=new Set(),tell=()=>subs.forEach(f=>f());
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function load(n){
 if(id===n)return;au.pause();id=n;failed=false;
 if(works[n]?.audio)au.src=works[n].audio;else{au.removeAttribute('src')}
}
const go=()=>au.play().catch(e=>{if(e.name!=='AbortError'){failed=true;on=false;tell()}});
for(const e of ['timeupdate','play','pause','ended'])au.addEventListener(e,tell);
au.addEventListener('error',()=>{if(au.getAttribute('src')){failed=true;on=false;tell()}});
export const guide={
 watch:f=>subs.add(f),
 look(n){if(n===id)return;if(on&&n>=0){load(n);if(works[n].audio)go()}else{load(-1)}tell()},
 toggle(n){if(on&&id===n&&!au.paused){on=false;au.pause()}else{on=true;load(n);if(au.ended)au.currentTime=0;go()}tell()},
 stop(){on=false;au.pause();load(-1);tell()},
 get speaking(){return on&&!au.paused&&!au.ended},
 label(n){if(!works[n]?.audio)return'';if(failed)return'해설 다시 시도';return id===n&&!au.paused?`멈춤 ${mmss(au.currentTime)} / ${mmss(works[n].seconds)}`:'해설 듣기'},
};
