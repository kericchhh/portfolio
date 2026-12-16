import { focusVisibly } from './keyboard-target'

export type Cursor = Readonly<{
  focus: () => void
  captureHover: (enabled: boolean) => void
  move: (step: number) => void
  open: () => void
}>

const findLink = (links: HTMLAnchorElement[], target: EventTarget | null) =>
  links.find((link) => target instanceof Node && link.contains(target))

function followPointer(
  directory: HTMLElement,
  link: HTMLAnchorElement,
  capturing: boolean,
): void {
  const { activeElement } = document
  if (activeElement === link) return
  const isIdle = capturing && activeElement?.contains(directory)
  if (!isIdle && !directory.contains(activeElement)) return
  link.focus({ preventScroll: true })
}

export function createCursor(directory: HTMLElement): Cursor {
  const links = [...directory.querySelectorAll('a')]
  let current = links[0]
  let capturing = false

  const select = (target: EventTarget | null) => {
    const link = findLink(links, target)
    if (!link || link.dataset.current !== undefined) return
    current?.removeAttribute('data-current')
    link.dataset.current = ''
    current = link
  }
  const focus = () => {
    focusVisibly(current)
  }

  directory.addEventListener('focusin', ({ target }) => {
    select(target)
  })
  directory.addEventListener('pointermove', ({ target, pointerType }) => {
    if (pointerType === 'touch') return
    select(target)
    if (current) followPointer(directory, current, capturing)
  })

  return {
    focus,
    captureHover(enabled) {
      capturing = enabled
    },
    move(step) {
      const index = links.findIndex((link) => link === current) + step
      select(links[Math.max(0, Math.min(index, links.length - 1))] ?? null)
      focus()
    },
    open() {
      current?.click()
    },
  }
}
