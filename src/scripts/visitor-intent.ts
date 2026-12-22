const intents = [
  'pointermove',
  'pointerdown',
  'keydown',
  'wheel',
  'touchstart',
  'scroll',
  'focusin',
] as const

function whenIdle(start: () => void): void {
  if ('requestIdleCallback' in window)
    requestIdleCallback(start, { timeout: 1500 })
  else setTimeout(start, 100)
}

function onIntent(start: () => void): void {
  const controller = new AbortController()
  const run = () => {
    controller.abort()
    whenIdle(start)
  }
  const options = { capture: true, passive: true, signal: controller.signal }
  for (const name of intents) window.addEventListener(name, run, options)
}

function afterLoad(start: () => void): void {
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}

export function startOnIntent(start: () => void): void {
  afterLoad(() => {
    onIntent(start)
  })
}
