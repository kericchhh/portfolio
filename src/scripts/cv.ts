import { keepScrollable } from './cv-focus'
import type { Panels } from './directory-panels'
import { bindPrompt } from './directory-prompt'
import { findPromptElements } from './prompt-elements'
import { bindShortcuts } from './shortcuts'
import { createVimMode } from './vim-mode'
import type { Navigation } from './vim-navigation'

const scrollStep = 96

const goHome = (): void => {
  location.assign('/')
}

const pages: Panels = {
  has: () => false,
  current: () => null,
  focus: () => undefined,
  open: (id) => {
    location.assign(`/#${id}`)
  },
  close: goHome,
}

function findScroller(body: HTMLElement): Element {
  const scrolls = (element: Element) =>
    element.scrollHeight > element.clientHeight &&
    /auto|scroll/.test(getComputedStyle(element).overflowY)
  const candidates = [body, body.closest('.cv')]
  return (
    candidates.find((element) => element && scrolls(element)) ??
    document.documentElement
  )
}

function createNavigation(body: HTMLElement, prompt: () => void): Navigation {
  const scrollTo = (top: number) => {
    findScroller(body).scrollTo({ top, behavior: 'instant' })
  }
  const scrollBy = (top: number) => {
    findScroller(body).scrollBy({ top, behavior: 'instant' })
  }
  return {
    focus: () => {
      body.focus({ preventScroll: true })
    },
    motions: {
      next: () => {
        scrollBy(scrollStep)
      },
      previous: () => {
        scrollBy(-scrollStep)
      },
      first: () => {
        scrollTo(0)
      },
      last: () => {
        scrollTo(findScroller(body).scrollHeight)
      },
      left: goHome,
      right: () => undefined,
      prompt,
    },
  }
}

export function initCv(): void {
  const body = document.querySelector<HTMLElement>('.cv-body')
  const elements = findPromptElements()
  if (!body || !elements) return
  const { input } = elements
  const prompt = () => {
    input.focus()
  }
  const vim = createVimMode(elements, createNavigation(body, prompt))
  bindShortcuts({
    prompt,
    help: () => {
      pages.open('help')
    },
    back: goHome,
    canGoBack: () => true,
  })
  bindPrompt(elements, pages, vim)
  keepScrollable(body)
}
