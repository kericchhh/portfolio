import type { Layer } from './assembly-parts'
import { isLayer } from './assembly-parts'

type Preview = Readonly<{ layer: Layer | undefined; section: string }>

const findLink = (selector: string) =>
  document.querySelector<HTMLElement>(`.directory a${selector}`)

function readPreview(): Preview {
  const opened = document.querySelector('.destination:target')
  const link = opened
    ? findLink(`[data-section="${CSS.escape(opened.id)}"]`)
    : (findLink(':focus-visible') ?? findLink(':hover'))
  const layer = link?.dataset.layer
  return {
    layer: isLayer(layer) ? layer : undefined,
    section: opened?.id ?? link?.dataset.section ?? '',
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
  window.addEventListener('hashchange', update)
  return () => preview
}
