export const hasModifier = (event: KeyboardEvent | MouseEvent): boolean =>
  event.altKey || event.ctrlKey || event.metaKey

export const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !event.shiftKey && !hasModifier(event)

export const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'))

export const isHandheld = (): boolean =>
  matchMedia('(width <= 760px) and (hover: none) and (pointer: coarse)').matches

export const isInspecting = (): boolean =>
  document.querySelector('.assembly[data-inspecting]') !== null

export function focusVisibly(element: HTMLElement | null | undefined): void {
  element?.focus({ preventScroll: true })
  element?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
}
