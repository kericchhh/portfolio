function bindToggle(section: HTMLElement): void {
  const button = section.querySelector<HTMLButtonElement>('.skills-toggle')
  const label = button?.querySelector('.skills-toggle-label')
  if (!button || !label) return
  const show = (expanded: boolean) => {
    button.ariaExpanded = String(expanded)
    label.textContent = expanded ? 'See less' : 'See more'
    section.toggleAttribute('data-collapsed', !expanded)
  }
  show(false)
  button.hidden = false
  button.addEventListener('click', () => {
    show(button.ariaExpanded !== 'true')
  })
}

export function initSkills(): void {
  document.querySelectorAll<HTMLElement>('.skills').forEach(bindToggle)
}
