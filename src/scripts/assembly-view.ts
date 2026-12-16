import type { Pose } from './assembly-pose'
import { maxZoom, minZoom } from './assembly-pose'

export type Elements = Readonly<{
  section: HTMLElement
  canvas: HTMLCanvasElement
  poster: HTMLImageElement
  status: HTMLElement
  inspection: HTMLElement
  buttons: ReadonlyMap<string, HTMLButtonElement>
}>

export function findElements(section: HTMLElement): Elements | undefined {
  const canvas = section.querySelector('canvas')
  const poster = section.querySelector('img')
  const status = section.querySelector<HTMLElement>('[role="status"]')
  const inspection = section.querySelector<HTMLElement>('.inspection')
  if (!canvas || !poster || !status || !inspection) return undefined

  const buttons = new Map<string, HTMLButtonElement>()
  for (const button of section.querySelectorAll('button')) {
    if (button.dataset.command) buttons.set(button.dataset.command, button)
  }
  return { section, canvas, poster, status, inspection, buttons }
}

function describePose(pose: Pose): string {
  const layers = pose.expanded ? 'Expanded' : 'Assembled'
  if (!pose.inspecting) return layers
  return `${layers}. Inspecting at ${String(Math.round(pose.zoom * 100))}%`
}

export function renderPose(elements: Elements, pose: Pose): void {
  const { section, status, inspection, buttons } = elements
  const expand = buttons.get('expand')
  const inspect = buttons.get('inspect')
  const zoomOut = buttons.get('zoom-out')
  const zoomIn = buttons.get('zoom-in')
  const message = describePose(pose)

  if (pose.inspecting) section.dataset.inspecting = 'true'
  else delete section.dataset.inspecting
  inspection.hidden = !pose.inspecting
  if (expand) expand.textContent = pose.expanded ? 'collapse' : 'expand'
  if (inspect) inspect.textContent = pose.inspecting ? 'exit' : 'inspect'
  if (zoomOut) zoomOut.ariaDisabled = String(pose.zoom <= minZoom)
  if (zoomIn) zoomIn.ariaDisabled = String(pose.zoom >= maxZoom)
  if (status.textContent !== message) status.textContent = message
}

export function setPending({ status, buttons }: Elements): void {
  const inspect = buttons.get('inspect')
  if (inspect) inspect.textContent = 'loading'
  status.textContent = 'Loading interactive view'
}

export function setReady(elements: Elements, ready: boolean): void {
  const { section, canvas, poster, buttons } = elements
  if (ready) section.dataset.ready = 'true'
  else delete section.dataset.ready
  canvas.inert = !ready
  poster.ariaHidden = ready ? 'true' : null
  for (const button of buttons.values()) button.disabled = !ready
}
