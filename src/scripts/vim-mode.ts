import { hasModifier, isEditable, isInspecting } from './keyboard-target'
import type { PromptElements } from './prompt-elements'
import { claimReply } from './prompt-elements'
import { createVimKeys } from './vim-keys'
import type { Motions, Navigation } from './vim-navigation'

export const vimKey = 'vim'

export type VimMode = Readonly<{
  isEnabled: () => boolean
  toggle: () => void
  focusNavigation: () => void
}>

function savePreference(enabled: boolean): void {
  try {
    localStorage.setItem(vimKey, enabled ? 'on' : 'off')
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
  const isEnabled = () => toggle.ariaPressed === 'true'
  const syncHover = () => navigation.captureHover?.(isEnabled())
  const toggleMode = () => {
    const enabled = !isEnabled()
    toggle.ariaPressed = String(enabled)
    toggle.textContent = enabled ? 'vim:on' : 'vim:off'
    syncHover()
    savePreference(enabled)
    claimReply()
    output.textContent = enabled ? 'vim mode on' : 'vim mode off'
    if (enabled) navigation.focus()
  }

  toggle.addEventListener('click', toggleMode)
  bindMotions(navigation.motions, isEnabled)
  syncHover()
  window.addEventListener('pageshow', syncHover)
  if (isEnabled()) focusOnArrival(navigation.focus)
  return {
    isEnabled,
    toggle: toggleMode,
    focusNavigation: navigation.focus,
  }
}
