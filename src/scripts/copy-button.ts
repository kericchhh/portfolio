import { copyText } from './clipboard'

function bindCopyButton(button: HTMLButtonElement): void {
  const status = button.parentElement?.querySelector('[data-copy-status]')
  const { copy } = button.dataset
  if (!status || !copy) return
  button.hidden = false
  button.addEventListener('click', () => {
    status.textContent = ''
    void copyText(copy).then((message) => {
      status.textContent = message
    })
  })
}

export function initCopyButtons(): void {
  document
    .querySelectorAll<HTMLButtonElement>('button[data-copy]')
    .forEach(bindCopyButton)
}
