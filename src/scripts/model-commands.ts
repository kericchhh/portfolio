import { playCue } from './sound'

export type ModelCommand = 'inspect' | 'expand' | 'collapse' | 'reset'

export type Report = (text: string) => void

type Runner = (command: ModelCommand, report: Report) => void

export const modelUnavailable = 'Interactive view unavailable'

let runner: Runner | undefined

export const hasModel = (): boolean =>
  document.querySelector('.assembly') !== null

export function registerModel(run: Runner): void {
  runner = run
}

export function runModelCommand(command: ModelCommand, report: Report): void {
  if (runner) {
    runner(command, report)
    return
  }
  playCue('miss')
  report(modelUnavailable)
}
