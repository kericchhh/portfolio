import { focusVisibly } from './keyboard-target'

export type Panels = Readonly<{
  has: (id: string) => boolean
  current: () => HTMLElement | null
  focus: () => void
  open: (id: string) => void
  close: () => void
}>

function findPanel(id: string): HTMLElement | null {
  const element = document.getElementById(id)
  return element?.matches('.destination') ? element : null
}

function focusPanel(panel: HTMLElement): void {
  const heading = panel.querySelector<HTMLElement>('h2')
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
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

function createNavigator() {
  let scroll: ScrollToOptions | undefined
  const restore = () => {
    if (scroll) window.scrollTo(scroll)
  }
  return {
    go(hash: string): void {
      const { scrollX: left, scrollY: top } = window
      scroll = { left, top, behavior: 'instant' }
      location.hash = hash
      restore()
    },
    settle(): void {
      restore()
      scroll = undefined
    },
  }
}

const currentPanel = () => findPanel(location.hash.slice(1))

export function createPanels(input: HTMLInputElement): Panels {
  const navigator = createNavigator()
  let opener: Element | null = null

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
      const panel = currentPanel()
      if (panel) focusPanel(panel)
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
    close() {
      if (currentPanel()) navigator.go('')
    },
  }
}
