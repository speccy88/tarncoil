import {fieldAudio} from './field-audio.js'
import {createMusic} from './music.js'
import {themeFor,sceneFor,shelterScene} from './themes.js'
// The score, ambience and short foley sounds are synthesized locally. Each sound
// has one shared PCM buffer. Playback uses the browser's audio clock, including
// while the game is waiting on a menu or compiling graphics pipelines.
const SR = 24000, tau = 2 * Math.PI
const rnd = (a, b) => a + Math.random() * (b - a)
const unit = n => Math.min(1, Math.max(0, Number(n) || 0))
const pitch = semitones => 2 ** (semitones / 12)
const sin = Math.sin
const cache = new Map()
let ac, master, score, fx, air, shadow, nightFx, timer, sleepTimer
let soundOn = true, musicOn = true, paused = false, unlocked = false
let sheltered=false, nextHull=0
let region = -1, darkness = 0, danger = 0
let nextWhisper=0, nextEmber=0, nextPulse=0, music, style='adaptive', volume=1
let contextState={}
const last = new Map()

// Spread the expensive textures across short tasks. An immediate sound cue
// can finish its pending buffer on demand without restarting the generator.
function pcm(id, length, generator, channels = 1, budget = Infinity) {
  let task = cache.get(id)
  if (!task) {
    const buffer = ac.createBuffer(channels, Math.ceil(SR * length), SR)
    task = {buffer, channel: 0, offset: 0, sample: generator()}
    cache.set(id, task)
  }
  while (task.channel < channels) {
    const write = task.buffer.getChannelData(task.channel)
    const end = Math.min(task.offset + budget, write.length)
    for (let i = task.offset; i < end; i++) write[i] = task.sample(i / SR)
    budget -= end - task.offset
    task.offset = end
    if (end < write.length) return null
    task.channel++
    task.offset = 0
    task.sample = task.channel < channels ? generator() : null
  }
  return task.buffer
}

function prepare(context) {
  const tasks = [
    ...music.tasks.slice(0,6),
    () => (air = ambience(false)),
    () => (shadow = ambience(true)),
    ...music.tasks.slice(6),
    () => keyBuffer(false, 8192),
    () => keyBuffer(true, 8192),
    ...Object.keys(sounds).map(id => () => effectBuffer(id, 4096))
  ]
  function run() {
    if (context !== ac || context.state === 'closed') return
    const ready = tasks[0]()
    if (ready) {
      tasks.shift()
      if (ready === air || ready === shadow) mixAmbience()
    }
    if (tasks.length) setTimeout(run, 9)
  }
  setTimeout(run, 10)
}

function gain(dest, level) {
  const node = ac.createGain()
  node.gain.value = level
  node.connect(dest)
  return node
}

function smooth(node, to, time = .04) {
  if (node) node.gain.setTargetAtTime(to, ac.currentTime, time)
}

// A pair of filtered recirculating reflections, for the foley and
// environmental effects. Low feedback keeps repeated effects from accumulating.
function reflections(source, delay, pan) {
  const echo = ac.createDelay(1), filter = ac.createBiquadFilter()
  echo.delayTime.value = delay
  filter.type = 'lowpass'
  filter.frequency.value = 1750
  filter.Q.value = -.7
  source.connect(echo)
  echo.connect(filter)
  filter.connect(gain(echo, .34))
  const mix = gain(master, .18)
  if (ac.createStereoPanner) {
    const stereo = ac.createStereoPanner()
    stereo.pan.value = pan
    filter.connect(stereo)
    stereo.connect(mix)
  } else filter.connect(mix)
}

function voice(buffer, dest, when, level, rate = 1, pan = 0) {
  const src = ac.createBufferSource(), vol = gain(dest, level)
  src.buffer = buffer
  src.playbackRate.value = rate
  if (pan && ac.createStereoPanner) {
    const stereo = ac.createStereoPanner()
    stereo.pan.value = pan
    src.connect(stereo)
    stereo.connect(vol)
  } else src.connect(vol)
  src.start(when)
}

// Both channels of the drone agree on the fundamental, so a phone playing
// mono still carries the warning. Slightly displaced overtones move in stereo.
function duskDrone() {
  const side=rnd(-1,1)
  return t => {
    const f = tau * 55 * t + .37 * sin(.93*t)
    const swell = .75 + .16*sin(tau*.23*t + side) + .08*sin(3.85*t)
    return swell * (.28*sin(f) + .21*sin(f*2 + side*.45) +
      .13*sin(f*2.016 + 2.9*side) + .095*sin(f*3.01 + .9*sin(t*1.7)) +
      .065*sin(f*4.24 + .17*sin(t*7 + side)))
  }
}

function breeze() {
  let low = 0, high = 0, gust = 0
  return () => {
    const w = rnd(-1, 1)
    high += .042 * (w - high)
    low += .011 * (high - low)
    gust += .00035 * (w - gust)
    return (high-low)*2.8*(.77+.2*Math.tanh(55*gust))
  }
}

function ambience(night) {
  const duration = night ? 8.67 : 6.1
  const buffer = pcm(night ? 'darkness' : 'wind', duration, night ? duskDrone : breeze, 2, 8192)
  if (!buffer) return null
  // Blend the tail into the attack to avoid regular gaps between loop passes.
  const overlap = Math.floor(.07 * SR)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let j = 0; j < overlap; j++) {
      const angle = j / overlap * Math.PI / 2
      data[j] = data[j] * sin(angle) + data[data.length - overlap + j] * Math.cos(angle)
    }
  }
  const node = gain(master, 0), src = ac.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.loopEnd = duration - overlap / SR
  src.connect(node)
  src.start()
  return {node,src}
}

function mixAmbience() {
  if (!ac) return
  const indoor = [4, 7, 9, 11, 15, 18, 19].includes(region)
  const cover = sheltered ? .18 : contextState.submerged ? .38 : contextState.inPipe ? .55 : 1
  const night = sheltered || region === -1 ? 0 : darkness
  smooth(air?.node, cover * (.043 - .024 * night) * (indoor ? .64 : 1), .6)
  smooth(shadow?.node, cover * .192 * night ** 1.24, night ? .7 : .17)
  smooth(nightFx, night ? 1 : 0, night ? .17 : .12)
  if(shadow) {
    // Let the bass slide into the local key when passing through a gate.
    const root=themeFor(sceneFor({region,subregionId:contextState.subregionId})).root
    const rate=pitch(root-45)
    if(shadow.rate!==rate) {
      shadow.src.playbackRate.setTargetAtTime(rate,ac.currentTime,.87)
      shadow.rate=rate
    }
  }
}

function keyBuffer(bell, budget) {
  const hz = bell ? 523.25 : 261.625
  return pcm(bell ? 'glass' : 'felt', 3.6, () => t => {
    const p = tau * hz * t
    const transient = .055 * rnd(-1,1) * Math.exp(-100 * t)
    const body = .66 * sin(p) * Math.exp(-(bell ? 1.75 : 2.2) * t)
    const harmonics = bell
      ? .18 * sin(p * 2.72) * Math.exp(-4 * t) + .15 * sin(p * 1.003) * Math.exp(-2.4 * t)
      : .26 * sin(p * 2.003) * Math.exp(-5 * t) + .08 * sin(3.008 * p) * Math.exp(-9 * t)
    return (body + harmonics + transient) * Math.min(1, t * 175, (3.6 - t) * 18)
  }, 1, budget)
}

function pluck(midi, when, volume, bell = false, dest = score, pan = 0) {
  voice(keyBuffer(bell), dest, when, volume, pitch(midi - (bell ? 72 : 60)), pan)
}

// Build a short, band-limited noise burst with a shaped attack and decay.
function hiss(start, amount, decay, bandwidth, attack = .005) {
  let smooth = 0, base = 0
  return t => {
    t -= start
    if (t < 0) return 0
    smooth += (rnd(-1,1) - smooth) * bandwidth
    base += (smooth - base) * bandwidth * .19
    return amount * (smooth - base) * Math.min(1,t / attack) * Math.exp(-t / decay)
  }
}
function bend(start, amount, from, to, decay, attack = .005) {
  return t => {
    t -= start
    if (t < 0) return 0
    const sweep = decay * .6
    const cycles = to * t + (from - to) * sweep * (1 - Math.exp(-t / sweep))
    return amount * sin(tau * cycles) * Math.min(1, t / attack) * Math.exp(-t / decay)
  }
}

// Length, level, minimum repetition interval, partials.
const sounds = {
  select: [.18,.077,.062, () => [bend(0,.56,512,415,.03), hiss(0,.22,.019,.55)]],
  jump: [.32,.087,.09, () => [hiss(0,.97,.066,.23,.017), bend(0,.38,122,287,.059,.011)]],
  land: [.24,.126,.1, () => [hiss(0,.93,.046,.35), bend(0,.59,127,60,.042), hiss(.03,.48,.035,.65)]],
  eat: [.36,.109,.055, () => [bend(0,.62,369,615,.047), bend(.058,.41,595,827,.05), hiss(0,.16,.037,.41)]],
  bite: [.63,.193,.25, () => [bend(0,.52,213,55,.13), hiss(0,1.35,.105,.32), hiss(.076,.76,.086,.67), bend(.07,.23,119,47,.13)]],
  warn: [1.22,.133,.9, () => [bend(0,.4,139,62,.37,.082), bend(.08,.21,254,129,.27,.1), hiss(.04,.92,.21,.072,.063)]],
  splash: [.91,.158,.11, () => [hiss(0,1.4,.17,.27,.02), hiss(.08,.47,.157,.68), bend(.025,.26,155,328,.065), bend(.16,.12,371,692,.06)]],
  throw: [.35,.14,.08, () => [hiss(0,1.06,.07,.24,.044), bend(0,.23,280,74,.075,.027)]],
  // The shattering tail sits behind the hit transient, not over the throw.
  defeat: [.86,.145,.115, () => [bend(.023,.74,153,54,.134),hiss(.037,.88,.127,.18),
    bend(.065,.31,721,532,.14),bend(.137,.25,1043,827,.14),hiss(.21,.32,.18,.43,.06)]],
  hit: [.52,.17,.05, () => [bend(0,.61,208,96,.051), bend(.006,.23,837,746,.074), hiss(0,1.2,.051,.58)]],
  seal: [1.48,.18,.75, () => [bend(0,.4,77,38,.64,.075),hiss(0,1,.6,.08,.04),hiss(.64,.9,.12,.21),bend(.66,.73,132,49,.14),hiss(.9,1.1,.1,.42),bend(.91,.44,230,57,.15)]],
  gate: [1.6,.148,.4, () => [hiss(0,1,.42,.081,.11), bend(0,.39,75,49,.38,.075), hiss(.42,.8,.1,.26), bend(.42,.48,161,69,.13), bend(.43,.16,551,535,.24)]],
  death: [2.9,.15,.6, () => [bend(0,.37,162,71,.68,.05), bend(0,.34,198,67,.78,.14), hiss(.04,.61,.44,.083,.15)]],
  // A pair of distant, almost familiar calls. The second bends flat.
  dusk: [3.8,.144,2, () => [bend(0,.37,291,292,.56,.08),bend(0,.12,582,585,.37,.065),
    bend(.52,.33,432,403,.81,.12),bend(.53,.085,865,810,.68,.17),bend(.72,.21,128,73,.93,.41)]],
  whisper: [2.1,.105,1, () => [hiss(0,.55,.23,.36,.12),hiss(.055,1.12,.24,.109,.14),
    bend(.08,.12,417,268,.32,.08),hiss(.42,.8,.22,.51,.06),hiss(.52,1.21,.41,.155,.12),
    bend(.51,.13,303,219,.53,.13),bend(.56,.072,631,435,.43,.19),hiss(1.01,.34,.26,.6,.085)]],
  // A lamplight crackle in the cabin, deliberately much quieter than footsteps.
  ember: [.32,.032,.1, () => [hiss(0,.78,.022,.48),bend(.006,.35,430,129,.018),
    hiss(.083,.45,.033,.22),hiss(.142,.28,.024,.69)]],
  coin: [.49,.08,.06, () => [bend(0,.44,1139,1217,.068),bend(.063,.36,1605,1628,.11),
    bend(.069,.1,3240,3256,.084)]],
  hull: [4.9,.112,7, () => [hiss(0,1.1,1.4,.015,.55),bend(.07,.52,83,51,1.04,.33),
    bend(.13,.29,166,123,.89,.19),bend(.33,.12,379,351,1.3,.37),hiss(1.14,.86,.44,.023,.05)]],
  pulse: [.55,.115,.35, () => [bend(0,.55,93,55,.084,.012), bend(.155,.35,86,53,.07,.01)]]
}

function effectBuffer(id, budget) {
  const [length, , , make] = sounds[id]
  return pcm(id, length, () => {
    const layers = make()
    return t => {
      let sum = 0
      for (const fn of layers) sum += fn(t)
      return sum * Math.min(1, (length - t) * 65)
    }
  }, 1, budget)
}

function effect(id, when, force = 1, pan = 0) {
  const speed = id === 'whisper' || id === 'ember' ? rnd(.72,1.16) : rnd(.954,1.048)
  const dest = id === 'whisper' ? nightFx : fx
  voice(effectBuffer(id), dest, when, sounds[id][1] * force, speed, pan)
}

const cues = {
  confirm: [0,7],
  purchase: [0,7,12,16],
  shelter: [0,7,14,19],
  win: [0,7,12,14,16,19,24]
}

function play(id) {
  if (!ac || !soundOn || paused || ac.state === 'closed') return
  const at = ac.currentTime
  const info = Object.hasOwn(sounds, id) ? sounds[id] : null
  if (!info && !Object.hasOwn(cues, id)) return
  if (at - (last.get(id) ?? -10) < (info ? info[2] : .16)) return
  last.set(id, at)
  if (info) effect(id, at)
  else {
    const root = themeFor(sceneFor({region,sheltered,subregionId:contextState.subregionId})).root + 12
    cues[id].forEach((n,i) => pluck(root + n, at + i * (id === 'confirm' ? .088 : .25),
      .106 - i * .007, i > 2, fx, i % 2 ? .25 : -.25))
  }
}

function tick() {
  if (!soundOn || paused || !ac || ac.state !== 'running') return
  const now = ac.currentTime
  if(musicOn)music.tick({region,sheltered,darkness,danger,...contextState})
  if(region===-1)return
  if(sheltered){
    if(now>nextEmber){
      effect('ember',now,rnd(.57,.92),rnd(-.42,.42))
      nextEmber=now+rnd(1.2,4.7)
    }
    return
  }
  if(darkness>.13 && danger<.3 && now>nextWhisper && cache.get('whisper')?.channel===1){
    const side=rnd(.59,.89)*(Math.random()<.5?-1:1)
    effect('whisper',now,.35+.76*darkness,side)
    if(darkness>.55)effect('whisper',now+rnd(.79,1.67),.42,-side)
    nextWhisper=now+rnd(7.1,13.4)*(1-.63*darkness)
  }
  if(darkness<.55&&now>nextHull&&cache.get('hull')?.channel===1){
    const pan=rnd(-.87,.87)
    effect('hull',now,rnd(.51,.84),pan)
    effect('hull',now+1.81,.19,-pan*.65)
    nextHull=now+rnd(16,39)
  }
  const alarm=Math.max(danger,unit((darkness-.44)/.56))
  if (alarm > .18 && now > nextPulse) {
    effect('pulse', now, alarm)
    nextPulse = now + 1.32 - .68 * alarm
  }
}

function refresh() {
  if (!ac || ac.state === 'closed') return
  clearTimeout(sleepTimer)
  clearInterval(timer)
  timer = null
  const audible = soundOn && !paused
  smooth(master, audible ? .84 : 0, audible ? .062 : .021)
  smooth(score, musicOn ? volume : 0, .095)
  if (audible) {
    if (ac.state !== 'running') ac.resume().catch(() => {})
    timer = setInterval(tick, 96)
    tick()
  } else {
    sleepTimer = setTimeout(() => {
      if (ac && ac.state === 'running' && (!soundOn || paused)) ac.suspend().catch(() => {})
    }, 160)
  }
}

function start() {
  unlocked = true
  paused = false
  if (!soundOn) return
  if (ac && ac.state !== 'closed') {
    if (ac.state !== 'running' || !timer) refresh()
    return
  }
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Context) return
  try {
    ac = new Context()
    cache.clear()
    last.clear()
    nextWhisper = nextEmber = nextPulse = nextHull = 0
    if (ac.state !== 'running') ac.resume().catch(() => {})
    master = gain(ac.destination, 0)
    score = gain(master, musicOn ? volume : 0)
    fx = gain(master, 1)
    nightFx = gain(fx, 0)
    const room = ac.createGain()
    music=createMusic(ac,score,pcm)
    music.setStyle(style)
    fx.connect(gain(room, .36))
    reflections(room, .357, -.72)
    reflections(room, .528, .73)
    air = shadow = null
    mixAmbience()
    prepare(ac)
    refresh()
  } catch {
    if (ac) ac.close().catch(() => {})
    ac = master = score = fx = air = shadow = nightFx = null
  }
}

function update(area, intensity, threat, den=false, flags={}) {
  const inside=den&&!sheltered
  const coverChanged=den!==sheltered||flags.subregionId!==contextState.subregionId||flags.submerged!==contextState.submerged||flags.inPipe!==contextState.inPipe
  contextState=flags
  sheltered=den
  const next = Number.isInteger(area) && area >= -1 && area + 1 < shelterScene ? area : -1
  const changed = next !== region
  if (changed) {
    if(region===-1&&ac)nextHull=ac.currentTime+rnd(4.6,9.2)
    region = next
  }
  const amount = region===-1 ? 0 : unit(intensity)
  if (changed || coverChanged || Math.abs(amount-darkness)>=.002 || (!amount && darkness)) {
    darkness = amount
    mixAmbience()
  }
  if(inside && musicOn && soundOn && !paused && ac?.state==='running'){
    // Fern's double signal returns in tune when the doorway closes.
    const root=themeFor(shelterScene).root+12
    pluck(root,ac.currentTime,.065,false,score,-.13)
    pluck(root+7,ac.currentTime+.52,.058,false,score,.13)
  }
  danger = den ? 0 : unit(threat)
}

function set(sound, enabled, nextStyle=style, level=volume) {
  const oldSound = soundOn, oldMusic = musicOn
  soundOn = !!sound
  musicOn = !!enabled
  const oldVolume=volume
  volume=Math.max(.1,Math.min(1.4,Number(level)||1))
  style=['adaptive','ambient','lofi'].includes(nextStyle)?nextStyle:'adaptive'
  music?.setStyle(style)
  if(oldMusic&&!musicOn)music?.fade()
  if ((oldMusic !== musicOn || oldVolume!==volume) && ac) smooth(score, musicOn ? volume : 0, .095)
  if (oldSound !== soundOn && ac) refresh()
  else if (unlocked && !ac && soundOn && !paused) start()
}
function suspend() { paused = true; refresh() }
function resume() { paused = false; refresh() }

export default { start, set, update, play, suspend, resume }

export function field(g){if(soundOn&&!paused&&ac?.state==='running'&&fx&&!g.scene)fieldAudio(ac,fx,g)}
