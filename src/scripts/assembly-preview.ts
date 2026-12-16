import type { Layer } from './assembly-parts'
import { isLayer } from './assembly-parts'

type Preview = Readonly<{ layer: Layer | undefined; section: string }>

const findLink = (selector: string) =>
  document.querySelector<HTMLElement>(`.directory a${selector}`)

function findActiveSection(): string | undefined {
  const option = document.querySelector<HTMLElement>(
    '#commands [role="option"][aria-selected="true"]',
  )
  return (
    option?.dataset.target ?? document.querySelector('.destination:target')?.id
  )
}

function readPreview(): Preview {
  const section = findActiveSection()
  const link = section
    ? findLink(`[data-section="${CSS.escape(section)}"]`)
    : (findLink(':focus-visible') ?? findLink(':hover'))
  const layer = link?.dataset.layer
  return {
    layer: isLayer(layer) ? layer : undefined,
    section: section ?? link?.dataset.section ?? '',
  }
}

export function watchPreview(invalidate: () => void): () => Preview {
  let preview = readPreview()
  const update = () => {
    preview = readPreview()
    invalidate()
  }
  for (const link of document.querySelectorAll('.directory a')) {
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'])
      link.addEventListener(event, update)
  }
  document.querySelector('.prompt')?.addEventListener('commandpreview', update)
  window.addEventListener('hashchange', update)
  return () => preview
}
