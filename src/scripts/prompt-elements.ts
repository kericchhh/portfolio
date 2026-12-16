export type PromptElements = Readonly<{
  form: HTMLFormElement
  input: HTMLInputElement
  output: HTMLOutputElement
  toggle: HTMLButtonElement
  ghost: HTMLElement
  suggestions: HTMLElement
  list: HTMLElement
  detail: HTMLElement
}>

let latestReply: symbol | undefined

export function claimReply(): () => boolean {
  const reply = Symbol()
  latestReply = reply
  return () => latestReply === reply
}

function findSuggestionElements(form: HTMLFormElement) {
  const ghost = form.querySelector<HTMLElement>('.ghost')
  const suggestions = form.querySelector<HTMLElement>('.suggestions')
  const list = form.querySelector<HTMLElement>('[role="listbox"]')
  const detail = form.querySelector<HTMLElement>('.command-detail')
  if (!ghost || !suggestions || !list || !detail) return undefined
  return { ghost, suggestions, list, detail }
}

export function findPromptElements(): PromptElements | undefined {
  const form = document.querySelector<HTMLFormElement>('.prompt')
  const toggle = document.querySelector<HTMLButtonElement>('[data-vim]')
  const input = form?.querySelector('input')
  const output = form?.querySelector('output')
  if (!form || !input || !output || !toggle) return undefined
  const suggestionElements = findSuggestionElements(form)
  if (!suggestionElements) return undefined
  return { form, input, output, toggle, ...suggestionElements }
}
