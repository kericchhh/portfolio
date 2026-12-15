import { hasModifier, isEditable } from './keyboard-target'

const pageKeys = ['PageDown', 'PageUp', 'Home', 'End']
const unfocusedKeys = [' ', 'ArrowDown', 'ArrowUp']

function focusCurrent(body: HTMLElement): void {
  const section = document.getElementById(location.hash.slice(1))
  const target = section && body.contains(section) ? section : body
  target.tabIndex = -1
  target.focus({ preventScroll: true })
}

export function keepScrollable(body: HTMLElement): void {
  const isUnfocused = () => document.activeElement === document.body

  if (isUnfocused()) focusCurrent(body)
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(() => {
      if (isUnfocused()) focusCurrent(body)
    })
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
