;(()=>{
  const door=document.querySelector('#enter3d'),dialog=document.querySelector('#exhibition')
  let frame
  function close(){
    if(!dialog.open)return
    dialog.close()
    dialog.classList.remove('ready')
    frame.remove()
    frame=null
    window.rainSound?.pauseForGallery(false)
    if(location.hash==='#exhibition')history.replaceState(null,'',location.pathname+location.search+'#home')
    playback()
  }
  function enter(){
    if(dialog.open)return
    const soundOn=window.rainSound?.active
    window.rainSound?.pauseForGallery(true)
    frame=document.createElement('iframe')
    frame.title='단비의 정원'
    frame.src=door.href+'?from=lake'+(soundOn?'&sound=on':'')
    frame.allow='fullscreen; autoplay'
    dialog.append(frame)
    dialog.showModal()
  }
  door.onclick=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return
    e.preventDefault()
    history.pushState(null,'','#exhibition')
    enter()
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow)return
    if(e.data==='gallery-ready'){
      dialog.classList.add('ready')
      frame.focus()
      playback()
    }
    if(e.data==='gallery-exit')close()
    if(e.data==='gallery-rain')document.querySelector('#sound').click()
  })
  dialog.oncancel=e=>{e.preventDefault();close()}
  document.querySelector('#loadingFlight').onclick=close
  window.addEventListener('popstate',()=>location.hash==='#exhibition'?enter():close())
  if(location.hash==='#exhibition')enter()
})()
