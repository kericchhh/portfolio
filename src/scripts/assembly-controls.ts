import { controlActions, readCanvasKey } from './assembly-keys'
import type { Action } from './assembly-pose'
import { initialPose, updatePose } from './assembly-pose'
import type { Elements } from './assembly-view'
import { findElements, renderPose, setPending, setReady } from './assembly-view'
import { isHandheld } from './keyboard-target'
import type { ModelCommand, Report } from './model-commands'
import { modelUnavailable, registerModel } from './model-commands'
import { playCue } from './sound'

type Phase = 'idle' | 'loading' | 'ready' | 'failed'

class AssemblyControls {
  private pose = initialPose
  private phase: Phase = 'idle'
  private restored = false
  private invalidate: (() => void) | undefined
  private report: Report | undefined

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
      this.pose.inspecting && document.activeElement === buttons.get('inspect')
    this.enable()
    if (focusCanvas) canvas.focus({ preventScroll: !this.report })
    this.settle('')
  }

  private enable(): void {
    this.phase = 'ready'
    this.elements.canvas.addEventListener('keydown', this.handleCanvasKey)
    document.addEventListener('keydown', this.handleEscape)
    setReady(this.elements, true)
    renderPose(this.elements, this.pose)
    this.invalidate?.()
  }

  private readonly restore = (): void => {
    this.restored = true
    if (this.phase === 'failed' && this.invalidate) this.enable()
  }

  private prepare(type: Exclude<ModelCommand, 'collapse'>): void {
    if (this.phase === 'failed') return
    const inspect = this.elements.buttons.get('inspect')
    if (type === 'inspect') inspect?.focus({ preventScroll: !this.report })
    this.pose = updatePose(this.pose, { type })
    setPending(this.elements)
    void this.load()
  }

  private readonly dispatch = (action: Action): void => {
    if (this.phase !== 'ready') return
    const { expanded } = this.pose
    this.pose = updatePose(this.pose, action)
    if (this.pose.expanded !== expanded)
      playCue(expanded ? 'collapse' : 'expand')
    if (action.type !== 'rotate') renderPose(this.elements, this.pose)
    this.invalidate?.()
  }

  private readonly fail = (): void => {
    this.restored = false
    if (this.phase === 'failed') return
    const { canvas, status } = this.elements
    this.phase = 'failed'
    this.pose = initialPose
    canvas.dispatchEvent(new Event('assembly-stop'))
    renderPose(this.elements, this.pose)
    setReady(this.elements, false)
    status.textContent = modelUnavailable
    this.settle(modelUnavailable)
  }

  private settle(text: string): void {
    this.report?.(text)
    this.report = undefined
  }

  readonly execute = (command: ModelCommand, report: Report): void => {
    if (this.phase !== 'ready') {
      this.defer(command, report)
      return
    }
    const { expanded } = this.pose
    const repeated = command === (expanded ? 'expand' : 'collapse')
    if (!repeated) {
      this.elements.canvas.dispatchEvent(new Event('assembly-stop'))
      this.dispatch({ type: command === 'collapse' ? 'expand' : command })
    }
    if (command === 'inspect') this.elements.canvas.focus()
    if (this.pose.expanded === expanded) playCue('confirm')
    report(repeated ? `Already ${expanded ? 'expanded' : 'assembled'}` : '')
  }

  private defer(command: ModelCommand, report: Report): void {
    const loading = this.phase === 'loading' && command === 'inspect'
    const accepted = this.phase === 'idle' || loading
    playCue(accepted ? 'confirm' : 'miss')
    if (!accepted) this.report = report
    if (this.phase === 'failed') report(modelUnavailable)
    else if (!accepted)
      report('Interactive view is still loading. Try again in a moment.')
    else if (command === 'collapse') report('Already assembled')
    else {
      this.report = report
      report('Loading interactive view')
      this.prepare(command)
    }
  }

  private run(name: string): void {
    if (this.phase !== 'ready') {
      if (name === 'inspect') this.prepare(name)
      return
    }
    const wasInspecting = this.pose.inspecting
    const command = name === 'inspect' && wasInspecting ? 'exit' : name
    const action = controlActions.get(command)
    if (!action) return

    this.elements.canvas.dispatchEvent(new Event('assembly-stop'))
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
    const command = readCanvasKey(event)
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
    registerModel(controls.execute)
    if (isHandheld()) continue
    if (document.readyState === 'complete') load()
    else window.addEventListener('load', load, { once: true })
  }
}
