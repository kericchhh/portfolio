import type { Panels } from './directory-panels'
import { hasModifier } from './keyboard-target'
import type { PromptElements } from './prompt-elements'
import type { Result } from './terminal'
import { createHistory, createTerminal } from './terminal'
import { readTerminalData } from './terminal-data'
import type { VimMode } from './vim-mode'

function download(url: string): void {
  const link = document.createElement('a')
  link.href = url
  link.download = ''
  link.click()
}

type ReadKey = (key: string) => string | undefined

function bindPromptKeys(
  input: HTMLInputElement,
  readKey: ReadKey,
  panels: Panels,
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
    if (event.isComposing || hasModifier(event) || event.shiftKey) return
    const value = readKey(event.key)
    if (value === undefined && event.key !== 'Escape') return
    event.preventDefault()
    if (value === undefined) leave()
    else input.value = value
  })
}

export function bindPrompt(
  { form, input, output }: PromptElements,
  panels: Panels,
  vim: VimMode,
): void {
  const history = createHistory()
  const { execute, complete } = createTerminal(readTerminalData(form))
  const readKey = (key: string) => {
    if (key === 'Tab') return complete(input.value)
    if (key === 'ArrowUp') return history.move(-1, input.value)
    if (key === 'ArrowDown') return history.move(1, input.value)
    return undefined
  }

  const apply = (result: Result) => {
    output.textContent = result.type === 'print' ? result.text : ''
    if (result.type === 'open') panels.open(result.target)
    if (result.type === 'index') panels.close()
    if (result.type === 'visit') location.assign(result.url)
    if (result.type === 'download') download(result.url)
    if (result.type === 'vim') vim.toggle()
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const line = input.value
    history.add(line)
    input.value = ''
    apply(execute(line))
  })
  bindPromptKeys(input, readKey, panels, vim)
}
