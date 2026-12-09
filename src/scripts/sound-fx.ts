const STORAGE_KEY = 'ch-sound-muted'

let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || !isSoundEnabled()) {
    return null
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext

  if (!AudioCtx) return null

  try {
    if (!sharedCtx) {
      sharedCtx = new AudioCtx()
    }
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume()
    }
    return sharedCtx
  } catch {
    return null
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== 'true'
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled: boolean): boolean {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(!enabled))
    } catch {
      // Ignore storage errors in restricted contexts
    }
    window.dispatchEvent(
      new CustomEvent('ch:sound-change', { detail: { enabled } }),
    )
  }
  return enabled
}

export function toggleSoundEnabled(): boolean {
  const next = setSoundEnabled(!isSoundEnabled())
  if (next) {
    playUiTick()
  }
  return next
}

export function playUiTick(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(860, now)
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.035)

  gain.gain.setValueAtTime(0.035, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.045)
}

export function playRollClick(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(420, now)
  osc.frequency.exponentialRampToValueAtTime(145, now + 0.065)

  gain.gain.setValueAtTime(0.055, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.08)
}

export function playNat20Chime(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [587.33, 880.0, 1174.66] // D5, A5, D6

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.04
    const osc = ctx.createOscillator()
    const shimmer = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)

    shimmer.type = 'triangle'
    shimmer.frequency.setValueAtTime(freq * 2, start)

    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(0.065, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65)

    const shimmerGain = ctx.createGain()
    shimmerGain.gain.setValueAtTime(0.018, start)
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35)

    osc.connect(gain)
    shimmer.connect(shimmerGain)
    shimmerGain.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    shimmer.start(start)
    osc.stop(start + 0.68)
    shimmer.stop(start + 0.38)
  })
}

export function playNat1Thud(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(196, now)
  osc.frequency.exponentialRampToValueAtTime(86, now + 0.28)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(440, now)
  filter.frequency.exponentialRampToValueAtTime(140, now + 0.28)

  gain.gain.setValueAtTime(0.065, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.32)
}
