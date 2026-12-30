// 김준영 3D 전시장 〈단비의 정원〉 전시실별 맞춤 음악 엔진 (Web Audio API)
// 외부 음원 파일 없이 브라우저에서 6개 공간의 고유한 악기·화성·선율·빗소리를 실시간 연주하고
// 전시실을 옮길 때마다 부드럽게 크로스페이드한다.

const midi = n => 440 * Math.pow(2, (n - 69) / 12)

export const SCENES = {
  // 1. 서울 회랑 (1985 · 저녁 비와 겨울나무, 아몬드나무) — Eb Major / C Minor, 펠트 피아노 & 첼로
  seoul: {
    name: '서울 · 저녁 비의 기도',
    stepMs: 920,
    padCut: 560,
    padGain: 0.14,
    rainGain: 0.19,
    rainCut: 2600,
    chords: [
      [48, 55, 62, 63, 67], // Cm9
      [44, 51, 56, 63, 67], // Abmaj7
      [51, 58, 62, 67, 70], // Ebmaj7
      [46, 53, 58, 62, 67]  // Bb6
    ],
    // 32스텝 (4마디 × 8박) 서정적 펠트 피아노 선율
    lead: [
      74, null, 72, null, 70, 67, null, null,
      72, null, 70, null, 67, null, 63, null,
      70, null, 74, 75, 74, null, 70, null,
      67, null, 65, null, 62, null, null, null
    ],
    counter: [
      null, null, null, 63, null, null, 62, null,
      null, null, null, 60, null, null, 58, null,
      null, null, null, 62, null, null, 63, null,
      null, null, 58, null, null, null, 55, null
    ],
    voice: 'feltPiano',
    counterVoice: 'warmCello',
    arp: [0, 2, 4, 2]
  },

  // 2. 수묵 회랑 (2019 · 시냇가 버드나무, 호수의 윤슬) — D 평조 5음계, 가야금풍 발현악 & 대금풍 플루트
  ink: {
    name: '수묵 · 시냇가의 노래',
    stepMs: 1020,
    padCut: 520,
    padGain: 0.12,
    rainGain: 0.22,
    rainCut: 3000,
    chords: [
      [50, 57, 62, 64, 69], // D6/9 (평조 으뜸)
      [47, 54, 57, 62, 66], // Bm7
      [43, 50, 57, 62, 64], // G6/9
      [45, 52, 57, 62, 64]  // Asus4
    ],
    // 여백이 살아 있는 5음계(D E F# A B) 선율
    lead: [
      74, null, null, 76, 78, null, 74, null,
      null, 71, null, 69, null, null, null, null,
      71, null, 74, null, 76, null, 74, 71,
      69, null, null, 66, 69, null, null, null
    ],
    counter: [
      null, null, 62, null, null, 69, null, null,
      66, null, null, null, 62, null, 64, null,
      null, 62, null, 67, null, null, 69, null,
      null, null, 64, null, null, null, 62, null
    ],
    voice: 'silkPluck',
    counterVoice: 'bambooFlute',
    arp: [0, 1, 3, 4]
  },

  // 3. 이스라엘 회랑 (2004 · 광야의 싯딤나무와 로뎀나무) — D Dorian, 우드/어쿠스틱 발현 & 첼로/두둑풍 선율
  israel: {
    name: '이스라엘 · 광야의 쉼',
    stepMs: 880,
    padCut: 640,
    padGain: 0.145,
    rainGain: 0.11,
    rainCut: 1900,
    chords: [
      [50, 57, 60, 64, 69], // Dm9
      [48, 55, 60, 64, 69], // C6
      [46, 53, 57, 62, 65], // Bbmaj7
      [45, 52, 57, 62, 64]  // A7sus4
    ],
    lead: [
      69, null, 72, 74, 72, null, 69, null,
      67, null, 69, null, 64, null, null, null,
      65, null, 69, 70, 69, null, 65, null,
      64, null, 62, null, 69, null, null, null
    ],
    counter: [
      57, null, 60, null, 62, null, 60, null,
      55, null, 60, null, 64, null, 60, null,
      53, null, 57, null, 62, null, 57, null,
      52, null, 57, null, 62, null, 57, null
    ],
    voice: 'warmCello',
    counterVoice: 'oudPluck',
    arp: [0, 1, 2, 3, 4, 2]
  },

  // 4. 서울 지하 회랑 (아몬드나무 아래 · 침묵의 석조 기도실) — C Minor, 깊은 성소 오르간 & 공명 차임
  below: {
    name: '지하 회랑 · 침묵의 기도',
    stepMs: 1220,
    padCut: 410,
    padGain: 0.17,
    rainGain: 0.07,
    rainCut: 620,
    chords: [
      [36, 48, 55, 62, 63], // Cm(add9) low
      [44, 51, 55, 60, 63], // Abmaj7
      [41, 48, 53, 56, 60], // Fm7
      [43, 50, 55, 60, 62]  // Gsus4
    ],
    lead: [
      67, null, null, null, 63, null, null, null,
      62, null, null, 60, null, null, null, null,
      65, null, null, null, 63, null, 62, null,
      60, null, null, null, 55, null, null, null
    ],
    counter: [
      null, null, 55, null, null, null, null, null,
      null, null, 51, null, null, null, null, null,
      null, null, 53, null, null, null, null, null,
      null, null, 50, null, null, null, null, null
    ],
    voice: 'sanctuaryChime',
    counterVoice: 'feltPiano',
    arp: [0, 2]
  },

  // 5. 이스라엘 빛의 계단 (싯딤나무 앞 · 하늘로 오르는 빛줄기) — E Lydian, 천상의 하프 & 합창 패드
  light: {
    name: '빛의 계단 · 평강의 빛',
    stepMs: 780,
    padCut: 980,
    padGain: 0.155,
    rainGain: 0.08,
    rainCut: 3800,
    chords: [
      [52, 59, 63, 66, 71], // Emaj9
      [52, 58, 61, 66, 73], // F#6/E (Lydian shimmer)
      [49, 56, 61, 64, 68], // C#m7
      [47, 54, 59, 63, 66]  // Badd9
    ],
    lead: [
      76, null, 78, null, 80, null, 83, null,
      82, null, 80, null, 78, null, null, null,
      76, null, 75, null, 73, null, 76, null,
      78, null, 75, null, 71, null, null, null
    ],
    counter: [
      64, 68, 71, 75, 76, 75, 71, 68,
      66, 70, 73, 76, 78, 76, 73, 70,
      61, 64, 68, 71, 73, 71, 68, 64,
      59, 63, 66, 71, 75, 71, 66, 63
    ],
    voice: 'feltPiano',
    counterVoice: 'harpNote',
    arp: [0, 1, 2, 3, 4]
  },

  // 6. 단비의 정원 전체 보기 (호수 위 파노라마) — D Major 9, 넓은 호수 공명과 빗소리
  above: {
    name: '단비의 정원 · 호수의 울림',
    stepMs: 1080,
    padCut: 680,
    padGain: 0.14,
    rainGain: 0.24,
    rainCut: 3200,
    chords: [
      [50, 57, 61, 64, 66], // Dmaj9
      [50, 55, 59, 64, 66], // Gmaj9/D
      [47, 54, 57, 61, 64], // Bm11
      [45, 52, 57, 61, 64]  // A6
    ],
    lead: [
      73, null, null, 74, null, null, 78, null,
      76, null, null, 74, null, null, null, null,
      73, null, 71, null, 69, null, null, null,
      66, null, 69, null, 73, null, null, null
    ],
    counter: [
      null, null, 62, null, null, 66, null, null,
      null, null, 64, null, null, 62, null, null,
      null, null, 61, null, null, 64, null, null,
      null, null, 57, null, null, 61, null, null
    ],
    voice: 'feltPiano',
    counterVoice: 'harpNote',
    arp: [0, 2, 4]
  }
}

export function createMusic(onChange) {
  let ctx = null
  let master = null
  let musicBus = null
  let dryBus = null
  let wetBus = null
  let padFilter = null
  let padGain = null
  let padVoices = []
  let rainGain = null
  let rainFilter = null

  let enabled = false
  let ducked = false
  let sceneKey = 'ink'
  let stepIndex = 0
  let nextTime = 0
  let timer = null

  function makeReverb(ac) {
    const dur = 3.8
    const len = Math.floor(ac.sampleRate * dur)
    const ir = ac.createBuffer(2, len, ac.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch)
      let lp = 0
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.55)
        const white = Math.random() * 2 - 1
        // 부드러운 목재/석조 전시실 잔향을 위해 고음을 점진적으로 감쇠
        lp = lp * 0.72 + white * 0.28
        data[i] = lp * decay
      }
    }
    const conv = ac.createConvolver()
    conv.buffer = ir
    return conv
  }

  function makeRain(ac) {
    const buf = ac.createBuffer(2, ac.sampleRate * 8, ac.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch)
      let s = 0
      for (let i = 0; i < data.length; i++) {
        s = 0.94 * s + 0.12 * (Math.random() - 0.5)
        data[i] = s + 0.04 * (Math.random() - 0.5)
      }
      for (let j = 0; j < 650; j++) {
        const offset = Math.floor(Math.random() * (data.length - 1600))
        const freq = (750 + Math.random() * 3400) * 2 * Math.PI / ac.sampleRate
        for (let t = 0; t < 1600; t++) {
          data[offset + t] += 0.11 * Math.sin(freq * t) * Math.exp(-t / 240)
        }
      }
    }
    const src = ac.createBufferSource()
    src.buffer = buf
    src.loop = true
    return src
  }

  function boot() {
    if (ctx) return
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC()

    master = ctx.createGain()
    master.gain.value = 0

    // 따뜻한 마스터 톤 셰이핑 + 컴프레서
    const lowShelf = ctx.createBiquadFilter()
    lowShelf.type = 'lowshelf'
    lowShelf.frequency.value = 130
    lowShelf.gain.value = 2.2

    const highShelf = ctx.createBiquadFilter()
    highShelf.type = 'highshelf'
    highShelf.frequency.value = 5200
    highShelf.gain.value = -3.2

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 18
    comp.ratio.value = 3.5
    comp.attack.value = 0.02
    comp.release.value = 0.25

    master.connect(lowShelf).connect(highShelf).connect(comp).connect(ctx.destination)

    musicBus = ctx.createGain()
    musicBus.gain.value = 1
    musicBus.connect(master)

    dryBus = ctx.createGain()
    dryBus.gain.value = 0.62
    dryBus.connect(musicBus)

    const reverb = makeReverb(ctx)
    wetBus = ctx.createGain()
    wetBus.gain.value = 0.56
    reverb.connect(wetBus).connect(musicBus)

    // 리버브 입력 허브
    wetBus.input = reverb

    // 전시실별 연속 화성 패드 (5성부 스테레오 디튠)
    padFilter = ctx.createBiquadFilter()
    padFilter.type = 'lowpass'
    padFilter.frequency.value = SCENES[sceneKey].padCut
    padFilter.Q.value = 0.7

    padGain = ctx.createGain()
    padGain.gain.value = SCENES[sceneKey].padGain
    padFilter.connect(padGain)
    padGain.connect(dryBus)
    padGain.connect(reverb)

    // 느린 호흡 LFO로 패드에 자연스러운 숨결 부여
    const breath = ctx.createOscillator()
    const breathAmt = ctx.createGain()
    breath.frequency.value = 0.065
    breathAmt.gain.value = 140
    breath.connect(breathAmt).connect(padFilter.frequency)
    breath.start()

    const chord0 = SCENES[sceneKey].chords[0]
    padVoices = chord0.map((note, idx) => {
      const freq = midi(note)
      const pair = [-4.5, 4.5].map((det, k) => {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        const pan = ctx.createStereoPanner()
        osc.type = idx === 0 ? 'sine' : idx < 3 ? 'triangle' : 'sine'
        osc.frequency.value = freq
        osc.detune.value = det * (1 + idx * 0.25)
        g.gain.value = idx === 0 ? 0.22 : 0.115
        pan.pan.value = (k ? 1 : -1) * (0.18 + idx * 0.1)
        osc.connect(g).connect(pan).connect(padFilter)
        osc.start()
        return osc
      })
      return pair
    })

    // 전시실 맞춤 빗소리 베드
    const rainSrc = makeRain(ctx)
    rainFilter = ctx.createBiquadFilter()
    rainFilter.type = 'lowpass'
    rainFilter.frequency.value = SCENES[sceneKey].rainCut
    rainGain = ctx.createGain()
    rainGain.gain.value = SCENES[sceneKey].rainGain
    rainSrc.connect(rainFilter).connect(rainGain).connect(master)
    rainSrc.start()
  }

  function routeVoice(node, panVal = 0, wetAmt = 0.55) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = Math.max(-0.8, Math.min(0.8, panVal))
    node.connect(pan)
    pan.connect(dryBus)
    const send = ctx.createGain()
    send.gain.value = wetAmt
    pan.connect(send).connect(wetBus.input)
  }

  // 악기 1: 펠트 피아노 (따뜻한 업라이트 펠트 해머 질감)
  function feltPiano(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(Math.min(2200, freq * 4.2), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.45), t + dur)

    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.16, t + 0.016)
    g.gain.exponentialRampToValueAtTime(vel * 0.055, t + dur * 0.35)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const partials = [[1, 1.0, 'triangle'], [2, 0.28, 'sine'], [3, 0.07, 'sine']]
    partials.forEach(([mult, amp, type]) => {
      const o = ctx.createOscillator()
      const pg = ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq * mult, t)
      pg.gain.value = amp
      o.connect(pg).connect(lp)
      o.start(t)
      o.stop(t + dur + 0.05)
    })

    lp.connect(g)
    routeVoice(g, pan, 0.65)
  }

  // 악기 2: 명주실 발현 (가야금 / 동양 하프 질감)
  function silkPluck(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    const bp = ctx.createBiquadFilter()
    bp.type = 'lowpass'
    bp.frequency.setValueAtTime(Math.min(3400, freq * 6.5), t)
    bp.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), t + dur * 0.85)
    bp.Q.value = 1.6

    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.145, t + 0.008)
    g.gain.exponentialRampToValueAtTime(vel * 0.032, t + dur * 0.45)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'triangle'
    o2.type = 'sine'
    o1.frequency.setValueAtTime(freq * 1.004, t)
    o1.frequency.exponentialRampToValueAtTime(freq, t + 0.06)
    o2.frequency.setValueAtTime(freq * 2, t)

    // 여운 끝에 아주 미세한 농현(비브라토)
    const vib = ctx.createOscillator()
    const vg = ctx.createGain()
    vib.frequency.value = 4.2
    vg.gain.setValueAtTime(0, t)
    vg.gain.linearRampToValueAtTime(freq * 0.0045, t + 0.45)
    vib.connect(vg).connect(o1.frequency)
    vib.start(t)
    vib.stop(t + dur + 0.05)

    const g2 = ctx.createGain()
    g2.gain.value = 0.24
    o1.connect(bp)
    o2.connect(g2).connect(bp)
    bp.connect(g)
    routeVoice(g, pan, 0.72)
    o1.start(t); o2.start(t)
    o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05)
  }

  // 악기 3: 대금 / 숨결 플루트 (여백의 미, 부드러운 공기음 + 지연 비브라토)
  function bambooFlute(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.095, t + Math.min(0.45, dur * 0.35))
    g.gain.setValueAtTime(vel * 0.088, t + dur * 0.65)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(freq * 0.992, t)
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.16)

    const o2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    o2.type = 'triangle'
    o2.frequency.value = freq * 2
    g2.gain.value = 0.11

    const vib = ctx.createOscillator()
    const vg = ctx.createGain()
    vib.frequency.value = 4.6
    vg.gain.setValueAtTime(0, t)
    vg.gain.linearRampToValueAtTime(freq * 0.007, t + 0.55)
    vib.connect(vg).connect(o.frequency)

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = Math.min(2600, freq * 3.2)

    o.connect(lp)
    o2.connect(g2).connect(lp)
    lp.connect(g)
    routeVoice(g, pan, 0.78)
    o.start(t); o2.start(t); vib.start(t)
    o.stop(t + dur + 0.06); o2.stop(t + dur + 0.06); vib.stop(t + dur + 0.06)
  }

  // 악기 4: 따뜻한 첼로 / 두둑풍 리드 (중저음의 노래하는 선율)
  function warmCello(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.11, t + Math.min(0.38, dur * 0.3))
    g.gain.setValueAtTime(vel * 0.095, t + dur * 0.7)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'sawtooth'
    o2.type = 'triangle'
    o1.frequency.setValueAtTime(freq, t)
    o2.frequency.setValueAtTime(freq * 0.5, t)

    const g1 = ctx.createGain(); g1.gain.value = 0.42
    const g2 = ctx.createGain(); g2.gain.value = 0.55

    const formant = ctx.createBiquadFilter()
    formant.type = 'lowpass'
    formant.frequency.setValueAtTime(Math.min(1100, freq * 2.4), t)
    formant.Q.value = 1.4

    const vib = ctx.createOscillator()
    const vg = ctx.createGain()
    vib.frequency.value = 4.9
    vg.gain.setValueAtTime(0, t)
    vg.gain.linearRampToValueAtTime(freq * 0.0055, t + 0.4)
    vib.connect(vg).connect(o1.frequency)

    o1.connect(g1).connect(formant)
    o2.connect(g2).connect(formant)
    formant.connect(g)
    routeVoice(g, pan, 0.7)
    o1.start(t); o2.start(t); vib.start(t)
    o1.stop(t + dur + 0.06); o2.stop(t + dur + 0.06); vib.stop(t + dur + 0.06)
  }

  // 악기 5: 광야의 우드 / 나일론 어쿠스틱 발현
  function oudPluck(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    const body = ctx.createBiquadFilter()
    body.type = 'bandpass'
    body.frequency.value = Math.max(380, Math.min(1300, freq * 1.9))
    body.Q.value = 1.1

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(Math.min(2600, freq * 5), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(340, freq * 1.5), t + dur)

    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.14, t + 0.007)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.setValueAtTime(freq, t)
    const o2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    o2.type = 'sawtooth'
    o2.frequency.value = freq
    g2.gain.value = 0.16

    o.connect(lp)
    o2.connect(g2).connect(body).connect(lp)
    lp.connect(g)
    routeVoice(g, pan, 0.58)
    o.start(t); o2.start(t)
    o.stop(t + dur + 0.04); o2.stop(t + dur + 0.04)
  }

  // 악기 6: 천상의 하프 (빛의 계단 · 맑은 상행 아르페지오)
  function harpNote(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.115, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    const g2 = ctx.createGain()
    o1.type = 'sine'
    o2.type = 'triangle'
    o1.frequency.value = freq
    o2.frequency.value = freq * 2
    g2.gain.value = 0.22

    o1.connect(g)
    o2.connect(g2).connect(g)
    routeVoice(g, pan, 0.82)
    o1.start(t); o2.start(t)
    o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05)
  }

  // 악기 7: 지하 성소의 깊은 공명 차임
  function sanctuaryChime(freq, t, dur, vel, pan) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vel * 0.13, t + 0.03)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)

    const ratios = [[1, 0.8], [2, 0.28], [3, 0.08]]
    ratios.forEach(([r, amp]) => {
      const o = ctx.createOscillator()
      const pg = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = freq * r
      pg.gain.value = amp
      o.connect(pg).connect(g)
      o.start(t)
      o.stop(t + dur + 0.08)
    })
    routeVoice(g, pan, 0.9)
  }

  const voices = { feltPiano, silkPluck, bambooFlute, warmCello, oudPluck, harpNote, sanctuaryChime }

  function updatePadChord(barIdx, glide = 1.6) {
    if (!ctx || !padVoices.length) return
    const sc = SCENES[sceneKey]
    const chord = sc.chords[barIdx % sc.chords.length]
    const now = ctx.currentTime
    padVoices.forEach((pair, i) => {
      const f = midi(chord[i % chord.length])
      pair.forEach(o => o.frequency.setTargetAtTime(f, now, glide))
    })
  }

  function scheduleStep(t) {
    const sc = SCENES[sceneKey]
    const idx = stepIndex % sc.lead.length
    const bar = Math.floor(idx / 8)
    const beatInBar = idx % 8
    const stepSec = sc.stepMs / 1000

    // 마디가 바뀔 때마다 패드 화음을 부드럽게 전이
    if (beatInBar === 0) updatePadChord(bar, 1.35)

    // 아주 미세한 휴먼 타이밍 & 다이내믹 변화
    const humanT = t + (Math.random() - 0.5) * 0.018
    const dyn = 0.86 + Math.random() * 0.22

    // 주선율
    const leadNote = sc.lead[idx]
    if (leadNote != null) {
      const fn = voices[sc.voice] || feltPiano
      const dur = sc.voice === 'sanctuaryChime' ? 4.8 : sc.voice === 'warmCello' ? stepSec * 2.6 : stepSec * 2.8
      fn(midi(leadNote), humanT, dur, dyn, -0.16 + (idx % 4) * 0.1)
    }

    // 대선율 / 반주 아르페지오
    const counterNote = sc.counter[idx]
    if (counterNote != null) {
      const fn = voices[sc.counterVoice] || harpNote
      const dur = sc.counterVoice === 'bambooFlute' ? stepSec * 3.1 : stepSec * 2.2
      fn(midi(counterNote), humanT + 0.025, dur, dyn * 0.72, 0.22 - (idx % 3) * 0.15)
    } else if (beatInBar % 2 === 0 && sc.arp?.length) {
      // 빈 박자에는 해당 마디의 코드톤을 여리게 짚어 빗방울처럼 공간감을 채움
      const chord = sc.chords[bar % sc.chords.length]
      const pick = chord[sc.arp[(idx / 2 | 0) % sc.arp.length] % chord.length]
      const arpVoice = sc.voice === 'silkPluck' ? silkPluck : sc.voice === 'warmCello' ? oudPluck : feltPiano
      arpVoice(midi(pick + (sceneKey === 'light' ? 12 : 0)), humanT, stepSec * 2.2, dyn * 0.42, (beatInBar - 3) * 0.14)
    }

    stepIndex = (stepIndex + 1) % 32
  }

  function tick() {
    if (!ctx || !enabled || document.hidden) return
    const lookahead = 0.35
    if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.08
    while (nextTime < ctx.currentTime + lookahead) {
      scheduleStep(nextTime)
      nextTime += SCENES[sceneKey].stepMs / 1000
    }
  }

  function applySceneTone(glide = 1.9) {
    if (!ctx) return
    const sc = SCENES[sceneKey]
    const now = ctx.currentTime
    padFilter.frequency.setTargetAtTime(sc.padCut, now, glide)
    padGain.gain.setTargetAtTime(sc.padGain, now, glide)
    rainGain.gain.setTargetAtTime(sc.rainGain, now, glide)
    rainFilter.frequency.setTargetAtTime(sc.rainCut, now, glide)
    updatePadChord(Math.floor(stepIndex / 8), glide)
  }

  function applyVolume() {
    if (!ctx) return
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(enabled ? 0.88 : 0, now, enabled ? 1.1 : 0.3)
    musicBus.gain.setTargetAtTime(ducked ? 0.62 : 1, now, 0.45)
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !enabled) return
    if (document.hidden) {
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.15)
    } else {
      nextTime = ctx.currentTime + 0.12
      master.gain.setTargetAtTime(0.88, ctx.currentTime, 0.8)
    }
  })

  async function setEnabled(on) {
    enabled = !!on
    if (enabled) {
      boot()
      try { await ctx.resume() } catch { enabled = false; onChange?.(api); return false }
      applySceneTone(0.6)
      nextTime = ctx.currentTime + 0.12
      clearInterval(timer)
      timer = setInterval(tick, 180)
      tick()
    } else {
      clearInterval(timer)
      timer = null
    }
    applyVolume()
    onChange?.(api)
    return enabled
  }

  function setScene(key) {
    if (!SCENES[key] || key === sceneKey) return
    sceneKey = key
    stepIndex = 0
    if (ctx) {
      applySceneTone(1.85)
      if (enabled) nextTime = ctx.currentTime + 0.25
    }
    onChange?.(api)
  }

  function setDucked(v) {
    if (ducked === !!v) return
    ducked = !!v
    applyVolume()
  }

  function dispose() {
    clearInterval(timer)
    timer = null
    enabled = false
    if (ctx) { ctx.close().catch(() => {}); ctx = null }
  }

  const api = {
    setEnabled,
    toggle: () => setEnabled(!enabled),
    setScene,
    setDucked,
    dispose,
    get on() { return enabled },
    get scene() { return sceneKey },
    get title() { return SCENES[sceneKey].name }
  }
  return api
}
