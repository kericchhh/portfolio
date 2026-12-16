import type { PromptPanels } from './directory-prompt'
import { bindPrompt } from './directory-prompt'
import type { PromptElements } from './prompt-elements'
import { bindShortcuts } from './shortcuts'
import { createVimMode } from './vim-mode'
import type { Motions, Navigation } from './vim-navigation'

type PageNavigation = Readonly<
  Omit<Navigation, 'motions'> & {
    parent: string
    motions: Omit<Motions, 'left' | 'prompt'>
  }
>

const goTo = (url: string) => () => {
  location.assign(url)
}

const createPages = (up: () => void): PromptPanels => ({
  current: () => null,
  open: (id) => {
    location.assign(`/#${id}`)
  },
  up,
  close: goTo('/'),
})

export function bindPage(
  elements: PromptElements,
  { parent, motions, ...navigation }: PageNavigation,
): void {
  const up = goTo(parent)
  const pages = createPages(up)
  const prompt = () => {
    elements.input.focus()
  }
  const vim = createVimMode(elements, {
    ...navigation,
    motions: { ...motions, left: up, prompt },
  })
  bindShortcuts({
    prompt,
    help: () => {
      pages.open('help')
    },
    back: up,
    canGoBack: () => true,
  })
  bindPrompt(elements, pages, vim)
}
