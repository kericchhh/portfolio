import type { PromptElements } from './prompt-elements'
import { createSuggestionView, normalize } from './suggestion-view'
import type { Suggestion } from './terminal'

export type SuggestionPopup = Readonly<{
  update: () => void
  browse: () => void
  highlight: (target: EventTarget | null) => void
  close: () => void
  chosen: () => string | undefined
  fill: (target: EventTarget | null) => void
  readKey: (key: string) => boolean
}>

function createSelection(elements: PromptElements) {
  const view = createSuggestionView(elements)
  let matches: readonly Suggestion[] = []
  let selected = 0
  let isExplicit = false

  const select = (index: number, explicit: boolean) => {
    if (!matches[index]) return
    selected = index
    isExplicit = explicit
    view.select(index, matches, explicit)
  }

  const close = () => {
    matches = []
    isExplicit = false
    view.hide()
  }
  const open = (next: readonly Suggestion[]) => {
    matches = next
    view.show(matches)
    select(0, false)
  }

  return {
    isOpen: view.isOpen,
    open,
    close,
    select,
    isSelected: (index: number) => index === selected,
    current: () => matches[selected]?.name,
    nameAt: (index: number) => matches[index]?.name,
    chosen: () => (isExplicit ? matches[selected]?.name : undefined),
    move: (step: number) => {
      select((selected + step + matches.length) % matches.length, true)
    },
  }
}

type Selection = ReturnType<typeof createSelection>

function createKeys(input: HTMLInputElement, selection: Selection) {
  const move = (step: number) => () => {
    selection.move(step)
    return true
  }
  const fill = () => {
    const name = selection.current()
    if (!name || normalize(input.value) === name) return false
    input.value = name
    selection.close()
    return true
  }
  const dismiss = () => {
    selection.close()
    return true
  }
  return new Map([
    ['ArrowDown', move(1)],
    ['ArrowUp', move(-1)],
    ['Tab', fill],
    ['Escape', dismiss],
  ])
}

const createFinder = (list: HTMLElement) => (target: EventTarget | null) =>
  [...list.children].findIndex(
    (option) => target instanceof Node && option.contains(target),
  )

export function createSuggestionPopup(
  elements: PromptElements,
  suggest: (line: string) => readonly Suggestion[],
): SuggestionPopup {
  const { input, list } = elements
  const selection = createSelection(elements)
  const keys = createKeys(input, selection)

  const findIndex = createFinder(list)

  const show = (matches: readonly Suggestion[]) => {
    if (matches.length > 0) selection.open(matches)
    else selection.close()
  }

  return {
    close: selection.close,
    chosen: selection.chosen,
    update: () => {
      show(input.value.trim() ? suggest(input.value) : [])
    },
    browse: () => {
      show(suggest(input.value))
    },
    highlight: (target) => {
      const index = findIndex(target)
      if (!selection.isSelected(index)) selection.select(index, false)
    },
    fill: (target) => {
      const index = findIndex(target)
      if (index < 0) return
      input.value = selection.nameAt(index) ?? input.value
      selection.select(index, false)
    },
    readKey: (key) => selection.isOpen() && (keys.get(key)?.() ?? false),
  }
}
