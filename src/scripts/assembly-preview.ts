import type { MeshPhongMaterial, Object3D } from 'three'

const offsets = new Map([
  ['top', [0, 0, 0, 0, 0.54]],
  ['middle', [0, -0.31, 0, 0.31, 0]],
  ['core', [0, 0, -0.64, 0, 0]],
  ['base', [-0.56, 0, 0, 0, 0]],
  ['all', [-0.22, 0.14, -0.26, 0.16, 0.24]],
])

export function previewLink(canvas: HTMLCanvasElement, invalidate: () => void) {
  let manual = false
  let active = ''
  function update() {
    const link =
      document.querySelector<HTMLElement>('.directory a:focus-visible') ??
      document.querySelector<HTMLElement>('.directory a:hover')
    const opened = location.hash
      ? document.querySelector<HTMLElement>(
          `.directory a[href="${CSS.escape(location.hash)}"]`,
        )
      : link
    active = manual ? '' : (opened?.dataset.layer ?? '')
    invalidate()
  }
  for (const link of document.querySelectorAll('.directory a')) {
    for (const event of ['pointerenter', 'pointerleave', 'focus', 'blur'])
      link.addEventListener(event, update)
  }
  window.addEventListener('hashchange', update)
  canvas.addEventListener('assembly-manual', () => {
    manual = true
    update()
  })
  canvas.addEventListener('assembly-reset', () => {
    manual = false
    update()
  })
  update()
  return (deck: number) => offsets.get(active)?.[deck] ?? 0
}

export function previewLayer(
  part: Object3D,
  material: MeshPhongMaterial,
  deck: number,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let slide = 0
  return (offset: (deck: number) => number, elapsed: number) => {
    const target = offset(deck)
    const gap = target - slide
    slide =
      reduced.matches || Math.abs(gap) < 0.001
        ? target
        : slide + gap * (1 - Math.exp(-elapsed / 82))
    if (!reduced.matches) {
      part.position.x += slide * 0.71
      part.position.z -= slide * 0.71
    }
    material.emissive.setScalar(Math.abs(slide) * 0.047)
    return slide !== target
  }
}
