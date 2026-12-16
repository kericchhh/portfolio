const clickSeconds = 0.025
export const mutedKey = 'sound-muted'

const cues = {
  click: { rate: 1, frequency: 2200, volume: 0.12 },
  confirm: { rate: 1.25, frequency: 2750, volume: 0.12 },
  miss: { rate: 0.6, frequency: 900, volume: 0.16 },
  copy: { rate: 1.7, frequency: 3800, volume: 0.12 },
  expand: { rate: 0.35, frequency: 420, volume: 0.3 },
  collapse: { rate: 0.22, frequency: 240, volume: 0.42 },
} as const

export type Cue = keyof typeof cues

let emit: ((cue: Cue) => void) | undefined

type Setting = Readonly<{
  isEnabled: () => boolean
  set: (enabled: boolean) => void
}>

let setting: Setting | undefined

export function controlSound(enabled?: boolean): string {
  if (!setting) return 'sound unavailable'
  if (enabled !== undefined) setting.set(enabled)
  return setting.isEnabled() ? 'sound on' : 'sound off'
}

export function playCue(cue: Cue): void {
  emit?.(cue)
}

function createPlayer(): (cue: Cue) => Promise<void> {
  const context = new AudioContext()
  const length = Math.ceil(context.sampleRate * clickSeconds)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < length; index += 1) {
    const decay = (1 - index / length) ** 6
    samples[index] = (Math.random() * 2 - 1) * decay
  }

  return async (cue) => {
    if (context.state !== 'running') await context.resume()
    const { rate, frequency, volume } = cues[cue]
    const source = new AudioBufferSourceNode(context, {
      buffer,
      playbackRate: rate,
    })
    const filter = new BiquadFilterNode(context, {
      type: 'bandpass',
      frequency,
      Q: 1.2,
    })
    const gain = new GainNode(context, { gain: volume })
    source.connect(filter).connect(gain).connect(context.destination)
    source.start()
  }
}

function storeMuted(muted: boolean): void {
  try {
    sessionStorage.setItem(mutedKey, String(muted))
  } catch {
    return
  }
}

function bindClicks(): void {
  let hasCue = false
  const play = emit
  emit = (cue) => {
    hasCue = true
    play?.(cue)
  }
  document.addEventListener(
    'click',
    () => {
      hasCue = false
    },
    { capture: true },
  )
  document.addEventListener('click', ({ target }) => {
    if (hasCue || !(target instanceof Element)) return
    const control = target.closest('a[href], button')
    if (control && !control.matches('[data-copy]')) playCue('click')
  })
}

export function initSound(toggle: HTMLButtonElement): void {
  const isEnabled = () => toggle.ariaPressed === 'true'
  let play: ((cue: Cue) => Promise<void>) | undefined

  const setEnabled = (enabled: boolean) => {
    toggle.ariaPressed = String(enabled)
    toggle.textContent = enabled ? 'snd:on' : 'snd:off'
  }
  if (typeof AudioContext === 'undefined') {
    toggle.disabled = true
    return
  }
  const set = (enabled: boolean) => {
    setEnabled(enabled)
    storeMuted(!enabled)
  }
  setting = { isEnabled, set }
  toggle.addEventListener('click', () => {
    set(!isEnabled())
  })
  emit = (cue) => {
    if (!isEnabled()) return
    try {
      play ??= createPlayer()
      play(cue).catch(() => {
        setEnabled(false)
      })
    } catch {
      setEnabled(false)
    }
  }
  bindClicks()
}
