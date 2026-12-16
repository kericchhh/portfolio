import type { Cursor } from './directory-cursor'
import { createCursor } from './directory-cursor'
import type { Panels } from './directory-panels'
import { createPanels } from './directory-panels'
import { bindPrompt } from './directory-prompt'
import { createHomeNavigation } from './home-navigation'
import {
  hasModifier,
  isHandheld,
  isInspecting,
  isPlainClick,
} from './keyboard-target'
import { findPromptElements } from './prompt-elements'
import { focusOnPageShow } from './scroll-focus'
import { bindShortcuts } from './shortcuts'
import { createVimMode } from './vim-mode'

const arrivalKey = 'arrived'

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

function claimArrival(): boolean {
  try {
    if (sessionStorage.getItem(arrivalKey)) return false
    sessionStorage.setItem(arrivalKey, 'true')
    return true
  } catch {
    return false
  }
}

function showDesktopTip(): void {
  if (!isHandheld()) return
  const tip = document.getElementById('desktop-tip')
  if (!tip || !('showPopover' in tip)) return
  tip.showPopover()
  window.addEventListener(
    'hashchange',
    () => {
      tip.hidePopover()
    },
    { once: true },
  )
}

function markArrival(form: HTMLFormElement): void {
  if (location.hash || !claimArrival()) return
  showDesktopTip()
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  document.body.dataset.arriving = ''
  const settle = ({ animationName }: AnimationEvent) => {
    if (animationName === 'engage') delete document.body.dataset.arriving
  }
  form.addEventListener('animationend', settle)
  form.addEventListener('animationcancel', settle)
}

export function initDirectory(): void {
  const directory = document.querySelector<HTMLElement>('.directory')
  const elements = findPromptElements()
  if (!directory || !elements) return
  const { form, input } = elements
  const panels = createPanels(input)
  markArrival(form)
  const cursor = createCursor(directory)
  const navigation = createHomeNavigation(input, panels, cursor)
  const vim = createVimMode(elements, navigation)
  focusOnPageShow(panels.focus)
  bindLinks(panels)
  bindDirectory(directory, cursor)
  bindShortcuts({
    prompt: navigation.motions.prompt,
    help: () => {
      panels.open('help')
    },
    back: panels.close,
    canGoBack: () => panels.current() !== null && !isInspecting(),
  })
  bindPrompt(elements, panels, vim)
}
