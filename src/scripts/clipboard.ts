import { playCue } from './sound'

export async function copyText(text: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(text)
    playCue('copy')
    return 'copied'
  } catch {
    playCue('miss')
    return 'could not copy'
  }
}
