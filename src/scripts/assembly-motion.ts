import { bindKeys } from './assembly-input'
import type { Action, Pose } from './assembly-pose'
import { createScene } from './assembly-scene'

type Dispatch = (action: Action) => void

interface Gesture {
  canvas: HTMLCanvasElement
  read: () => Pose
  dispatch: Dispatch
  reduced: MediaQueryList
}

function rotation({ canvas, read, dispatch, reduced }: Gesture) {
  let speed = 0
  let drag: PointerEvent | undefined
  const stop = () => {
    speed = 0
    drag = undefined
  }
  for (const name of ['assembly-stop', 'cancel-spin', 'pointercancel'])
    canvas.addEventListener(name, stop)
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return
    if (event.pointerType !== 'mouse' && !read().inspecting) return
    stop()
    canvas.setPointerCapture(event.pointerId)
    drag = event
  })
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.pointerId !== event.pointerId) return
    const yaw = (event.clientX - drag.clientX) * 0.4
    const tilt = (event.clientY - drag.clientY) * 0.27
    const velocity = yaw / Math.max(5, event.timeStamp - drag.timeStamp)
    speed = Math.max(-0.36, Math.min(0.36, velocity))
    drag = event
    dispatch({ type: 'rotate', yaw, tilt })
  })
  canvas.addEventListener('lostpointercapture', (event) => {
    if (drag?.pointerId !== event.pointerId) return
    if (event.timeStamp - drag.timeStamp > 85) speed = 0
    drag = undefined
    dispatch({ type: 'rotate', yaw: 0, tilt: 0 })
  })
  return (dt: number) => {
    if (reduced.matches) speed = 0
    if (drag || Math.abs(speed) < 0.001) return
    speed *= Math.exp(-dt / 310)
    dispatch({ type: 'rotate', yaw: speed * dt, tilt: 0 })
  }
}

function bindWheel({ canvas, read, dispatch }: Gesture) {
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (!read().inspecting || event.ctrlKey) return
      event.preventDefault()
      dispatch({ type: 'zoom', delta: -event.deltaY * 0.0015 })
    },
    { passive: false },
  )
}

function bindInput(gesture: Gesture) {
  const spin = rotation(gesture)
  const keys = bindKeys(gesture.canvas, gesture.dispatch, gesture.reduced)
  bindWheel(gesture)
  return (dt: number, duration: number) => {
    spin(dt)
    keys(duration > 100 ? 16 : dt)
  }
}

function adapt() {
  let density = 2
  let slow = 0
  return (duration: number) => {
    slow = duration > 21 ? slow + 1 : Math.max(0, slow - 0.12)
    if (slow >= 5) {
      density = Math.max(1, density * 0.85)
      slow = 0
    }
    return density
  }
}

function safeFrames(
  canvas: HTMLCanvasElement,
  render: ReturnType<typeof adaptRender>,
  read: () => Pose,
) {
  let failed = false
  const stop = () => {
    failed = true
  }
  canvas.addEventListener('webglcontextlost', stop)
  canvas.addEventListener('webglcontextrestored', () => {
    failed = false
    if (present(read(), 0, 0))
      canvas.dispatchEvent(new Event('assembly-restored'))
  })
  return present
  function present(pose: Pose, amount: number, duration: number) {
    if (failed) return false
    try {
      render(pose, amount, duration)
      return true
    } catch {
      stop()
      canvas.dispatchEvent(new Event('assembly-error'))
      return false
    }
  }
}

function adaptRender(render: Awaited<ReturnType<typeof createScene>>) {
  const density = adapt()
  return (pose: Pose, amount: number, duration: number) => {
    render(pose, amount, density(duration > 100 ? 0 : duration))
  }
}

function separation(end: number, amount: number, dt: number) {
  const gap = end - amount
  return Math.abs(gap) < 0.001 ? end : amount + gap * (1 - Math.exp(-dt / 95))
}

export async function mount(
  canvas: HTMLCanvasElement,
  read: () => Pose,
  dispatch: Dispatch,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const steer = bindInput({ canvas, read, dispatch, reduced })
  let frame = 0
  let visible = false
  const paint = adaptRender(await createScene(canvas, invalidate))
  paint(read(), 0, 0)
  const present = safeFrames(canvas, paint, read)
  let last = 0
  let amount = 0
  let chained = false
  visible = true
  function invalidate() {
    if (!frame && visible && !document.hidden)
      frame = requestAnimationFrame(draw)
  }
  function draw(now: number) {
    frame = 0
    const duration = now - last
    const dt = Math.min(50, duration)
    last = now
    steer(dt, duration)
    const pose = read()
    const end = Number(pose.expanded)
    amount = reduced.matches ? end : separation(end, amount, dt)
    const load = chained ? duration : 0
    if (present(pose, amount, load) && amount !== end) invalidate()
    chained = frame !== 0
  }
  observe(canvas, invalidate, reduced, (value) => {
    if (value === null) amount = 0
    else visible = value
  })
  return invalidate
}

function observe(
  canvas: HTMLCanvasElement,
  invalidate: () => void,
  reduced: MediaQueryList,
  visibility: (value: boolean | null) => void,
) {
  canvas.addEventListener('assembly-restored', () => {
    visibility(null)
  })
  new ResizeObserver(invalidate).observe(canvas)
  new IntersectionObserver((entries) => {
    visibility(entries.some((entry) => entry.isIntersecting))
    invalidate()
  }).observe(canvas)
  document.addEventListener('visibilitychange', invalidate)
  reduced.addEventListener('change', invalidate)
}
