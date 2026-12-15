import { hasModifier, isEditable, isInspecting } from './keyboard-target'
import type { PromptElements } from './prompt-elements'
import { createVimKeys } from './vim-keys'
import type { Motions, Navigation } from './vim-navigation'

const storageKey = 'vim'

export type VimMode = Readonly<{
  isEnabled: () => boolean
  toggle: () => void
  focusNavigation: () => void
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
  { toggle, output }: PromptElements,
  navigation: Navigation,
): VimMode {
  let enabled = false

  const setEnabled = (next: boolean) => {
    enabled = next
    navigation.captureHover?.(enabled)
    toggle.ariaPressed = String(enabled)
    toggle.textContent = enabled ? 'vim:on' : 'vim:off'
  }
  const toggleMode = () => {
    setEnabled(!enabled)
    savePreference(enabled)
    output.textContent = enabled ? 'vim mode on' : 'vim mode off'
    if (enabled) navigation.focus()
  }

  toggle.addEventListener('click', toggleMode)
  bindMotions(navigation.motions, () => enabled)
  const remembered = readPreference()
  setEnabled(remembered)
  if (remembered) focusOnArrival(navigation.focus)
  return {
    isEnabled: () => enabled,
    toggle: toggleMode,
    focusNavigation: navigation.focus,
  }
}
