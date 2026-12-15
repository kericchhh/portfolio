import type { Action } from './assembly-pose'
import { createKeyboardMotion } from './keyboard-motion'

function tapToTurn(
  canvas: HTMLCanvasElement,
  dispatch: (action: Action) => void,
) {
  let start: PointerEvent | undefined
  canvas.addEventListener('pointerdown', (event) => {
    start = event
  })
  canvas.addEventListener('pointerup', (event) => {
    if (
      start?.pointerId !== event.pointerId ||
      !canvas.closest('[data-inspecting]')
    )
      return
    if (
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) >
      5
    )
      return
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const x = (event.clientX - left) / width - 0.5
    const y = (event.clientY - top) / height - 0.5
    if (Math.max(Math.abs(x), Math.abs(y)) < 0.28) return
    const horizontal = Math.abs(x) > Math.abs(y)
    dispatch({
      type: 'rotate',
      yaw: horizontal ? Math.sign(x) * 6 : 0,
      tilt: horizontal ? 0 : Math.sign(y) * 4,
    })
  })
}

export function bindKeys(
  canvas: HTMLCanvasElement,
  dispatch: (action: Action) => void,
  reduced: MediaQueryList,
) {
  const motion = createKeyboardMotion()
  tapToTurn(canvas, dispatch)
  canvas.addEventListener('keydown', (event) => {
    if (
      !event.key.startsWith('Arrow') ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return
    event.preventDefault()
    if (event.repeat && !reduced.matches) return
    canvas.dispatchEvent(new Event('assembly-manual'))
    canvas.dispatchEvent(new Event('cancel-spin'))
    motion.press(event.key)
    if (reduced.matches) {
      const step = motion.advance(32)
      motion.stop()
      if (step) dispatch({ type: 'rotate', ...step })
    } else dispatch({ type: 'rotate', yaw: 0, tilt: 0 })
  })
  canvas.addEventListener('keyup', (event) => {
    motion.release(event.key)
  })
  for (const event of ['pointerdown', 'blur', 'assembly-stop'])
    canvas.addEventListener(event, motion.stop)
  window.addEventListener('blur', motion.stop)
  reduced.addEventListener('change', motion.stop)
  return (dt: number) => {
    const change = motion.advance(dt)
    if (change) dispatch({ type: 'rotate', ...change })
  }
}
