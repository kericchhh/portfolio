const clickSeconds = 0.025
const minute = 60_000

function createClick(): () => Promise<void> {
  const context = new AudioContext()
  const length = Math.ceil(context.sampleRate * clickSeconds)
  const buffer = context.createBuffer(1, length, context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let index = 0; index < length; index += 1) {
    const decay = (1 - index / length) ** 6
    samples[index] = (Math.random() * 2 - 1) * decay
  }
  const filter = new BiquadFilterNode(context, {
    type: 'bandpass',
    frequency: 2200,
    Q: 1.2,
  })
  const gain = new GainNode(context, { gain: 0.12 })
  filter.connect(gain).connect(context.destination)

  return async () => {
    if (context.state !== 'running') await context.resume()
    const source = new AudioBufferSourceNode(context, { buffer })
    source.connect(filter)
    source.start()
  }
}

function initSound(toggle: HTMLButtonElement): void {
  let enabled = false
  let play: (() => Promise<void>) | undefined

  const setEnabled = (next: boolean) => {
    enabled = next
    toggle.ariaPressed = String(enabled)
    toggle.textContent = enabled ? 'snd:on' : 'snd:off'
  }
  toggle.addEventListener('click', () => {
    setEnabled(!enabled)
  })
  document.addEventListener('click', ({ target }) => {
    if (!enabled || !(target instanceof Element)) return
    if (!target.closest('a[href], button')) return
    try {
      play ??= createClick()
      play().catch(() => {
        setEnabled(false)
      })
    } catch {
      setEnabled(false)
    }
  })
}

function initClock(time: HTMLTimeElement): void {
  const localTime = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: time.dataset.timeZone,
  })
  const update = () => {
    const value = localTime.format()
    time.textContent = value
    time.dateTime = value
    setTimeout(update, minute - (Date.now() % minute))
  }
  update()
}

export function initIndexHeader(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-sound]')
  const time = document.querySelector<HTMLTimeElement>('time#local-time')
  if (toggle) initSound(toggle)
  if (time) initClock(time)
}
