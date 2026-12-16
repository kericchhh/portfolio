import { createCursor } from './directory-cursor'
import { bindPage } from './page-navigation'
import { findPromptElements } from './prompt-elements'
import { keepScrollable } from './scroll-focus'

export function initWorkList(): void {
  const main = document.querySelector<HTMLElement>('.work')
  const list = main?.querySelector<HTMLElement>('.project-list')
  const elements = findPromptElements()
  if (!main || !list || !elements) return
  const { focus, captureHover, move, open } = createCursor(list)
  bindPage(elements, {
    parent: '/',
    focus,
    captureHover,
    motions: {
      next: () => {
        move(1)
      },
      previous: () => {
        move(-1)
      },
      first: () => {
        move(-Infinity)
      },
      last: () => {
        move(Infinity)
      },
      right: open,
    },
  })
  keepScrollable(main)
}
