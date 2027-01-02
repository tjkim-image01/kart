// Bound autobiographical art-essay book built from Kim Jun Young's columns & paintings.
;(() => {
  const botany=$('#botany'), desk=$('#desk'), binding=$('.binding'), fullBtn=$('#fullBook')
  const article=$('#plant'), contents=$('#contents'), toc=-1
  const leftPage=article.firstElementChild, rightPage=article.lastElementChild
  let sheet
  const cover=$('.jacketLeaf'), lining=$('.coverLining')
  const strip=$('#species'), bar=$('#plants')
  const narrow=matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1000px) and (max-height:540px)')
  const total=bookSpreads.length
  const params=new URLSearchParams(location.search)
  const linkedWork=Number(params.get('plant'))
  function findSpreadForWork(id){
    if(!id)return -1
    // Direct plate match first (e.g. Rotem tree 17 -> companion spread, Shittim 14 -> opener spread)
    const direct=bookSpreads.findIndex(sp=>sp.kind!=='part'&&sp.workIds.includes(id))
    if(direct>=0)return direct
    const ch=bookChapters.find(c=>c.workId===id||c.companionId===id||c.plantIds.includes(id))
    return ch?ch.startSpread:-1
  }
  const linkedPage=findSpreadForWork(linkedWork)
  const backLink=params.get('cover')==='back'
  const contentsLink=params.get('plant')==='contents'
  const MARK_KEY='kimjy-book-bookmark'
  function loadMark(){
    try{
      const raw=localStorage.getItem(MARK_KEY)
      if(raw===null)return null
      const n=Number(raw)
      return Number.isInteger(n)&&n>=0&&n<total?n:null
    }catch{return null}
  }
  function saveMark(n){
    savedMark=n
    try{
      if(n===null)localStorage.removeItem(MARK_KEY)
      else localStorage.setItem(MARK_KEY,String(n))
    }catch{}
  }
  let savedMark=loadMark()
  let page=toc
  if(linkedPage>=0)page=linkedPage
  else if(backLink&&!contentsLink)page=total-1
  else if(savedMark!==null&&!contentsLink)page=savedMark
  let timer, active=null, lastPointer, savedScroll=0
  const ease='cubic-bezier(.36,.04,.19,1)'
  const isFull=()=>botany.classList.contains('is-full')

  // Follow the actual reading area even when scrolling without changing the URL.
  const header=$('header')
  let readingObserver
  function observeBook(){
    readingObserver?.disconnect()
    readingObserver=new IntersectionObserver((entries,observer)=>{
      if(observer!==readingObserver)return
      if(isFull()){header.inert=true;return}
      const reading=entries[entries.length-1].isIntersecting
      if(reading && header.classList.contains('open'))menu(false)
      header.inert=reading
    },{rootMargin:'-88px 0px -'+Math.round(innerHeight/2)+'px 0px'})
    readingObserver.observe($('#botany'))
  }
  observeBook()
  window.addEventListener('resize',observeBook)

  function setFullscreen(on,{target,backCover=false}={}){
    if(on===isFull())return
    finish()
    if(on){
      savedScroll=scrollY
      botany.classList.add('is-full')
      document.documentElement.classList.add('book-full')
      header.inert=true
      if(narrow.matches){
        startFlow(target ?? (desk.classList.contains('back')?total-1:savedMark??toc))
      }else{
        if(desk.classList.contains('shut')){
          const back=desk.classList.contains('back')
          if(!back){
            const startAt=savedMark!==null?savedMark:toc
            if(page!==startAt)render(startAt)
          }
          desk.classList.remove('shut','back')
          sheet.inert=false
          syncUrl()
          updateControls()
          preload()
        }
        desk.scrollTop=0
        for(const box of all('#botany .pageInner, #botany .tocIndex'))box.scrollTop=0
      }
      desk.focus({preventScroll:true})
    }else{
      if(flow){
        stopFlow()
        setCover(backCover)
        syncUrl(backCover?'back':'front')
      }
      botany.classList.remove('is-full')
      document.documentElement.classList.remove('book-full')
      window.scrollTo({top:savedScroll,behavior:'instant'})
      observeBook()
      const focusTarget=narrow.matches?$('#unfold'):fullBtn
      focusTarget.focus({preventScroll:true})
    }
    fullBtn.setAttribute('aria-pressed',String(on))
    fullBtn.setAttribute('aria-label',on?'전체 화면 닫기':'책 전체 화면으로 보기')
    fullBtn.querySelector('span').textContent=on?'닫기':'전체 화면'
    requestAnimationFrame(centerSpecies)
  }
  fullBtn.onclick=()=>setFullscreen(!isFull())

  const el=(tag,className,...kids)=>{
    const node=document.createElement(tag)
    if(className)node.className=className
    node.append(...kids)
    return node
  }
  const makeRunning=(text,align)=>el('div','running running'+align,text)
  const makeFolio=(num,side)=>el('span','folio folio'+side,num)

  function makeTitleBlock(ch){
    const wrap=el('div','titleBlock')
    wrap.append(
      el('div','chapterNum',`제 ${Number(ch.num)} 장`),
      (()=>{const h3=el('h3','chapterTitle',ch.title);h3.setAttribute('aria-live','polite');return h3})(),
      el('p','chapterSub',ch.sub),
      el('span','titleRule')
    )
    if(ch.epigraph){
      const bq=el('blockquote','epigraph')
      bq.append(el('p','',`“${ch.epigraph.text}”`),el('cite','',`— ${ch.epigraph.ref}`))
      wrap.append(bq)
    }
    if(ch.pullQuote){
      wrap.append(el('p','openerLead',ch.pullQuote))
    }
    return wrap
  }

  function makeProse(paragraphs,dropCap=false){
    const box=el('div','essayBody')
    paragraphs.forEach((txt,idx)=>{
      box.append(el('p',dropCap&&idx===0?'leadPara':'',txt))
    })
    return box
  }

  // Reserve the original plate proportions before lazy loading so a jump to a later chapter stays put.
  const plateSizes={
    20:[651,840],22:[840,703],2:[650,840],19:[604,840],24:[840,610],18:[564,840],
    14:[840,650],17:[840,604],4:[602,616],6:[427,840],11:[840,704],28:[840,649],
    40:[720,614],13:[660,840],8:[840,575],98:[726,840],1:[840,643],91:[840,650],
    3:[840,585],31:[620,450],23:[840,500],5:[599,620],26:[638,840],99:[840,631],33:[840,694]
  }
  function makePlate(workId,caption,variant='main',eager=false){
    const w=work(workId)
    if(flow)variant='reader'
    const fig=el('figure','bookPlate plate-'+variant)
    const frame=el('div','plateFrame')
    const img=document.createElement('img')
    if(flow&&plateSizes[workId]){
      img.width=plateSizes[workId][0]
      img.height=plateSizes[workId][1]
    }
    img.loading=eager?'eager':'lazy'
    img.src='img/'+workId+'.webp'
    img.alt=w.title
    const zoomBtn=el('button','zoomBadge','크게 보기',el('i','corners-out'))
    zoomBtn.type='button'
    zoomBtn.dataset.work=workId
    if(variant==='main'||variant==='bleed'||variant==='showcase')zoomBtn.id='plantZoom'
    zoomBtn.setAttribute('aria-label',`${w.title} 크게 보기`)
    frame.append(img,zoomBtn)
    const cap=el('figcaption','',caption||`${w.title}${w.year?', '+w.year:''}`)
    fig.append(frame,cap)
    return fig
  }

  function makeSources(ch){
    const foot=el('div','chapterFoot')
    const refs=el('div','sourceRow')
    refs.append(el('span','sourceLabel','엮은 칼럼'))
    const links=el('div','sourceLinks')
    for(const colIdx of ch.columns){
      const row=library[colIdx-1]
      if(!row)continue
      links.append(ext(row[3],row[2]))
    }
    const wLink=ext(original+'works/'+ch.workId+'/','대표 작품 원문')
    wLink.className='workOrigin'
    links.append(wLink)
    refs.append(links)
    foot.append(refs)
    return foot
  }

  function makeRibbon(spreadIdx){
    const marked=savedMark===spreadIdx
    const btn=el('button','ribbonBtn'+(marked?' is-marked':''))
    btn.type='button'
    btn.setAttribute('aria-pressed',String(marked))
    btn.setAttribute('aria-label',marked?'책갈피 해제하기':'이 쪽에 책갈피 꽂기')
    btn.title=marked?'책갈피 해제':'여기에 책갈피 꽂기'
    btn.onclick=e=>{
      e.stopPropagation()
      const next=savedMark===spreadIdx?null:spreadIdx
      saveMark(next)
      const now=savedMark===spreadIdx
      btn.classList.toggle('is-marked',now)
      btn.setAttribute('aria-pressed',String(now))
      btn.setAttribute('aria-label',now?'책갈피 해제하기':'이 쪽에 책갈피 꽂기')
      btn.title=now?'책갈피 해제':'여기에 책갈피 꽂기'
      syncUrl(null,now?bookSpreads[spreadIdx].workId:null)
      updateControls()
    }
    return btn
  }

  function renderSpread(i,spread=article){
    const sp=bookSpreads[i], part=bookParts[sp.part]
    const eager=!flow&&(location.hash==='#plants'||!desk.classList.contains('shut'))
    const [leftPage,rightPage]=spread.children
    spread.dataset.layout=sp.kind
    leftPage.replaceChildren()
    rightPage.replaceChildren()

    const ribbon=flow?[]:[makeRibbon(i)]
    const folL=makeFolio(sp.pages[0],'Left')
    const folR=makeFolio(sp.pages[1],'Right')

    if(sp.kind==='part'){
      // Part Divider Spread: atmospheric plate on left, serene centered Part Title Page on right
      leftPage.append(
        ...ribbon,
        makePlate(part.workId,part.caption,'bleed',eager),
        makeFolio(sp.pages[0],'LeftBleed')
      )
      const rightInner=el('div','pageInner partPage')
      const list=el('ol','partToc')
      sp.chapters.forEach(ch=>{
        const btn=el('button','partTocBtn')
        btn.type='button'
        btn.append(el('span','',`${ch.num}. ${ch.title}`),el('em','',ch.startPage))
        btn.onclick=()=>{turn(ch.startSpread,Math.sign(ch.startSpread-page));desk.focus({preventScroll:true})}
        list.append(el('li','',btn))
      })
      rightInner.append(
        el('div','partBadge',`PART ${part.roman}`),
        el('div','partKicker',`제 ${sp.part+1} 부`),
        (()=>{const h3=el('h3','partTitle',part.title);h3.setAttribute('aria-live','polite');return h3})(),
        el('span','titleRule'),
        el('p','partSub',part.sub),
        list
      )
      rightPage.append(makeRunning('은혜의 단비 · 김준영 에세이','Right'),rightInner,folR)
      return
    }

    const ch=sp.chapter
    const runBook=makeRunning('은혜의 단비 · 김준영 에세이','Left')
    const runChapter=makeRunning(`제${Number(ch.num)}장 · ${ch.title}`,'Left')
    const runPart=makeRunning(`${part.roman}. ${part.title}`,'Right')

    if(sp.kind==='opener-title'){
      // Dedicated Chapter Title Page inside the left leaf + generous Main Painting Plate on the right leaf
      const leftInner=el('div','pageInner openerPage')
      leftInner.append(makeTitleBlock(ch))
      leftPage.append(...ribbon,runBook,leftInner,folL)

      const rightInner=el('div','pageInner plateShowcase')
      rightInner.append(makePlate(ch.workId,ch.plateCaption,'showcase',eager))
      rightPage.append(runPart,rightInner,folR)
    }else if(sp.kind==='opener-bleed'){
      // Full-bleed fine-art painting on left + Dedicated Chapter Title Page on right
      leftPage.append(
        ...ribbon,
        makePlate(ch.workId,ch.plateCaption,'bleed',eager),
        makeFolio(sp.pages[0],'LeftBleed')
      )
      const rightInner=el('div','pageInner openerPage')
      rightInner.append(makeTitleBlock(ch))
      rightPage.append(runPart,rightInner,folR)
    }else if(sp.kind==='essay-companion'){
      // Essay Part 1 on left + Second Major Painting & Pull-Quote on right
      const leftInner=el('div','pageInner')
      leftInner.append(makeProse(sp.leftParas,true))
      leftPage.append(...ribbon,runChapter,leftInner,folL)

      const rightInner=el('div','pageInner plateShowcase')
      rightInner.append(
        makePlate(sp.workId,sp.caption,'main',eager),
        el('div','pullQuote',el('p','',ch.pullQuote))
      )
      rightPage.append(runPart,rightInner,folR)
    }else{
      // Flowing 2-page Essay Spread
      const isSecondEssay=sp.leftParas.length===1
      const leftInner=el('div','pageInner')
      leftInner.append(makeProse(sp.leftParas,!isSecondEssay))
      leftPage.append(...ribbon,runChapter,leftInner,folL)

      const rightInner=el('div','pageInner')
      rightInner.append(makeProse(sp.rightParas,false))
      if(sp.companionId){
        rightInner.append(makePlate(sp.companionId,sp.companionCaption,'companion',eager))
      }else if(sp.miniCompanionId){
        rightInner.append(makePlate(sp.miniCompanionId,sp.companionCaption,'inset',eager))
      }else if(sp.showPull){
        rightInner.append(el('div','pullQuote',el('p','',ch.pullQuote)))
      }
      if(sp.showSources)rightInner.append(makeSources(ch))
      rightPage.append(runPart,rightInner,folR)
    }
  }

  // Mobile keeps the whole book in a single scroll container. The site stays at the cover.
  let flow=null, readingAnchor=null
  const deskLabel=desk.getAttribute('aria-label')
  const position=el('div','readingPosition')
  const folio=el('span')
  // Preserve the relative position within a spread when the lines reflow on rotation.
  const bookResize=new ResizeObserver(()=>{
    if(!flow||!readingAnchor)return
    const {node,fraction}=readingAnchor
    const rect=node.getBoundingClientRect()
    desk.scrollTop+=rect.top-desk.getBoundingClientRect().top+rect.height*fraction
    trackReading()
  })
  function startFlow(target){
    if(narrator)stopGuide()
    syncUrl()
    desk.classList.remove('shut','back')
    desk.setAttribute('aria-label','은혜의 단비, 아래로 스크롤하여 읽기')
    botany.classList.add('reading-flow')
    for(const side of [contents,article])side.hidden=side.inert=false
    delete article.dataset.layout
    flow=[]
    for(let i=0;i<total;i++){
      const spread=el('div','readingSpread',el('div','plantArt'),el('div','plantText'))
      renderSpread(i,spread)
      flow.push(spread)
    }
    const end=el('button','readingEnd','뒤표지 보기',el('i','arrow-right'))
    end.onclick=closeBack
    article.replaceChildren(...flow,end)
    bar.insertBefore(position,$('.leafControls'))
    bookResize.observe(binding)
    desk.addEventListener('scroll',trackReading,{passive:true})
    jumpTo(target)
  }
  function stopFlow(){
    bookResize.disconnect()
    readingAnchor=null
    desk.removeEventListener('scroll',trackReading)
    flow=null
    position.remove()
    botany.classList.remove('reading-flow')
    desk.setAttribute('aria-label',deskLabel)
    article.replaceChildren(leftPage,rightPage)
    render(page)
  }
  function showPosition(i){
    page=i
    folio.textContent=i===toc?'':bookSpreads[i].pages.join('–')+'쪽'
    position.replaceChildren(folio)
    if(i!==toc)position.append(makeRibbon(i))
    updateControls()
  }
  function trackReading(){
    const top=desk.getBoundingClientRect().top
    const line=top+desk.clientHeight*.24
    let i=page
    while(i<total-1&&flow[i+1].getBoundingClientRect().top<=line)i++
    while(i>toc&&flow[i].getBoundingClientRect().top>line)i--
    const node=i===toc?contents:flow[i]
    const rect=node.getBoundingClientRect()
    readingAnchor={node,fraction:(top-rect.top)/rect.height}
    if(i!==page)showPosition(i)
    bar.style.setProperty('--read',desk.scrollTop/Math.max(1,desk.scrollHeight-desk.clientHeight))
  }
  function jumpTo(i,indexOnly=false){
    const dest=i===toc?(indexOnly?$('.tocIndex'):contents):flow[i]
    desk.scrollTop+=dest.getBoundingClientRect().top-desk.getBoundingClientRect().top
    showPosition(i)
    trackReading()
    desk.focus({preventScroll:true})
  }

  function centerSpecies(){
    const idx=page===toc?-1:bookSpreads[page].part
    const button=strip.children[idx]
    strip.scrollLeft=button?button.offsetLeft-(strip.clientWidth-button.offsetWidth)/2:0
  }
  function render(i){
    if(narrator)stopGuide()
    page=i
    sheet=page===toc?contents:article
    for(const side of [article,contents]){
      side.hidden=side!==sheet
      side.inert=side.hidden||desk.classList.contains('shut')
    }
    centerSpecies()
    if(page!==toc)renderSpread(page)
    desk.scrollTop=0
    for(const box of all('#botany .pageInner, #botany .tocIndex'))box.scrollTop=0
    $('.pagination > span').textContent=page===toc?`02–03 / ${bookLastPage}쪽`:`${bookSpreads[page].pages[0]}–${bookSpreads[page].pages[1]} / ${bookLastPage}쪽`
    updateControls()
  }
  function spreadLabel(i){
    if(i===toc)return '목차'
    const sp=bookSpreads[i]
    if(sp.kind==='part')return `${bookParts[sp.part].roman}부`
    return `${sp.pages[0]}–${sp.pages[1]}쪽`
  }
  function updateControls(){
    const shut=desk.classList.contains('shut'), back=shut&&desk.classList.contains('back')
    const activePart=(shut||page===toc)?-1:bookSpreads[page].part
    select('#species',activePart)
    const current=shut?(back?'backJacket':'jacket'):page===toc?'contentsLink':null
    for(const link of all('.coverLink')){
      if(link.id===current)link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
    $('#jacket').setAttribute('aria-label',shut&&!back?'앞표지에서 책 펼치기':'앞표지 보기')
    $('#backJacket').setAttribute('aria-label',back?'뒤표지에서 책 다시 펼치기':'뒤표지 보기')
    for(const [selector,step] of [['.prev',-1],['.next',1]]){
      let label, aria
      if(back){label=step>0?'앞표지':'책 펼치기';aria=step>0?'앞표지 보기':'마지막 쪽 다시 펼치기'}
      else if(shut){label=step>0?'책 펼치기':'뒤표지';aria=step>0?'책 펼치기':'뒤표지 보기'}
      else if(page===toc&&step<0){label='앞표지';aria='앞표지로 돌아가기'}
      else if(page===total-1&&step>0){label='뒤표지';aria='뒤표지 덮기'}
      else{
        label=step>0?'다음 쪽':'이전 쪽'
        aria=(step>0?'다음 펼침면 ':'이전 펼침면 ')+spreadLabel(page+step)
      }
      $('.pagination '+selector+' span').textContent=label
      all('#botany '+selector).forEach(b=>b.setAttribute('aria-label',aria))
    }
  }
  // Only write ?plant when the reader explicitly places a bookmark; normal turning keeps URL clean.
  function syncUrl(side,markedWorkId){
    const url=new URL(location.href)
    if(side)url.searchParams.set('cover',side)
    else url.searchParams.delete('cover')
    if(markedWorkId!==undefined){
      if(markedWorkId)url.searchParams.set('plant',markedWorkId)
      else url.searchParams.delete('plant')
    }else if(savedMark!==null){
      url.searchParams.set('plant',bookSpreads[savedMark].workId)
    }else{
      url.searchParams.delete('plant')
    }
    url.hash='plants'
    if(location.protocol!=='file:')history.replaceState(null,'',url)
  }
  function align(){
    if(!isFull())bar.scrollIntoView({behavior:'instant',block:'start'})
  }
  function nearTop(){
    if(isFull())return false
    const y=bar.getBoundingClientRect().top
    return y<0||y>innerHeight*.15
  }
  function preload(){
    for(const step of [-1,1]){
      const sp=bookSpreads[page+step]
      if(!sp)continue
      for(const id of sp.workIds)new Image().src='img/'+id+'.webp'
    }
  }
  function printFace(node){
    const copy=node.cloneNode(true)
    for(const item of [copy,...copy.querySelectorAll('[id],[data-work]')]){
      item.removeAttribute('id')
      item.removeAttribute('data-work')
    }
    copy.querySelectorAll('img').forEach(img=>img.loading='eager')
    return copy
  }
  function panel(className,...content){
    const node=document.createElement('div')
    node.className=className
    node.append(...content)
    return node
  }
  function finish(){
    clearTimeout(timer)
    if(active)active()
  }
  function run(motions,reset){
    const end=()=>{
      if(active!==end)return
      active=null
      for(const motion of motions)motion.cancel()
      reset()
      preload()
    }
    active=end
    motions[0].onfinish=end
  }
  function setCover(back){
    sheet.inert=true
    desk.classList.add('shut')
    desk.classList.toggle('back',back)
    $('#flipCover span').textContent=back?'앞표지':'뒤표지'
    $('#unfold span').textContent=back?'다시 펼치기':savedMark!==null?'책갈피 펼치기':'책 펼치기'
    updateControls()
  }
  function showCover(){
    finish()
    if(flow)return setFullscreen(false)
    if(narrator)stopGuide()
    if(location.hash==='#plants')syncUrl('front')
    setCover(false)
    if(nearTop())align()
  }
  function flipCover(){
    finish()
    if(nearTop())align()
    const back=!desk.classList.contains('back')
    setCover(back)
    syncUrl(back?'back':'front')
    if(reduced.matches)return
    desk.classList.add('flipping')
    const motion=cover.animate([
      {transform:'translateX(-50%) rotateY('+(back?180:-180)+'deg)'},
      {transform:'translateX(-50%) translateZ(70px) rotateY('+(back?90:-90)+'deg)',offset:.5},
      {transform:'translateX(-50%) rotateY(0deg)'}
    ],{duration:920,easing:'cubic-bezier(.44,.04,.22,1)'})
    run([motion],()=>desk.classList.remove('flipping'))
  }
  function openBook(targetPage){
    finish()
    if(narrow.matches)return setFullscreen(true,{target:targetPage})
    if(!desk.classList.contains('shut'))return
    const back=desk.classList.contains('back')
    // From front cover: jump to bookmarked page if set, otherwise start cleanly at Contents (toc).
    if(targetPage!==undefined){
      if(page!==targetPage)render(targetPage)
    }else if(!back){
      const startAt=savedMark!==null?savedMark:toc
      if(page!==startAt)render(startAt)
    }else if(page===toc){
      render(total-1)
    }
    if(nearTop())align()
    syncUrl()
    desk.classList.remove('shut')
    updateControls()
    swingCover(false)
  }
  function closeBack(){
    finish()
    if(flow)return setFullscreen(false,{backCover:true})
    if(narrator)stopGuide()
    if(nearTop())align()
    sheet.inert=true
    desk.classList.add('back')
    syncUrl('back')
    swingCover(true)
  }
  function swingCover(closing){
    const back=desk.classList.contains('back')
    const complete=()=>{
      desk.classList.remove('opening')
      lining.replaceChildren()
      if(closing)setCover(true)
      else{
        desk.classList.remove('back')
        sheet.inert=false
      }
    }
    if(reduced.matches){complete();preload();return}
    desk.classList.add('opening')
    lining.replaceChildren(printFace(sheet.querySelector(back?'.plantText':'.plantArt')))
    const box=cover.getBoundingClientRect()
    const size={width:box.width+'px',height:box.height+'px'}
    const timing={duration:1430,easing:ease,fill:'both',direction:closing?'reverse':'normal'}
    const height=sheet.offsetHeight+'px'
    const pivot=(x,angle)=>'translateX('+(back?-100-x:x)+'%) rotateY('+(back?-angle:angle)+'deg)'
    const start={...size,transform:pivot(-50,0)}
    const sweep=[
      start,
      {width:'46%',height,transform:pivot(-18,-55),offset:.38},
      {width:'50%',height,transform:pivot(0,-180)}
    ]
    const clipPath=back?'inset(-20px 50% -50px -25px)':'inset(-20px -25px -50px 50%)'
    const reveal=[
      {clipPath,transform:'translateX('+(back?23:-23)+'%) scale(.85)',opacity:0},
      {clipPath,transform:'translateX('+(back?9:-9)+'%) scale(.94)',opacity:1,offset:.38},
      {clipPath,transform:'none',opacity:1,offset:.82},
      {clipPath:'inset(-20px -25px -50px -25px)',transform:'none',opacity:1}
    ]
    run([cover.animate(sweep,timing),binding.animate(reveal,timing)],complete)
  }

  function turn(target,direction){
    finish()
    if(narrow.matches){
      if(!flow){
        openBook(target)
        if(target!==toc)return
      }
      jumpTo(target,target===toc)
      return
    }
    if(nearTop())align()
    const wasShut=desk.classList.contains('shut')
    if(wasShut||reduced.matches||page===target){
      render(target)
      syncUrl()
      if(wasShut)openBook(target)
      else preload()
      return
    }
    const reverse=direction<0
    const height=binding.offsetHeight
    const oldArt=printFace(sheet.firstElementChild),oldText=printFace(sheet.lastElementChild)
    const oldLayout=sheet.dataset.layout||''
    render(target)
    syncUrl()
    const [art,text]=sheet.children
    const nextLayout=sheet.dataset.layout||''
    const nextHeight=binding.offsetHeight
    const stage=panel('turnStage'+(reverse?' reverse':''))
    stage.inert=true
    stage.setAttribute('aria-hidden','true')
    const leaf=panel('turnLeaf')
    const stillPanel=panel('still',reverse?oldText:oldArt)
    if(oldLayout)stillPanel.dataset.layout=oldLayout
    const rectoPanel=panel('leafFace recto',reverse?oldArt:oldText)
    if(oldLayout)rectoPanel.dataset.layout=oldLayout
    const versoPanel=panel('leafFace verso',printFace(reverse?text:art))
    if(nextLayout)versoPanel.dataset.layout=nextLayout
    stage.append(stillPanel)
    leaf.append(rectoPanel,versoPanel)
    stage.append(leaf)
    desk.classList.add('turning')
    desk.append(stage)
    // 떠나는 쪽에 그림 설명 띠가 있으면 먼저 지운 다음 종이를 넘긴다
    const bands=[oldArt,oldText].flatMap(face=>[...face.querySelectorAll('.plate-bleed figcaption,.plate-bleed .zoomBadge,.folioLeftBleed')])
    const delay=bands.length?200:0
    stage.style.setProperty('--turn-delay',delay+'ms')
    const timing={duration:840,delay,easing:'cubic-bezier(.45,.05,.22,1)',fill:'both'}
    const sign=reverse?1:-1
    const frames=[
      {transform:'rotateY(0deg)'},
      {transform:'rotateY('+(sign*90)+'deg)',offset:.5},
      {transform:'rotateY('+(sign*180)+'deg)'}
    ]
    const motions=[
      leaf.animate(frames,timing)
    ]
    for(const band of bands)motions.push(band.animate([{opacity:getComputedStyle(band).opacity},{opacity:0}],{duration:180,easing:'ease-out',fill:'both'}))
    if(Math.abs(nextHeight-height)>1){
      motions.push(binding.animate([{height:height+'px'},{height:nextHeight+'px'}],timing))
    }
    run(motions,()=>{
      stage.remove()
      desk.classList.remove('turning')
    })
  }
  function advance(step){
    finish()
    if(desk.classList.contains('shut')){
      if(desk.classList.contains('back')===(step>0))flipCover()
      else openBook()
      return
    }
    if(page===toc&&step<0)return showCover()
    if(page===total-1&&step>0)return closeBack()
    turn(page+step,step)
  }

  // Build 4-Part Table of Contents inside the book & clean Part tabs in top bar
  const tocWrap=$('.tocList')
  bookParts.forEach((part,pIdx)=>{
    const tab=document.createElement('button')
    tab.textContent=part.short
    tab.onclick=()=>turn(part.startSpread,Math.sign(part.startSpread-page))
    strip.append(tab)

    const group=el('div','tocPart')
    const headBtn=el('button','tocPartHead')
    headBtn.type='button'
    headBtn.append(el('em','',part.roman+'부'),el('span','',part.title))
    headBtn.onclick=()=>{turn(part.startSpread,Math.sign(part.startSpread-page));desk.focus({preventScroll:true})}
    group.append(headBtn)
    const list=el('ol','tocChapters')
    bookChapters.forEach(ch=>{
      if(ch.part!==pIdx)return
      const item=el('li')
      const link=el('button','tocBtn')
      link.type='button'
      link.append(el('span','tocTitle',ch.title),el('em','',ch.startPage))
      link.setAttribute('aria-label',`${part.roman}부 ${Number(ch.num)}장 ${ch.title}, ${ch.startPage}쪽`)
      link.onclick=()=>{
        turn(ch.startSpread,Math.sign(ch.startSpread-page))
        desk.focus({preventScroll:true})
      }
      item.append(link)
      list.append(item)
    })
    group.append(list)
    tocWrap.append(group)
  })

  render(page)
  setCover(backLink)
  $('#flipCover').onclick=flipCover
  for(const b of all('#botany .prev'))b.onclick=()=>advance(-1)
  for(const b of all('#botany .next'))b.onclick=()=>advance(1)
  $('#contentsLink').onclick=()=>turn(toc,-1)
  function visitCover(back){
    finish()
    if(!desk.classList.contains('shut')){
      if(back)closeBack()
      else showCover()
    }else if(back===desk.classList.contains('back'))openBook()
    else flipCover()
  }
  $('#jacket').onclick=()=>visitCover(false)
  $('#backJacket').onclick=()=>visitCover(true)
  for(const b of [$('.frontCover'),$('.backCover'),$('#unfold')])b.onclick=()=>{openBook();desk.focus({preventScroll:true})}
  new ResizeObserver(centerSpecies).observe(strip)
  narrow.addEventListener('change',()=>{
    finish()
    if(flow)stopFlow()
    else if(!desk.classList.contains('shut')){
      if(isFull())startFlow(page)
      else setFullscreen(true,{target:page})
    }
  })
  document.addEventListener('keydown',e=>{
    if(viewer.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return
    if(e.key==='Escape'&&isFull()){e.preventDefault();setFullscreen(false);return}
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    if(!isFull()){
      if(!e.target.closest('#botany')&&e.target!==document.body)return
      const rect=desk.getBoundingClientRect()
      if(rect.top>innerHeight*.6||rect.bottom<innerHeight*.35)return
    }
    e.preventDefault()
    advance(e.key==='ArrowRight'?1:-1)
  })
  let swipedAt=-Infinity
  desk.addEventListener('pointerdown',e=>{
    if(narrow.matches)return
    if(e.isPrimary&&e.button===0)lastPointer={x:e.clientX,y:e.clientY,id:e.pointerId}
    else lastPointer=null
  })
  desk.addEventListener('pointercancel',()=>lastPointer=null)
  desk.addEventListener('pointerup',e=>{
    if(narrow.matches||!lastPointer||lastPointer.id!==e.pointerId)return
    const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y
    lastPointer=null
    if(Math.abs(dx)<52||Math.abs(dx)<Math.abs(dy)*1.6)return
    if(e.pointerType==='mouse'&&window.getSelection().toString())return
    swipedAt=performance.now()
    advance(dx<0?1:-1)
  })
  desk.addEventListener('click',e=>{
    if(performance.now()-swipedAt<360){e.preventDefault();e.stopPropagation()}
  },true)
  article.addEventListener('click',e=>{
    if(flow||e.target.closest('button,a,input,[data-work]')||!window.getSelection().isCollapsed)return
    const rect=sheet.getBoundingClientRect()
    advance(e.clientX<rect.left+rect.width/2?-1:1)
  })
  desk.addEventListener('dragstart',e=>e.preventDefault())

  $('nav a[href="#plants"]').addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    showCover()
  })
  window.addEventListener('pageshow',async event=>{
    if(event.persisted||location.hash!=='#plants')return
    await document.fonts.ready
    requestAnimationFrame(()=>{
      if(location.hash!=='#plants')return
      centerSpecies()
      align()
      if(contentsLink&&!params.has('cover'))turn(toc,-1)
      else if(linkedPage>=0&&!params.has('cover'))timer=setTimeout(()=>{
        const bookmarked=savedMark!==null&&bookSpreads[savedMark].workId===linkedWork
        if(location.hash==='#plants'&&!nearTop())openBook(bookmarked?savedMark:linkedPage)
      },reduced.matches?0:1650)
    })
  })
})()
