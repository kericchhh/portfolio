export type PromptElements = Readonly<{
  form: HTMLFormElement
  input: HTMLInputElement
  output: HTMLOutputElement
  toggle: HTMLButtonElement
}>

export function findPromptElements(): PromptElements | undefined {
  const form = document.querySelector<HTMLFormElement>('.prompt')
  const toggle = document.querySelector<HTMLButtonElement>('[data-vim]')
  const input = form?.querySelector('input')
  const output = form?.querySelector('output')
  if (!form || !input || !output || !toggle) return undefined
  return { form, input, output, toggle }
}
