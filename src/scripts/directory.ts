import type { Cursor } from './directory-cursor'
import { createCursor } from './directory-cursor'
import type { Panels } from './directory-panels'
import { createPanels } from './directory-panels'
import { bindPrompt } from './directory-prompt'
import { hasModifier, isEditable, isInspecting } from './keyboard-target'
import { createVimMode } from './vim-mode'

const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !event.shiftKey && !hasModifier(event)

const canEscape = (panels: Panels): boolean =>
  panels.current() !== null && !isInspecting()

function bindLinks(panels: Panels): void {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || !isPlainClick(event)) return
    if (!(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link) return
    const id = link.hash.slice(1)
    const isBack = link.matches('.destination .back')
    if (!isBack && !panels.has(id)) return
    event.preventDefault()
    if (isBack) panels.close()
    else panels.open(id)
  })
}

function bindDirectory(directory: HTMLElement, cursor: Cursor): void {
  const steps = new Map([
    ['j', 1],
    ['ArrowDown', 1],
    ['k', -1],
    ['ArrowUp', -1],
  ])
  directory.addEventListener('keydown', (event) => {
    const step = steps.get(event.key)
    if (!step || hasModifier(event) || event.shiftKey) return
    event.preventDefault()
    cursor.move(step)
  })
}

function bindShortcuts(input: HTMLInputElement, panels: Panels): void {
  const shortcuts = new Map([
    [
      '/',
      () => {
        input.focus()
      },
    ],
    [
      '?',
      () => {
        panels.open('help')
      },
    ],
    ['Escape', panels.close],
  ])
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || hasModifier(event)) return
    const shortcut = shortcuts.get(event.key)
    if (!shortcut || isEditable(event.target)) return
    if (event.key === 'Escape' && !canEscape(panels)) return
    event.preventDefault()
    shortcut()
  })
}

export function initDirectory(): void {
  const directory = document.querySelector<HTMLElement>('.directory')
  const form = document.querySelector<HTMLFormElement>('.prompt')
  const toggle = document.querySelector<HTMLButtonElement>('[data-vim]')
  const input = form?.querySelector('input')
  const output = form?.querySelector('output')
  if (!directory || !form || !input || !output || !toggle) return
  const panels = createPanels(input)
  const cursor = createCursor(directory)
  const vim = createVimMode({ toggle, input, output }, panels, cursor)
  bindLinks(panels)
  bindDirectory(directory, cursor)
  bindShortcuts(input, panels)
  bindPrompt(form, panels, vim)
}
