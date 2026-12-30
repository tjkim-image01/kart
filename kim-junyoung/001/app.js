const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const work = id => works.find(w => w.id === id)
const original = 'https://kimjunyoung.kro.kr/'
const large = id => 'img/'+id+(work(id).large ? '-large':'')+'.webp'
const title = w => w.title || '작품 번호 '+pad(w.id)
const identifiers = works.map(w=>w.id)
const highlights = all('.screens button').map(b=>Number(b.dataset.work))
const pad = n => String(n).padStart(2,'0')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const viewer = $('#viewer')
let current, collection

function menu(open) {
  $('header').classList.toggle('open',open)
  $('#menu').setAttribute('aria-expanded',open)
  $('#menu').setAttribute('aria-label',open ? '메뉴 닫기' : '메뉴 열기')
  $('#menu i').className = open ? 'x' : 'list'
}
$('#menu').onclick = () => menu(!$('header').classList.contains('open'))
document.addEventListener('click',e => { if (!e.target.closest('#menu')) menu(false) })
new IntersectionObserver(entries => $('header').classList.toggle('fixed',!entries[entries.length-1].isIntersecting),
  {rootMargin:'-100px 0px 0px'}).observe($('#home'))

const audio = $('audio')
let narrator
function labelGuide() {
  for (const button of all('.listen')) {
    const active = narrator===button
    const playing = active && !audio.paused
    button.querySelector('i').className = playing ? 'pause' : 'play'
    button.lastElementChild.textContent = playing ? '낭독 일시정지' : active ? '낭독 이어 듣기' : '작품 설명 듣기'
  }
}
function stopGuide() {
  audio.pause()
  audio.currentTime=0
  narrator=null
  labelGuide()
}
audio.onended=stopGuide
for(const button of all('.listen')) button.onclick=async()=>{
  if(narrator!==button){
    stopGuide()
    narrator=button
    const id=viewer.open ? current : button.closest('#plant') ? Number(button.dataset.work || $('#plantZoom')?.dataset.work || 0) : 0
    audio.src='narration/'+id+'.mp3'
  }
  try {
    if(audio.paused) await audio.play()
    else audio.pause()
    labelGuide()
  } catch(e) {
    if(e.name!=='AbortError') button.lastElementChild.textContent='낭독 다시 시도'
  }
}

function select(container,index) {
  all(container+' button').forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
}
function choices(container, labels, action, initial=0) {
  labels.forEach((name,i) => {
    const button=document.createElement('button')
    button.textContent=name
    button.onclick=()=>{ select(container,i); action(i) }
    $(container).append(button)
  })
  all(container+' button')[initial].click()
}

const ext = (href, text) => {
  const a = document.createElement('a')
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener'
  a.textContent = text
  a.insertAdjacentHTML('beforeend','<i class="arrow-up-right"></i>')
  return a
}
function metadata(w) {
  return [w.year,w.material].filter(Boolean).join(' · ')
}
function explain(root,w) {
  const el=$(root)
  el.querySelector('.artistNote').textContent=w.note
  el.querySelector('.source').href=original+'works/'+w.id+'/'
  el.querySelector('.noteTools').hidden=!w.note
  el.querySelector('.listen').hidden=!typecast.includes(w.id)
  const related=el.querySelector('.related')
  related.replaceChildren()
  if(w.id>=98) {
    const credit=document.createElement('small')
    credit.textContent='극동방송 「소망의 찬양」 수록본'
    related.append(credit)
  }
  if (typecast.includes(w.id)) {
    const credit=ext('https://typecast.ai/kr','타입캐스트 AI 성우 채아')
    credit.className='credit'
    credit.title='이 콘텐츠의 목소리는 "타입캐스트"로 만들었어요. 고품질의 더 다양한 목소리를 타입캐스트(https://typecast.ai/kr)에서 만나보세요.'
    related.append(credit)
  }
  for(const [kind,date,name,url,ids] of library){
    if(ids.includes(w.id))related.append(ext(url,(kind==='그림 묵상'?'극동방송':kind)+' · '+name))
  }
}

let focusPoint=[.51,.53], surfaceIndex=0
const inspect=$('#inspect'), glass=$('#inspect span')
function focusAt(x,y){
  x=Math.max(0,Math.min(1,x))
  y=Math.max(0,Math.min(1,y))
  focusPoint=[x,y]
  const r=glass.offsetWidth/2, w=inspect.clientWidth,h=inspect.clientHeight,z=+$('#power').value
  const left=Math.max(0,Math.min(w-2*r,x*w-r)), top=Math.max(0,Math.min(h-2*r,y*h-r))
  glass.style.transform='translate('+left+'px,'+top+'px)'
  glass.style.backgroundSize=w*z+'px '+h*z+'px'
  glass.style.backgroundPosition=(-(z-1)*x*w-left)+'px '+(-(z-1)*y*h-top)+'px'
  $('output').value=z+'×'
}
function pointerFocus(e){
  const rect=inspect.getBoundingClientRect()
  focusAt((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height)
}
inspect.onpointerdown=e=>{inspect.setPointerCapture(e.pointerId);pointerFocus(e)}
inspect.onpointermove=pointerFocus
inspect.onkeydown=e=>{
  const offset={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[e.key]
  if(offset){e.preventDefault();focusAt(focusPoint[0]+offset[0],focusPoint[1]+offset[1])}
}
$('#power').oninput=()=>focusAt(...focusPoint)
new ResizeObserver(()=>focusAt(...focusPoint)).observe(inspect)
choices('.lensTabs',surface.map((item,i)=>pad(i+1)+' '+item[1]),i=>{
  surfaceIndex=i
  const [id,,copy,c]=surface[i]
  const photo=$('#inspect img')
  photo.width=840
  photo.height=[704,500,604][i]
  photo.src='img/'+id+'.webp'
  photo.alt=work(id).title
  glass.style.backgroundImage='url('+large(id)+')'
  $('#surfaceWork').textContent=work(id).title+' ↗'
  $('#surfaceWork').dataset.work=id
  $('#process').textContent=copy
  $('#byline').textContent='김준영, 「'+library[c-1][2]+'」 중에서 ↗'
  $('#byline').href=library[c-1][3]
  focusAt(...[[.63,.62],[.52,.46],[.44,.54]][i])
})

const track=$('#timeline')
let yearIndex=0
journey.forEach(([year,heading,id,words,col],i)=>{
  const article=document.createElement('article')
  article.innerHTML=`<button data-work="${id}"><img loading="lazy" src="img/${id}.webp" alt="${title(work(id))}"></button>
    <div><em>${year}</em><h3>${heading}</h3><p></p><div class="by"></div></div>`
  article.querySelector('p').textContent=words
  const ref=col?library[col-1]:null
  article.querySelector('.by').append(ext(ref ? ref[3] : original+'works/99/',ref?'김준영, 「'+ref[2]+'」 중에서':'김준영, 작품 설명 중에서'))
  if(i===0)article.querySelector('.by').insertAdjacentHTML('beforeend','<small>참고 그림 · 작품 번호 54</small>')
  track.append(article)
  const button=document.createElement('button')
  button.textContent=year
  button.onclick=()=>goYear(i)
  $('#years').append(button)
})
// Show another first panel just beyond 2026 so the loop only moves one panel.
const lead=track.firstElementChild.cloneNode(true)
lead.setAttribute('aria-hidden','true')
lead.inert=true
lead.className='repeatYear'
track.append(lead)
function yearWidth(){return track.children[1].offsetLeft-track.children[0].offsetLeft}
function goYear(i){
  const n=i===journey.length ? i : (i+journey.length)%journey.length
  track.scrollTo({left:track.children[n].offsetLeft-track.children[0].offsetLeft,behavior:reduced.matches?'instant':'smooth'})
}
track.onscroll=()=>{
  const last=lead.offsetLeft-track.children[0].offsetLeft
  if(track.scrollLeft>=last-1){
    track.scrollTo({left:0,behavior:'instant'})
    yearIndex=0
  }else yearIndex=Math.max(0,Math.round(track.scrollLeft/yearWidth()))%journey.length
  select('#years',yearIndex)
}
select('#years',0)
$('#path .prev').onclick=()=>goYear(yearIndex-1)
$('#path .next').onclick=()=>goYear(yearIndex+1)

const plantIDs=plants.map(p=>p[0])

let filtered=[], count=0, group=0
const normalize=s=>s.toLowerCase().replace(/\s/g,'')
const categories=[
  ['전체 95',()=>true],
  ['작품 설명 37',w=>w.note],
  ['성경 속 식물',w=>plantIDs.includes(w.id)||[8,9,16,22,27,29,30,32,100].includes(w.id)],
  ['번호로 남은 그림',w=>!w.title]
]
function extend(){
  for(const id of filtered.slice(count,count+24)){
    const w=work(id)
    const button=document.createElement('button')
    button.dataset.work=id
    button.innerHTML=`<img alt="" loading="lazy" src="img/${id}.webp"><span></span>`
    button.querySelector('span').textContent=title(w)
    button.setAttribute('aria-label',title(w))
    $('#grid').append(button)
  }
  count=Math.min(filtered.length,count+24)
  $('#more').hidden=count>=filtered.length
  $('#more span').textContent=count+' / '+filtered.length
}
function wall(){
  const query=normalize($('#works input').value)
  filtered=works.filter(w=>categories[group][1](w) && (/^\d{1,3}$/.test(query) ? w.id===Number(query) :
    normalize([title(w),w.note,w.year].join(' ')).includes(query))).map(w=>w.id)
  count=0
  $('#grid').replaceChildren()
  if(!filtered.length)$('#grid').innerHTML='<p class="empty">해당하는 그림이 없습니다. 다른 분류나 검색어를 선택하세요.</p>'
  extend()
}
choices('#groups',categories.map(c=>c[0]),i=>{group=i;wall()})
$('#works input').oninput=wall
$('#more').onclick=extend
for(const n of [12,35,36,37]) $('#unpaired').append(ext(original+'works/'+n+'/',n+'번'))

const shelves=['칼럼','평론','그림 묵상','언론과 영상']
const records=library.concat(press.map(([date,publisher,name,url])=>[shelves[3],date+' · '+publisher,name,url,[]]),
 [[shelves[3],'2026.12.02 · 영상','김준영 초대전 〈아바드〉 · 황창배미술관','https://youtu.be/eUiinSzxwg4',[]],
 [shelves[3],'2026 · 영상','김준영 운영위원장과 둘러보기 · KCAF','https://tjkim-image01.github.io/kcaf/kcaf-2026.html',[]]])
let shelf=0
function papers(n=0){
  const key=normalize($('#writing input').value)
  const items=records.filter(row=>row[0]===shelves[shelf]&&normalize(row.slice(0,3).join(' ')).includes(key))
  $('#papers').replaceChildren()
  if(!items.length)$('#papers').innerHTML='<p class="empty">검색어에 맞는 글이 없습니다.</p>'
  for(const [,date,name,url,ids] of items.slice(6*n,6*n+6)){
    const row=document.createElement('div')
    row.innerHTML='<small></small><div></div><div class="paired"></div>'
    row.querySelector('small').textContent=date
    row.children[1].append(ext(url,name))
    for(const id of ids){
      const b=document.createElement('button')
      b.dataset.work=id
      b.title=title(work(id))
      b.innerHTML=`<img loading="lazy" src="img/${id}.webp" alt="${title(work(id))}">`
      row.lastChild.append(b)
    }
    $('#papers').append(row)
  }
  $('#pages').replaceChildren()
  if(items.length<=6)return
  for(let i=0;i<Math.ceil(items.length/6);i++){
    const b=document.createElement('button')
    b.textContent=i+1
    if(i===n)b.setAttribute('aria-current','page')
    b.onclick=()=>{papers(i);$('#writing').scrollIntoView()}
    $('#pages').append(b)
  }
}
choices('#shelves',shelves.map((s,i)=>(i===2?'극동방송 ':'')+s+' '+records.filter(r=>r[0]===s).length),i=>{
  shelf=i
  $('#writing input').value=''
  papers()
})
$('#writing input').oninput=()=>papers()
// Artwork viewer. Translation and zoom are measured around the stage center.
const stage=$('#stage')
const image=$('#stage img')
let scale=1, x=0, y=0
const pointers=new Map()
const clamp=(n,max)=>Math.min(Math.max(n,-max),max)
function paint() {
  x=clamp(x,Math.max(0,(image.clientWidth*scale-stage.clientWidth)/2))
  const margin = innerWidth<=760 ? 58 : 80
  y=clamp(y,Math.max(0,(image.clientHeight*scale-stage.clientHeight)/2+margin))
  image.style.transform=`translate(${x}px,${y}px) scale(${scale})`
  stage.classList.toggle('magnified',scale>1)
  $('#zoom button:nth-child(2)').textContent=Math.round(scale*100)+'%'
  $('#zoom button:first-child').disabled=scale<=1
  $('#zoom button:last-child').disabled=scale>=6
}
function zoom(value,cx=0,cy=0) {
  const next=Math.min(6,Math.max(1,value))
  x=cx-(cx-x)*next/scale
  y=cy-(cy-y)*next/scale
  scale=next
  paint()
}
function center(e) {
  const rect=stage.getBoundingClientRect()
  return [e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2]
}
$('#zoom button:first-child').onclick=()=>zoom(scale/1.5)
$('#zoom button:last-child').onclick=()=>zoom(scale*1.5)
$('#zoom button:nth-child(2)').onclick=()=>zoom(1)
stage.onwheel=e=>{e.preventDefault();zoom(scale*Math.exp(-e.deltaY*.002),...center(e))}
stage.ondblclick=e=>zoom(scale>1 ? 1 : 2.5,...center(e))
stage.onpointerdown=e=>{
  stage.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,center(e))
}
stage.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const [a,b]=pointers.get(e.pointerId)
  const [u,v]=center(e)
  pointers.set(e.pointerId,[u,v])
  if(pointers.size===2){
    const [p,q]=[...pointers.entries()].find(([key])=>key!==e.pointerId)[1]
    x+=(u-a)/2
    y+=(v-b)/2
    zoom(scale*Math.hypot(u-p,v-q)/Math.max(1,Math.hypot(a-p,b-q)),(p+u)/2,(q+v)/2)
  } else {
    x+=u-a
    y+=v-b
    paint()
  }
}
stage.onlostpointercapture=e=>pointers.delete(e.pointerId)
window.addEventListener('resize',()=>{ if(viewer.open) paint() })

function openWork(id,ids,initialScale=1) {
  stopGuide()
  viewer.classList.toggle('pictureOnly',ids===plantIDs||ids===bookWorkIDs)
  current=id
  collection=ids
  const item=work(id)
  $('#workTitle').textContent=title(item)
  $('.meta').textContent=metadata(item)
  explain('aside',item)
  $('#browse span').textContent=pad(ids.indexOf(id)+1)+' / '+pad(ids.length)
  if(!viewer.open) viewer.showModal()
  $('aside').scrollTop=0
  pointers.clear()
  x=y=0
  scale=initialScale
  image.alt=item.title
  image.onload=paint
  image.onerror=()=>{image.onerror=null;image.src='img/'+id+'.webp'}
  image.src=large(id)
  paint()
}
document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-work]')
  if(!trigger) return
  const ids=trigger.closest('#grid') ? filtered : trigger.closest('#plant') ? bookWorkIDs : trigger.closest('.screens') ? highlights : identifiers
  openWork(Number(trigger.dataset.work),ids)
}
)
function stepWork(step) {
  openWork(collection[(collection.indexOf(current)+step+collection.length)%collection.length],collection)
}
$('#viewer .prev').onclick=()=>stepWork(-1)
$('#viewer .next').onclick=()=>stepWork(1)
$('.close').onclick=()=>viewer.close()
viewer.onclose=stopGuide
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') menu(false)
  const step=e.key==='ArrowLeft' ? -1 : e.key==='ArrowRight' ? 1 : 0
  if(!step)return
  if(viewer.open&&!viewer.classList.contains('pictureOnly'))stepWork(step)
})

// Keep a two-second cadence only while the timeline is actually being viewed.
;(()=>{
  const play=$('#timelinePlay')
  let playing=!reduced.matches, inView=false, held=false, timer
  function schedule(){
    clearInterval(timer)
    const label=playing?'자동 넘김 멈추기':'2초마다 자동 넘기기'
    play.title=label
    play.setAttribute('aria-label',label)
    play.setAttribute('aria-pressed',playing)
    play.firstElementChild.className=playing?'pause':'play'
    if(playing&&inView&&!held&&!viewer.open&&!document.hidden)
      timer=setInterval(()=>goYear(yearIndex+1),2000)
  }
  play.onclick=()=>{playing=!playing;schedule()}
  new IntersectionObserver(entries=>{
    inView=entries[entries.length-1].intersectionRatio>=.24
    schedule()
  },{threshold:[0,.24]}).observe(track)
  document.addEventListener('visibilitychange',schedule)
  new MutationObserver(schedule).observe(viewer,{attributes:true,attributeFilter:['open']})
  $('#path').addEventListener('pointerdown',()=>{held=true;schedule()})
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,()=>{
    if(held){held=false;schedule()}
  })
  track.addEventListener('wheel',schedule,{passive:true})
  schedule()
})()
