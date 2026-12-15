import type { Action } from './assembly-pose'
import { initialPose, updatePose } from './assembly-pose'
import type { Elements } from './assembly-view'
import { findElements, renderPose, setPending, setReady } from './assembly-view'

type Phase = 'idle' | 'loading' | 'ready' | 'failed'

const commands: ReadonlyMap<string, Action> = new Map<string, Action>([
  ['expand', { type: 'expand' }],
  ['inspect', { type: 'inspect' }],
  ['exit', { type: 'exit' }],
  ['zoom-out', { type: 'zoom', delta: -0.25 }],
  ['zoom-in', { type: 'zoom', delta: 0.25 }],
  ['reset', { type: 'reset' }],
])

const canvasKeys: ReadonlyMap<string, string> = new Map([
  ['enter', 'inspect'],
  ['e', 'expand'],
  ['r', 'reset'],
  ['-', 'zoom-out'],
  ['+', 'zoom-in'],
  ['=', 'zoom-in'],
])

class AssemblyControls {
  private pose = initialPose
  private phase: Phase = 'idle'
  private inspectPending = false
  private restored = false
  private invalidate: (() => void) | undefined

  constructor(private readonly elements: Elements) {}

  init(): void {
    const { canvas, buttons } = this.elements
    for (const [command, button] of buttons) {
      button.addEventListener('click', () => {
        this.run(command)
      })
    }
    canvas.addEventListener('dblclick', () => {
      this.run('expand')
    })
    canvas.addEventListener('webglcontextlost', this.fail)
    canvas.addEventListener('assembly-error', this.fail)
    canvas.addEventListener('assembly-restored', this.restore)
    const inspect = buttons.get('inspect')
    if (inspect) inspect.disabled = false
  }

  async load(): Promise<void> {
    if (this.phase !== 'idle') return
    this.phase = 'loading'
    const { canvas } = this.elements
    try {
      const { mount } = await import('./assembly-motion')
      const invalidate = await mount(canvas, () => this.pose, this.dispatch)
      this.start(invalidate)
    } catch {
      this.fail()
    }
  }

  private start(invalidate: () => void): void {
    this.invalidate = invalidate
    if (this.phase === 'failed' && this.restored) this.enable()
    if (this.phase !== 'loading') return
    const { canvas, buttons } = this.elements
    const focusCanvas =
      this.inspectPending && document.activeElement === buttons.get('inspect')
    if (this.inspectPending) {
      this.pose = updatePose(this.pose, { type: 'inspect' })
    }
    this.inspectPending = false
    this.enable()
    if (focusCanvas) canvas.focus({ preventScroll: true })
  }

  private enable(): void {
    const { canvas } = this.elements
    this.phase = 'ready'
    canvas.addEventListener('keydown', this.handleCanvasKey)
    document.addEventListener('keydown', this.handleEscape)
    setReady(this.elements, true)
    renderPose(this.elements, this.pose)
    this.invalidate?.()
  }

  private readonly restore = (): void => {
    this.restored = true
    if (this.phase === 'failed' && this.invalidate) this.enable()
  }

  private requestInspect(): void {
    if (this.phase === 'failed' || this.inspectPending) return
    this.inspectPending = true
    this.elements.buttons.get('inspect')?.focus({ preventScroll: true })
    setPending(this.elements)
    void this.load()
  }

  private readonly dispatch = (action: Action): void => {
    if (this.phase !== 'ready') return
    this.pose = updatePose(this.pose, action)
    if (action.type !== 'rotate') renderPose(this.elements, this.pose)
    this.invalidate?.()
  }

  private readonly fail = (): void => {
    this.restored = false
    if (this.phase === 'failed') return
    const { canvas, status } = this.elements
    this.phase = 'failed'
    this.inspectPending = false
    this.pose = initialPose
    canvas.dispatchEvent(new Event('assembly-stop'))
    renderPose(this.elements, this.pose)
    setReady(this.elements, false)
    status.textContent = 'Interactive view unavailable'
  }

  private run(name: string): void {
    if (this.phase !== 'ready') {
      if (name === 'inspect') this.requestInspect()
      return
    }
    const { canvas } = this.elements
    const wasInspecting = this.pose.inspecting
    const command = name === 'inspect' && wasInspecting ? 'exit' : name
    const action = commands.get(command)
    if (!action) return

    const signal = command === 'reset' ? 'assembly-reset' : 'assembly-manual'
    canvas.dispatchEvent(new Event('assembly-stop'))
    canvas.dispatchEvent(new Event(signal))
    this.dispatch(action)
    this.moveFocus(wasInspecting)
  }

  private moveFocus(wasInspecting: boolean): void {
    const { canvas, buttons } = this.elements
    const { inspecting } = this.pose
    if (inspecting === wasInspecting) return
    const target = inspecting ? canvas : buttons.get('inspect')
    target?.focus({ preventScroll: true })
  }

  private readonly handleCanvasKey = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const command = canvasKeys.get(event.key.toLowerCase())
    if (!command || this.phase !== 'ready') return
    const zooming = command.startsWith('zoom')
    if (zooming && !this.pose.inspecting) return
    event.preventDefault()
    if (event.repeat && !zooming) return
    this.run(command)
  }

  private readonly handleEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (!this.pose.inspecting) return
    event.preventDefault()
    this.run('exit')
  }
}

export function initAssemblies(): void {
  for (const section of document.querySelectorAll<HTMLElement>('.assembly')) {
    const elements = findElements(section)
    if (!elements) continue
    const controls = new AssemblyControls(elements)
    const load = () => void controls.load()
    controls.init()
    if (document.readyState === 'complete') load()
    else window.addEventListener('load', load, { once: true })
  }
}
