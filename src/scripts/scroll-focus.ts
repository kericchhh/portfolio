import { hasModifier, isEditable } from './keyboard-target'

const pageKeys = ['PageDown', 'PageUp', 'Home', 'End']
const unfocusedKeys = [' ', 'ArrowDown', 'ArrowUp']

function findHashTarget(): HTMLElement | null {
  const id = location.hash.slice(1)
  try {
    return document.getElementById(decodeURIComponent(id))
  } catch {
    return document.getElementById(id)
  }
}

function focusCurrent(body: HTMLElement): void {
  const section = findHashTarget()
  const target = section && body.contains(section) ? section : body
  target.tabIndex = -1
  target.focus({ preventScroll: true })
}

const isUnfocused = (): boolean => document.activeElement === document.body

export function focusOnPageShow(focus: () => void): void {
  const focusIfNeeded = () => {
    if (isUnfocused()) focus()
  }
  focusIfNeeded()
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(focusIfNeeded)
  })
}

export function keepScrollable(body: HTMLElement): void {
  focusOnPageShow(() => {
    focusCurrent(body)
  })
  window.addEventListener('hashchange', () => {
    focusCurrent(body)
  })
  document.addEventListener('keydown', (event) => {
    if (hasModifier(event) || isEditable(event.target)) return
    if (body.contains(document.activeElement)) return
    const scrolls =
      pageKeys.includes(event.key) ||
      (isUnfocused() && unfocusedKeys.includes(event.key))
    if (scrolls) body.focus({ preventScroll: true })
  })
}
