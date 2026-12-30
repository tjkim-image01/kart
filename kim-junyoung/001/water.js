// Cache the part of each hanging canvas visible below the water line.
// Displace horizontal bands using travelling waves, with more drift nearer the eye.
const lake=$('#home video'), canvas=$('#reflection'), reflection=canvas.getContext('2d')
const panels=all('.screens button')
const print=document.createElement('canvas'), sheet=print.getContext('2d')
let visible=false, motion=!reduced.matches, frame=0, last=0
function capture(){
  const bounds=canvas.getBoundingClientRect()
  print.width=canvas.width=Math.round(bounds.width)
  print.height=canvas.height=Math.round(bounds.height)
  for(const panel of panels){
    const img=panel.querySelector('img')
    if(!img.naturalWidth)continue
    const box=img.getBoundingClientRect()
    const ratio=Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight)
    const position=getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100)
    const w=ratio*img.naturalWidth, h=ratio*img.naturalHeight
    const x=box.x-bounds.x,y=box.bottom-bounds.top
    sheet.save()
    sheet.translate(x,y+box.height*.78)
    sheet.scale(1,-.78)
    sheet.beginPath()
    sheet.rect(0,0,box.width,box.height)
    sheet.clip()
    sheet.drawImage(img,(box.width-w)*position[0],(box.height-h)*position[1],w,h)
    sheet.restore()
  }
  water(0)
}
function water(time){
  const {width,height}=print
  if(!width||!height)return
  reflection.clearRect(0,0,width,height)
  for(let y=0;y<height;y+=2){
    const d=y/height
    const wave=Math.sin(y*.19+time*1.54)+.64*Math.sin(y*.53-time*1.8)+.8*Math.sin(y*1.91+time*2)
    const noise=Math.sin(25*y+time*2.5)
    const x=wave*(1+12*d)+noise*(1+8*d)
    const offset=Math.min(height-2,Math.max(0,y+(wave+noise)*d*9))
    reflection.globalAlpha=.54*Math.pow(1-d,1.65)*(.81+.17*noise)
    reflection.drawImage(print,0,offset,width,2,x,y,width,2)
  }
}
function animate(t){
  if(t-last>42){ water(t/1000);last=t }
  frame=requestAnimationFrame(animate)
}
function playback(){
  cancelAnimationFrame(frame)
  if(visible && motion && !document.hidden && !viewer.open && !document.querySelector("#exhibition").classList.contains("ready")){
    lake.play().catch(()=>{})
    frame=requestAnimationFrame(animate)
  }else lake.pause()
  $('#movie i').className=motion?'pause':'play'
  $('#movie').setAttribute('aria-label',motion?'영상 일시정지':'영상 재생')
}
$('#movie').onclick=()=>{motion=!motion;playback()}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;playback()}).observe(lake)
new MutationObserver(playback).observe(viewer,{attributes:true,attributeFilter:['open']})
document.addEventListener('visibilitychange',playback)
new ResizeObserver(capture).observe($('.screens'))
for(const panel of panels){
  const img=panel.querySelector('img')
  img.addEventListener('load',capture)
  panel.onpointerenter=panel.onfocus=()=>$('.floatingTitle').textContent=img.alt
  panel.onpointerleave=panel.onblur=()=>$('.floatingTitle').textContent=''
}
window.addEventListener('load',capture)
capture()
