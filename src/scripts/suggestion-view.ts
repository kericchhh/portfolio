import type { PromptElements } from './prompt-elements'
import type { Suggestion } from './terminal'

export const normalize = (line: string): string =>
  line.trimStart().toLowerCase()

function createText(className: string, text: string): HTMLSpanElement {
  const span = document.createElement('span')
  span.className = className
  span.textContent = text
  return span
}

function createOption(
  { name, description, target }: Suggestion,
  index: number,
): HTMLDivElement {
  const option = document.createElement('div')
  option.id = `command_option_${String(index)}`
  option.role = 'option'
  option.ariaSelected = 'false'
  if (target) option.dataset.target = target
  option.append(
    createText('command-name', name),
    ' ',
    createText('command-description', description),
  )
  return option
}

function ghostText(line: string, matches: readonly Suggestion[]): string {
  const typed = normalize(line)
  const [match] = matches
  if (!typed || !match || matches.length > 1) return ''
  const { name } = match
  if (!name.startsWith(typed)) return ''
  return ' '.repeat(line.length) + name.slice(typed.length)
}

function createGhost({ input, ghost }: PromptElements) {
  const syncVisibility = () => {
    ghost.hidden = input.selectionStart !== input.value.length
  }
  input.addEventListener('selectionchange', syncVisibility)

  return (matches: readonly Suggestion[]): void => {
    ghost.textContent = ghostText(input.value, matches)
    syncVisibility()
  }
}

function markOption(
  { input, list }: PromptElements,
  index: number,
  isExplicit: boolean,
): void {
  const option = list.children[index]
  list
    .querySelector('[aria-selected="true"]')
    ?.setAttribute('aria-selected', 'false')
  option?.setAttribute('aria-selected', 'true')
  if (!option) return
  input.setAttribute('aria-activedescendant', option.id)
  if (isExplicit)
    option.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}

export function createSuggestionView(elements: PromptElements) {
  const { form, input, suggestions, list, detail } = elements
  const showGhost = createGhost(elements)

  const announce = () => {
    form.dispatchEvent(new Event('commandpreview'))
  }

  return {
    isOpen: () => !suggestions.hidden,
    show(matches: readonly Suggestion[]): void {
      list.replaceChildren(...matches.map(createOption))
      suggestions.hidden = false
      input.ariaExpanded = 'true'
      list.scrollTop = 0
    },
    hide(): void {
      if (suggestions.hidden) return
      suggestions.hidden = true
      input.ariaExpanded = 'false'
      input.removeAttribute('aria-activedescendant')
      list.replaceChildren()
      detail.textContent = ''
      showGhost([])
      announce()
    },
    select(
      index: number,
      matches: readonly Suggestion[],
      isExplicit: boolean,
    ): void {
      const match = matches[index]
      if (!match) return
      markOption(elements, index, isExplicit)
      showGhost(matches)
      detail.textContent = match.detail ?? ''
      announce()
    },
  }
}
