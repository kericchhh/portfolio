import { copyText } from './clipboard'
import { runModelCommand } from './model-commands'
import type { PromptElements } from './prompt-elements'
import { claimReply } from './prompt-elements'
import { controlSound, playCue } from './sound'
import type { Result } from './terminal'

const cuedElsewhere: readonly Result['type'][] = ['copy', 'model', 'sound']

export function playResult(result: Result): void {
  if (cuedElsewhere.includes(result.type)) return
  const failed = result.type === 'print' && result.failed
  playCue(failed ? 'miss' : 'confirm')
}

function showFetch({ form, output }: PromptElements): void {
  const template = form.querySelector<HTMLTemplateElement>(
    'template[data-fetch]',
  )
  if (!template) return
  output.replaceChildren(template.content.cloneNode(true))
}

export function createOutput(elements: PromptElements) {
  const { form, input, output } = elements

  const reveal = () => {
    if (output.hasChildNodes() && document.activeElement === input)
      form.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }

  const copy = async (text: string, isLatest: () => boolean) => {
    const message = await copyText(text)
    if (!isLatest()) return
    output.textContent = `${message} ${text}`
    reveal()
  }

  return (result: Result): void => {
    const isLatest = claimReply()
    output.textContent = result.type === 'print' ? result.text : ''
    if (result.type === 'fetch') showFetch(elements)
    if (result.type === 'copy') void copy(result.text, isLatest)
    if (result.type === 'sound') {
      output.textContent = controlSound(result.enabled)
      playCue('confirm')
    }
    if (result.type === 'model') {
      runModelCommand(result.command, (text) => {
        if (isLatest()) output.textContent = text
      })
    }
    reveal()
  }
}
