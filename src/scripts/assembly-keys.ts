import type { Action } from './assembly-pose'

export const controlActions: ReadonlyMap<string, Action> = new Map<
  string,
  Action
>([
  ['expand', { type: 'expand' }],
  ['inspect', { type: 'inspect' }],
  ['exit', { type: 'exit' }],
  ['zoom-out', { type: 'zoom', delta: -0.25 }],
  ['zoom-in', { type: 'zoom', delta: 0.25 }],
  ['reset', { type: 'reset' }],
])

const canvasKeys: ReadonlyMap<string, string> = new Map([
  ['enter', 'inspect'],
  ['e', 'expand'],
  ['r', 'reset'],
  ['-', 'zoom-out'],
  ['+', 'zoom-in'],
  ['=', 'zoom-in'],
])

export function readCanvasKey(event: KeyboardEvent): string | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined
  return canvasKeys.get(event.key.toLowerCase())
}
