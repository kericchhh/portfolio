import { hasModifier, isEditable } from './keyboard-target'

type Actions = Readonly<{
  prompt: () => void
  help: () => void
  back: () => void
  canGoBack: () => boolean
}>

export function bindShortcuts(actions: Actions): void {
  const shortcuts = new Map([
    ['/', actions.prompt],
    ['?', actions.help],
    ['Escape', actions.back],
  ])
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || hasModifier(event)) return
    const shortcut = shortcuts.get(event.key)
    if (!shortcut || isEditable(event.target)) return
    if (event.key === 'Escape' && !actions.canGoBack()) return
    event.preventDefault()
    shortcut()
  })
}
