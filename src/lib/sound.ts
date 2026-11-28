// All sound is made here from oscillators and noise, so there are no audio files to download.
// Nothing plays until the visitor enters the site, which is also what browsers require.

const KEY = 'kh-muted'

let context: AudioContext | null = null
let master: GainNode | null = null
let wind: { gain: GainNode; filter: BiquadFilterNode } | null = null

export const sound = {
  muted: typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1',
}

const listeners = new Set<() => void>()
export function watchSound(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export const isMuted = () => sound.muted

function noiseBuffer(audio: AudioContext, seconds: number) {
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate)
  const data = buffer.getChannelData(0)
  // Each sample leans on the last, which takes the hiss out and leaves a soft rush.
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04
    data[i] = last * 6
  }
  return buffer
}

/** Starts the wind and the low hum under it. Call from a click or key press. */
export function startSound() {
  if (context) return
  const Audio = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Audio) return
  context = new Audio()
  master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)

  const source = context.createBufferSource()
  source.buffer = noiseBuffer(context, 4)
  source.loop = true
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 320
  filter.Q.value = 0.6
  const gain = context.createGain()
  gain.gain.value = 0.16
  source.connect(filter).connect(gain).connect(master)
  source.start()
  wind = { gain, filter }

  // The hum: two notes a hair apart, which beat slowly against each other.
  const hum = context.createGain()
  hum.gain.value = 0.05
  hum.connect(master)
  for (const frequency of [55, 55.5, 82.6]) {
    const oscillator = context.createOscillator()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    oscillator.connect(hum)
    oscillator.start()
  }

  applyMute()
}

function applyMute() {
  if (!context || !master) return
  master.gain.setTargetAtTime(sound.muted ? 0 : 0.9, context.currentTime, 0.25)
  if (!sound.muted && context.state === 'suspended') void context.resume()
}

export function setMuted(muted: boolean) {
  sound.muted = muted
  try {
    localStorage.setItem(KEY, muted ? '1' : '0')
  } catch {
    // Private browsing: the choice just isn't remembered.
  }
  applyMute()
  listeners.forEach((listener) => listener())
}

/** The wind rises with the camera's speed, which is what makes a flight sound like one. */
export function setTravel(travel: number) {
  if (!context || !wind) return
  const now = context.currentTime
  wind.gain.gain.setTargetAtTime(0.16 + travel * 0.75, now, 0.12)
  wind.filter.frequency.setTargetAtTime(320 + travel * 1500, now, 0.12)
}

function tone(frequency: number, to: number, seconds: number, volume: number, type: OscillatorType = 'sine', delay = 0) {
  if (!context || !master || sound.muted) return
  const start = context.currentTime + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds)
  oscillator.connect(gain).connect(master)
  oscillator.start(start)
  oscillator.stop(start + seconds + 0.05)
}

export type Cue = 'enter' | 'arrive' | 'capture' | 'block' | 'pass' | 'breach'

export function cue(name: Cue) {
  switch (name) {
    case 'enter':
      tone(110, 220, 1.4, 0.16)
      tone(220, 440, 1.6, 0.08, 'sine', 0.15)
      break
    case 'arrive':
      tone(660, 640, 0.5, 0.045)
      break
    case 'capture':
      tone(520, 540, 0.1, 0.11, 'triangle')
      tone(780, 800, 0.22, 0.11, 'triangle', 0.09)
      break
    case 'block':
      tone(190, 60, 0.22, 0.2, 'square')
      break
    case 'pass':
      tone(1200, 1150, 0.07, 0.03)
      break
    case 'breach':
      tone(90, 28, 1.3, 0.4, 'sawtooth')
      tone(60, 30, 1.6, 0.35, 'sine', 0.05)
      break
  }
}
