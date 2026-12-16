import { bindPage } from './page-navigation'
import { findPromptElements } from './prompt-elements'
import { keepScrollable } from './scroll-focus'

const scrollStep = 96

const scrolls = (element: Element): boolean =>
  element.scrollHeight > element.clientHeight &&
  /auto|scroll/.test(getComputedStyle(element).overflowY)

function findScroller(body: HTMLElement): Element {
  let element: Element | null = body
  while (element && !scrolls(element)) element = element.parentElement
  return element ?? document.documentElement
}

function createMotions(body: HTMLElement) {
  const scrollTo = (top: number) => {
    findScroller(body).scrollTo({ top, behavior: 'instant' })
  }
  const scrollBy = (top: number) => {
    findScroller(body).scrollBy({ top, behavior: 'instant' })
  }
  return {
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
    right: () => undefined,
  }
}

export function initReadingPage(selector: string, parent: string): void {
  const body = document.querySelector<HTMLElement>(selector)
  const elements = findPromptElements()
  if (!body || !elements) return
  const focus = () => {
    body.focus({ preventScroll: true })
  }
  bindPage(elements, { parent, focus, motions: createMotions(body) })
  keepScrollable(body)
}
