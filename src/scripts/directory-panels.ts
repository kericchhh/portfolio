import { focusVisibly, isPlainClick } from './keyboard-target'

export type Panels = Readonly<{
  has: (id: string) => boolean
  current: () => HTMLElement | null
  focus: () => void
  open: (id: string) => void
  up: () => void
  close: () => void
}>

function findPanel(id: string): HTMLElement | null {
  const element = document.getElementById(id)
  return element?.matches('.destination') ? element : null
}

function focusPanel(panel: HTMLElement | null): void {
  focusVisibly(panel?.querySelector('h2'))
}

function focusIndex(previous: string, opener: Element | null): void {
  const links = document.querySelectorAll<HTMLElement>('.directory a')
  const link = [...links].find(({ dataset }) => dataset.section === previous)
  const target = link ?? opener
  if (target instanceof HTMLElement) focusVisibly(target)
  if (document.activeElement !== target || target === document.body) {
    const current = [...links].find(
      ({ dataset }) => dataset.current !== undefined,
    )
    if (current) focusVisibly(current)
  }
}

function coveredLink(event: MouseEvent): HTMLElement | null {
  if (event.target !== document.documentElement) return null
  if (!isPlainClick(event)) return null
  const element = document.elementFromPoint(event.clientX, event.clientY)
  return element?.closest<HTMLElement>('a[href^="#"]') ?? null
}

function bindInterruption(skip: () => void): void {
  let pressed: HTMLElement | null = null
  const press = (event: PointerEvent) => {
    skip()
    pressed = event.isPrimary ? coveredLink(event) : null
  }
  const cancel = () => {
    pressed = null
  }
  const release = (event: MouseEvent) => {
    const link = pressed
    pressed = null
    if (!link || coveredLink(event) !== link) return
    link.focus({ preventScroll: true })
    link.click()
  }
  window.addEventListener('pointerdown', press, { capture: true })
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('click', release)
}

function createTransitions() {
  let active: ViewTransition | undefined
  bindInterruption(() => active?.skipTransition())

  return (update: () => void): void => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || !('startViewTransition' in document)) {
      update()
      return
    }
    const transition = document.startViewTransition(update)
    active = transition
    transition.ready.catch(() => undefined)
    const release = () => {
      if (active === transition) active = undefined
    }
    transition.finished.then(release, release)
  }
}

function createNavigator() {
  const transition = createTransitions()
  const pending: string[] = []
  let scroll: ScrollToOptions | undefined
  const restore = () => {
    if (scroll) window.scrollTo(scroll)
  }
  const commit = () => {
    const { scrollX: left, scrollY: top } = window
    scroll = { left, top, behavior: 'instant' }
    location.hash = pending.shift() ?? ''
    restore()
  }
  return {
    destination: () => pending.at(-1) ?? location.hash.slice(1),
    go(hash: string): void {
      pending.push(hash)
      transition(commit)
    },
    settle(): void {
      restore()
      scroll = undefined
    },
  }
}

export function createPanels(input: HTMLInputElement): Panels {
  const navigator = createNavigator()
  const currentPanel = () => findPanel(navigator.destination())
  let opener: Element | null = null
  const close = () => {
    if (currentPanel()) navigator.go('')
  }

  window.addEventListener('hashchange', ({ oldURL }) => {
    navigator.settle()
    const panel = currentPanel()
    if (panel) {
      focusPanel(panel)
      return
    }
    const previous = new URL(oldURL).hash.slice(1)
    if (location.hash || !findPanel(previous)) return
    if (document.activeElement !== input) focusIndex(previous, opener)
  })

  return {
    has: (id) => findPanel(id) !== null,
    current: currentPanel,
    focus() {
      focusPanel(currentPanel())
    },
    open(id) {
      const panel = findPanel(id)
      if (!panel) return
      if (panel === currentPanel()) {
        focusPanel(panel)
        return
      }
      opener = document.activeElement
      navigator.go(id)
    },
    up: close,
    close,
  }
}
