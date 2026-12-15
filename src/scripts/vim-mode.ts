import type { Cursor } from './directory-cursor'
import type { Panels } from './directory-panels'
import { hasModifier, isEditable, isInspecting } from './keyboard-target'
import type { Motion } from './vim-keys'
import { createVimKeys } from './vim-keys'

const storageKey = 'vim'
const scrollStep = 48

export type VimMode = Readonly<{
  isEnabled: () => boolean
  toggle: () => void
  focusNavigation: () => void
}>

type Motions = Readonly<Record<Motion, () => void>>

type Elements = Readonly<{
  toggle: HTMLButtonElement
  input: HTMLInputElement
  output: HTMLOutputElement
}>

function readPreference(): boolean {
  try {
    return localStorage.getItem(storageKey) === 'on'
  } catch {
    return false
  }
}

function savePreference(enabled: boolean): void {
  try {
    localStorage.setItem(storageKey, enabled ? 'on' : 'off')
  } catch {
    return
  }
}

function movePanel(panel: HTMLElement, step: number): void {
  const links = [...panel.querySelectorAll<HTMLElement>('a:not(.back)')]
  const index = links.findIndex((link) => link === document.activeElement)
  const start = index < 0 && step < 0 ? links.length : index
  const bounded = Math.max(0, Math.min(start + step, links.length - 1))
  const link = links[bounded]
  if (link && bounded !== index) {
    link.focus()
    return
  }
  const scrolls = panel.scrollHeight > panel.clientHeight
  const scroller = scrolls ? panel : window
  scroller.scrollBy({ top: step * scrollStep, behavior: 'instant' })
}

function createMotions(
  input: HTMLInputElement,
  panels: Panels,
  cursor: Cursor,
  focusNavigation: () => void,
): Motions {
  const canvas = document.querySelector<HTMLElement>('.assembly canvas')
  const move = (step: number) => {
    const panel = panels.current()
    if (panel) movePanel(panel, step)
    else cursor.move(step)
  }
  return {
    next: () => {
      move(1)
    },
    previous: () => {
      move(-1)
    },
    first: () => {
      move(-1000)
    },
    last: () => {
      move(1000)
    },
    left: () => {
      if (document.activeElement?.closest('.assembly')) focusNavigation()
      else panels.close()
    },
    right: () => canvas?.focus({ preventScroll: true }),
    prompt: () => {
      input.focus()
    },
  }
}

function bindMotions(motions: Motions, isEnabled: () => boolean): void {
  const keys = createVimKeys()
  document.addEventListener('keydown', (event) => {
    if (!isEnabled() || hasModifier(event) || isEditable(event.target)) {
      keys.reset()
      return
    }
    const motion = keys.read(event.key)
    if (!motion || event.defaultPrevented) return
    if (isInspecting() && motion !== 'prompt') return
    event.preventDefault()
    motions[motion]()
  })
}

function focusOnArrival(focusNavigation: () => void): void {
  if (document.activeElement !== document.body) return
  focusNavigation()
  const arrived = document.activeElement
  const refocus = () => {
    requestAnimationFrame(() => {
      if (document.activeElement === arrived) focusNavigation()
    })
  }
  window.addEventListener('pageshow', refocus, { once: true })
}

export function createVimMode(
  { toggle, input, output }: Elements,
  panels: Panels,
  cursor: Cursor,
): VimMode {
  let enabled = false

  const focusNavigation = () => {
    if (isInspecting()) motions.right()
    else if (panels.current()) panels.focus()
    else cursor.focus()
  }
  const motions = createMotions(input, panels, cursor, focusNavigation)
  const setEnabled = (next: boolean) => {
    enabled = next
    cursor.captureHover(enabled)
    toggle.ariaPressed = String(enabled)
    toggle.textContent = enabled ? 'vim:on' : 'vim:off'
  }
  const toggleMode = () => {
    setEnabled(!enabled)
    savePreference(enabled)
    output.textContent = enabled ? 'vim mode on' : 'vim mode off'
    if (enabled) focusNavigation()
  }

  toggle.addEventListener('click', toggleMode)
  bindMotions(motions, () => enabled)
  const remembered = readPreference()
  setEnabled(remembered)
  if (remembered) focusOnArrival(focusNavigation)
  return { isEnabled: () => enabled, toggle: toggleMode, focusNavigation }
}
