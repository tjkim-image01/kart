;(()=>{
const $=s=>document.querySelector(s)
// A soft, filtered stereo rain bed. No microphone or network access.
let rain, volume, active=false, pausedForGallery=false
function syncGain(){
  if(!rain||!volume)return
  volume.gain.setTargetAtTime(active&&!pausedForGallery ? .29 : 0,rain.currentTime,.18)
}
window.rainSound={
  pauseForGallery(v){pausedForGallery=!!v;syncGain()},
  get active(){return active}
}
$('#sound').onclick = async () => {
  const button=$('#sound')
  const enable=button.getAttribute('aria-pressed')!=='true'
  try {
    if (!rain) {
      rain=new AudioContext()
      const buffer=rain.createBuffer(2,rain.sampleRate*8,rain.sampleRate)
      for(let channel=0;channel<2;channel++){
        const data=buffer.getChannelData(channel)
        let sample=0
        for(let i=0;i<data.length;i++){
          sample=.94*sample+.12*(Math.random()-.5)
          data[i]=sample+.045*(Math.random()-.5)
        }
        for(let j=0;j<700;j++){
          const offset=Math.floor(Math.random()*(data.length-1600))
          const freq=(700+Math.random()*3600)*2*Math.PI/rain.sampleRate
          for(let t=0;t<1600;t++) data[offset+t]+=.12*Math.sin(freq*t)*Math.exp(-t/250)
        }
      }
      const source=rain.createBufferSource()
      source.buffer=buffer
      source.loop=true
      volume=rain.createGain()
      volume.gain.value=0
      source.connect(volume).connect(rain.destination)
      source.start()
    }
    await rain.resume()
    active=enable
    syncGain()
    button.setAttribute('aria-pressed',enable)
    button.querySelector('span').textContent=enable ? '빗소리 끄기' : '빗소리 켜기'
  } catch { button.querySelector('span').textContent='빗소리 재시도' }
}

})()
