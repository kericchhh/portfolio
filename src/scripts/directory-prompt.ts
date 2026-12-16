import type { Panels } from './directory-panels'
import { newTab } from './external-link'
import { hasModifier } from './keyboard-target'
import { hasModel } from './model-commands'
import type { PromptElements } from './prompt-elements'
import { createOutput, playResult } from './prompt-output'
import type { SuggestionPopup } from './prompt-suggestions'
import { createSuggestionPopup } from './prompt-suggestions'
import type { Result } from './terminal'
import { createHistory, createTerminal } from './terminal'
import { readTerminalData } from './terminal-data'
import type { VimMode } from './vim-mode'

function visit(url: string): void {
  const target = newTab(url)
  if (target) window.open(url, target, 'noopener')
  else location.assign(url)
}

function download(url: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.click()
}

export type PromptPanels = Pick<Panels, 'current' | 'open' | 'up' | 'close'>

const isPlainKey = (event: KeyboardEvent): boolean =>
  !event.isComposing && !event.shiftKey && !hasModifier(event)

type ReadKey = (key: string) => string | undefined

function bindPromptKeys(
  input: HTMLInputElement,
  readKey: ReadKey,
  panels: PromptPanels,
  vim: VimMode,
): void {
  const leave = () => {
    const hadText = input.value !== ''
    input.value = ''
    if (vim.isEnabled()) vim.focusNavigation()
    else if (hadText) return
    else if (panels.current()) panels.close()
    else vim.focusNavigation()
  }
  input.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || !isPlainKey(event)) return
    const value = readKey(event.key)
    if (value === undefined && event.key !== 'Escape') return
    event.preventDefault()
    if (value === undefined) leave()
    else input.value = value
  })
}

function bindSuggestions(
  { input, suggestions }: PromptElements,
  popup: SuggestionPopup,
): void {
  const { touchPlaceholder } = input.dataset
  if (touchPlaceholder && matchMedia('(pointer: coarse)').matches)
    input.placeholder = touchPlaceholder
  input.addEventListener('input', popup.update)
  input.addEventListener('blur', popup.close)
  input.addEventListener('keydown', (event) => {
    const isBrowsing = event.ctrlKey && event.code === 'Space'
    if (isBrowsing) popup.browse()
    else if (!isPlainKey(event) || !popup.readKey(event.key)) return
    event.preventDefault()
  })
  suggestions.addEventListener('mousedown', (event) => {
    event.preventDefault()
  })
  suggestions.addEventListener('click', ({ target }) => {
    popup.fill(target)
  })
  suggestions.addEventListener('pointermove', ({ target, pointerType }) => {
    if (pointerType !== 'touch') popup.highlight(target)
  })
}

function createKeyReader(
  input: HTMLInputElement,
  history: ReturnType<typeof createHistory>,
  complete: ReadKey,
): ReadKey {
  return (key) => {
    if (key === 'Tab') return complete(input.value)
    if (key === 'ArrowUp') return history.move(-1, input.value)
    if (key === 'ArrowDown') return history.move(1, input.value)
    return undefined
  }
}

export function bindPrompt(
  elements: PromptElements,
  panels: PromptPanels,
  vim: VimMode,
): void {
  const { form, input } = elements
  const show = createOutput(elements)
  const history = createHistory()
  const { execute, complete, suggest } = createTerminal({
    ...readTerminalData(form),
    hasModel: hasModel(),
  })
  const popup = createSuggestionPopup(elements, suggest)

  const apply = (result: Result) => {
    show(result)
    if (result.type === 'open') panels.open(result.target)
    if (result.type === 'index') panels.close()
    if (result.type === 'up') panels.up()
    if (result.type === 'visit') visit(result.url)
    if (result.type === 'download') download(result.url)
    if (result.type === 'vim') vim.toggle()
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const line = popup.chosen() ?? input.value
    popup.close()
    history.add(line)
    input.value = ''
    const result = execute(line)
    if (line.trim()) playResult(result)
    apply(result)
  })
  bindSuggestions(elements, popup)
  const readKey = createKeyReader(input, history, complete)
  bindPromptKeys(input, readKey, panels, vim)
}
