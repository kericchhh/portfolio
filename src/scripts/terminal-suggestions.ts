import type { TerminalData } from './terminal'

export type Suggestion = Readonly<{
  name: string
  description: string
  detail?: string
  target?: string
}>

const cdUsage = 'cd <section> opens a section. cd .. goes up. cd ~ goes home.'

const sectionDescriptions = new Map([
  ['work', 'Browse selected projects'],
  ['about', 'Read about my background'],
  ['experience', 'See my work history'],
  ['contact', 'Find ways to reach me'],
  ['cv', 'Read my full CV'],
])

const brands = new Map([
  ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'],
])

const modelSuggestions: readonly Suggestion[] = [
  { name: 'inspect', description: 'Focus the model and enable zoom' },
  { name: 'expand', description: 'Separate the model parts' },
  { name: 'collapse', description: 'Reassemble the model' },
  { name: 'reset', description: 'Restore the opening view' },
]

const generalSuggestions: readonly Suggestion[] = [
  { name: 'help', description: 'Show available commands' },
  {
    name: 'sound',
    description: 'Check the sound setting',
    detail: 'sound on and sound off change it.',
  },
  { name: 'sound on', description: 'Turn sound on' },
  { name: 'sound off', description: 'Turn sound off' },
  { name: 'ls', description: 'List all sections' },
  { name: 'clear', description: 'Clear the output' },
  {
    name: 'vim',
    description: 'Toggle Vim navigation',
    detail: 'Use h j k l to move, gg or G to jump and : to type.',
  },
]

const describeSection = (name: string): string =>
  sectionDescriptions.get(name) ?? `Open the ${name} section`

const formatBrand = (name: string): string =>
  brands.get(name) ?? name.charAt(0).toUpperCase() + name.slice(1)

function listSections({ sections }: TerminalData): Suggestion[] {
  return [
    ...sections.map((name) => ({
      name,
      description: describeSection(name),
      target: name,
    })),
    ...sections.map((name) => ({
      name: `cd ${name}`,
      description: describeSection(name),
      detail: cdUsage,
      target: name,
    })),
  ]
}

function listContacts({ contacts = [], email }: TerminalData): Suggestion[] {
  return [
    ...(email
      ? [{ name: 'contact email', description: 'Write me an email' }]
      : []),
    ...contacts.map((name) => ({
      name: `contact ${name}`,
      description: `Contact me on ${formatBrand(name)}`,
    })),
  ]
}

export function listSuggestions(data: TerminalData): Suggestion[] {
  const { sections, profiles, email, cvFile, handle } = data
  return [
    ...listSections(data),
    ...profiles.map(({ name }) => ({
      name,
      description: `Visit my ${formatBrand(name)} profile`,
    })),
    ...(sections.includes('cv')
      ? [{ name: 'resume', description: describeSection('cv'), target: 'cv' }]
      : []),
    ...listContacts(data),
    ...(email
      ? [
          { name: 'email', description: 'Write me an email' },
          { name: 'copy email', description: 'Copy my email address' },
        ]
      : []),
    ...(cvFile
      ? [{ name: 'download cv', description: 'Download my CV as a PDF' }]
      : []),
    ...(handle
      ? [
          { name: 'whoami', description: 'Show my handle' },
          { name: 'neofetch', description: 'Show my profile and site credits' },
        ]
      : []),
    ...(data.hasModel ? modelSuggestions : []),
    ...generalSuggestions,
  ]
}

export function matchSuggestions(
  suggestions: readonly Suggestion[],
  line: string,
): Suggestion[] {
  const input = line.trimStart().toLowerCase()
  return suggestions.filter(({ name }) => name.startsWith(input))
}

function isOneEditAway(input: string, name: string): boolean {
  let start = 0
  while (start < input.length && input[start] === name[start]) start += 1
  const typed = input.slice(start)
  const expected = name.slice(start)
  const swapped = expected.charAt(1) + expected.charAt(0) + expected.slice(2)
  return (
    typed.slice(1) === expected ||
    typed === expected.slice(1) ||
    typed.slice(1) === expected.slice(1) ||
    typed === swapped
  )
}

export function suggestCommands(
  suggestions: readonly Suggestion[],
  line: string,
): Suggestion[] {
  const matches = matchSuggestions(suggestions, line)
  const input = line.trim().toLowerCase()
  if (matches.length || input.length < 3) return matches
  const related = suggestions.filter(({ name }) => name.includes(input))
  if (related.length) return related
  return suggestions.filter(({ name }) => isOneEditAway(input, name))
}
