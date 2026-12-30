const $=s=>document.querySelector(s)
export function setupPanel({rooms,locations,art,title,visit,stop,room,inspect}){
  const panel=$('#panel'),content=$('#content')
  const root='https://kimjunyoung.kro.kr/works/'
  const items=rooms.flat()
  function open(mode,label){
    stop()
    panel.className=mode
    panel.setAttribute('aria-label',label)
    content.querySelector('.picture')?.cleanup?.()
    content.replaceChildren()
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  function el(tag,text,cls=''){
    const e=document.createElement(tag)
    e.textContent=text;e.className=cls
    return e
  }
  function link(text,url){
    const a=el('a',text+' ↗')
    a.href=url;a.target='_blank';a.rel='noopener'
    return a
  }
  function button(text,fn,cls=''){
    const b=el('button',text,cls)
    b.onclick=fn
    return b
  }
  function shelf(){
    open('index','작품 목록')
    content.append(el('h2','작품 목록'))
    rooms.forEach((ids,i)=>{
      const heading=button(locations[i]+'  ↗',()=>{panel.close();visit(i)},'shelfTitle')
      const row=el('div','','shelf')
      for(const id of ids){
        const b=button('',()=>{if(inspect){panel.close();inspect(id)}else showArt(id)})
        const image=new Image()
        image.alt=b.title=title(id)
        image.src='../001/img/'+id+'.webp'
        b.append(image)
        row.append(b)
      }
      content.append(heading,row)
    })
    content.append(el('small','졸업작품전의 그림은 1985년 회고와 함께 보는 참고 작품입니다.'))
  }
  function story(){
    const i=room(),[year,heading,id,words,col]=journey[i],reference=library[col-1]
    open('writing',heading)
    content.append(el('small','작가의 길  ·  '+year),el('h2',heading),el('p',words),
      link('김준영, 「'+reference[2]+'」 중에서',reference[3]))
    if(i===0)content.append(el('p','이 공간에는 졸업작품전 당시를 회고하며 함께 볼 참고 그림을 모았습니다.'))
    const row=el('div','','artTools')
    row.append(button(title(id)+'  ↗',()=>{if(inspect){panel.close();inspect(id)}else showArt(id)}))
    content.append(row)
  }
  function showArt(id,study=false){
    const w=art(id)
    open('art',title(id))
    const picture=el('div','','picture'),text=el('section','','description')
    const img=new Image()
    img.alt=title(id)
    img.onerror=()=>{img.onerror=null;img.src='../001/img/'+id+'.webp'}
    img.src='../001/img/'+id+(w.large?'-large':'')+'.webp'
    picture.append(img)
    let zoom=1,x=0,y=0,drag
    function magnify(level){
      zoom=Math.max(1,Math.min(level,5))
      const a=Math.max(0,(img.clientWidth*zoom-picture.clientWidth)/2)
      const b=Math.max(0,(img.clientHeight*zoom-picture.clientHeight)/2)
      x=Math.max(-a,Math.min(x,a));y=Math.max(-b,Math.min(y,b))
      img.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'
      picture.classList.toggle('zoomed',zoom>1)
      larger.textContent=zoom===1?'확대':'원래 크기'
    }
    picture.onpointerdown=e=>{
      picture.setPointerCapture(e.pointerId)
      drag={x,y,a:e.clientX,b:e.clientY}
    }
    picture.onpointermove=e=>{
      if(!drag)return
      x=drag.x+e.clientX-drag.a
      y=drag.y+e.clientY-drag.b
      magnify(zoom)
    }
    picture.onpointercancel=()=>drag=null
    picture.onpointerup=e=>{
      if(drag&&Math.hypot(e.clientX-drag.a,e.clientY-drag.b)<6)magnify(zoom===1?2.4:1)
      drag=null
    }
    picture.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.002))}
    const section=locations[rooms.findIndex(group=>group.includes(id))]||'작가의 길'
    text.append(el('small',section+'   /   '+(items.indexOf(id)+1)+' · '+items.length),el('h2',title(id)),
      el('small',[w.year,w.material].filter(Boolean).join(' · ')))
    if(w.note)text.append(el('strong','작품 설명  ·  글 김준영'),el('p',w.note))
    if(id===54)text.append(el('p','졸업작품전 회고와 함께 보는 참고 그림입니다.'))
    const related=library.filter(row=>row[4].includes(id))
    text.append(link('작가 홈페이지 원문',root+id+'/'))
    if(related.length)text.append(el('br',''),link(related[0][0]+' · '+related[0][2],related[0][3]))
    const controls=el('div','','artTools')
    const sequence=study?rooms[2]:items
    function move(n){showArt(sequence[(sequence.indexOf(id)+n+sequence.length)%sequence.length],study)}
    if(study){
      picture.classList.add('study')
      const lens=el('div','')
      lens.id='loupe'
      picture.append(lens)
      const bar=el('label','돋보기','glassTools')
      const power=el('input','')
      power.type='range';power.min='1.5';power.max='6';power.step='.25';power.value='3'
      const factor=el('span','3×')
      bar.append(power,factor)
      text.prepend(bar)
      let px=.5,py=.45
      function inspect(){
        const r=img.getBoundingClientRect(),parent=picture.getBoundingClientRect()
        if(!r.width)return
        const size=Math.min(parent.width*.49,parent.height*.62,285),z=+power.value
        const x=px*r.width,y=py*r.height
        Object.assign(lens.style,{width:size+'px',height:size+'px',
          left:r.left-parent.left+x-size/2+'px',top:r.top-parent.top+y-size/2+'px',
          backgroundImage:'url('+img.src+')',backgroundSize:r.width*z+'px '+r.height*z+'px',
          backgroundPosition:(size/2-7-x*z)+'px '+(size/2-7-y*z)+'px'})
        factor.textContent=z+'×'
      }
      picture.onpointerdown=picture.onpointermove=e=>{
        const r=img.getBoundingClientRect()
        px=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))
        py=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))
        inspect()
      }
      picture.onpointerup=null
      picture.onwheel=e=>{e.preventDefault();power.value=+power.value-Math.sign(e.deltaY)*.25;inspect()}
      power.oninput=img.onload=inspect
      const ro=new ResizeObserver(inspect)
      ro.observe(img)
      picture.cleanup=()=>ro.disconnect()
    }
    const larger=study?button('원본 보기',()=>showArt(id)):button('확대',()=>magnify(zoom===1?2.4:1))
    controls.append(button('← 이전',()=>move(-1)),larger,button('목록',shelf),button('다음 →',()=>move(1)))
    text.append(controls)
    content.append(picture,text)
    panel.onkeydown=e=>{
      if(panel.className!=='art'||e.target.matches('input'))return
      if(e.key==='ArrowLeft')move(-1)
      if(e.key==='ArrowRight')move(1)
    }
  }
  panel.onclose=()=>content.querySelector('.picture')?.cleanup?.()
  $('#dismiss').onclick=()=>panel.close()
  panel.onclick=e=>{if(e.target===panel)panel.close()}
  $('#works').onclick=shelf
  $('#story').onclick=story
  $('#help').onclick=()=>{
    open('guide','관람 방법')
    content.append(el('small','김준영  ·  그리는 기도'),el('h2','단비의 정원'))
    for(const [label,body] of [
      ['세 회랑 사이','문을 누르면 다리를 걸어 다음 회랑으로 건너갑니다. 미니맵이나 숫자 키 1, 2, 3을 쓰면 바로 갈 수 있습니다. 전체 보기를 누르면 호수 위 세 회랑이 한눈에 보입니다.'],
      ['회랑 걷기','화면을 끌어 둘러보고 바닥을 눌러 걸으세요. 위·아래 방향키(W/S)로 앞뒤로 걷고, 왼쪽·오른쪽 방향키(A/D)로 시선과 캐릭터 방향을 돌립니다. 휠로 거리를 조절하고 아래 화살표로 벽을 따라 한 점씩 마주 봅니다.'],
      ['나무 아래에서','아몬드나무 아래에서는 지하 회랑으로 내려가고, 싯딤나무 앞에서는 빛을 타고 하늘로 올라갑니다. 버드나무 아래에서는 돋보기로 그림의 결을 따라가세요. 나무 이름을 누르면 그 나무를 그린 작품이 열립니다.'],
      ['작품과 글','왼쪽 아래 장소 이름을 누르면 작가가 쓴 글이 열립니다. 전시장 안 그림을 누르면 3D 공간에서 작품 앞으로 바로 다가가 확대합니다. 휠·두 손가락 확대·드래그로 세부를 살피고, 오른쪽 위 작품 설명 버튼으로 작가의 글을 함께 읽을 수 있습니다.']
    ])content.append(el('strong',label),el('p',body))
  }
  return {shelf,showArt,story}
}
