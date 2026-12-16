import { initSound } from './sound'

const minute = 60_000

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
