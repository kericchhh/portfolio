import type { ModelCommand } from './model-commands.ts'
import type { Suggestion } from './terminal-suggestions.ts'
import {
  listSuggestions,
  matchSuggestions,
  suggestCommands,
} from './terminal-suggestions.ts'

export type { Suggestion }

export type Profile = Readonly<{ name: string; url: string; alias?: string }>

export type TerminalData = Readonly<{
  sections: readonly string[]
  profiles: readonly Profile[]
  pages?: ReadonlyMap<string, string>
  contacts?: readonly string[]
  email?: string
  cvFile?: string
  handle?: string
  hasModel?: boolean
}>

export type Result =
  | { type: 'open'; target: string }
  | { type: 'index' }
  | { type: 'up' }
  | { type: 'vim' }
  | { type: 'visit'; url: string }
  | { type: 'download'; url: string }
  | { type: 'copy'; text: string }
  | { type: 'fetch' }
  | { type: 'model'; command: ModelCommand }
  | { type: 'sound'; enabled?: boolean }
  | { type: 'print'; text: string; failed?: true }

type Terminal = Readonly<{
  execute: (line: string) => Result
  complete: (line: string) => string | undefined
  suggest: (line: string) => Suggestion[]
}>

const print = (text: string): Result => ({ type: 'print', text })
const miss = (text: string): Result => ({ type: 'print', text, failed: true })

function destination(target: string, { pages }: TerminalData): Result {
  const url = pages?.get(target)
  return url ? { type: 'visit', url } : { type: 'open', target }
}

function createContacts({ profiles, contacts = [], email }: TerminalData) {
  const commands = new Map<string, Result>()
  if (email)
    commands.set('contact email', { type: 'visit', url: `mailto:${email}` })
  for (const { name, alias, url } of profiles) {
    if (!contacts.includes(name)) continue
    commands.set(`contact ${name}`, { type: 'visit', url })
    if (alias) commands.set(`contact ${alias}`, { type: 'visit', url })
  }
  return commands
}

function addModelCommands(commands: Map<string, Result>): void {
  const names: ModelCommand[] = ['inspect', 'expand', 'collapse', 'reset']
  for (const command of names) commands.set(command, { type: 'model', command })
}

function createCommands(data: TerminalData) {
  const { sections, profiles, email, cvFile, handle } = data
  const commands = createContacts(data)
  for (const target of sections) commands.set(target, destination(target, data))
  for (const { name, alias, url } of profiles) {
    commands.set(name, { type: 'visit', url })
    if (alias) commands.set(alias, { type: 'visit', url })
  }
  if (sections.includes('cv')) commands.set('resume', destination('cv', data))
  if (email) {
    commands.set('email', { type: 'visit', url: `mailto:${email}` })
    commands.set('copy email', { type: 'copy', text: email })
  }
  if (cvFile) {
    for (const name of ['download', 'download cv', 'download resume'])
      commands.set(name, { type: 'download', url: cvFile })
  }
  if (data.hasModel) addModelCommands(commands)
  if (handle) {
    commands.set('whoami', print(handle))
    commands.set('neofetch', { type: 'fetch' })
  }
  commands.set('help', { type: 'open', target: 'help' })
  commands.set('?', { type: 'open', target: 'help' })
  commands.set('ls', print(sections.map((name) => `${name}/`).join(' ')))
  commands.set('sound', { type: 'sound' })
  commands.set('sound on', { type: 'sound', enabled: true })
  commands.set('sound off', { type: 'sound', enabled: false })
  commands.set('vim', { type: 'vim' })
  commands.set('clear', print(''))
  return commands
}

function changeDirectory(path: string, data: TerminalData): Result {
  if (/^\.\.\/?$/.test(path)) return { type: 'up' }
  const name = path
    .toLowerCase()
    .replace(/^(?:~|\.{1,2})?\//, '')
    .replace(/\/$/, '')
  if (['', '~', '..'].includes(name)) return { type: 'index' }
  if (data.sections.includes(name)) return destination(name, data)
  return miss(`cd: no such directory: ${path}`)
}

function completeFrom(
  suggestions: readonly Suggestion[],
  line: string,
): string | undefined {
  const input = line.trimStart().toLowerCase()
  if (!input) return undefined
  const matches = matchSuggestions(suggestions, line).map(({ name }) => name)
  const [first] = matches
  if (!first) return undefined

  let prefix = first
  while (!matches.every((name) => name.startsWith(prefix))) {
    prefix = prefix.slice(0, -1)
  }
  return prefix.length > input.length ? prefix : undefined
}

export function createTerminal(data: TerminalData): Terminal {
  const commands = createCommands(data)
  const suggestions = listSuggestions(data)

  return {
    execute(line) {
      const input = line.trim()
      if (!input) return print('')
      const [command = '', ...rest] = input.split(/\s+/)
      if (command.toLowerCase() === 'cd')
        return changeDirectory(rest.join(' '), data)
      if (command.toLowerCase() === 'sudo')
        return miss('Permission denied. Nice try.')
      const name = input
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .replace(/^\.?\//, '')
        .replace(/\/$/, '')
      return (
        commands.get(name) ?? miss(`command not found: ${input}. Try help.`)
      )
    },
    complete: (line) => completeFrom(suggestions, line),
    suggest: (line) => suggestCommands(suggestions, line),
  }
}

export function createHistory() {
  const entries: string[] = []
  let position = 0
  let draft = ''

  return {
    add(line: string): void {
      if (line.trim() && entries.at(-1) !== line) entries.push(line)
      position = entries.length
    },
    move(step: -1 | 1, current: string): string | undefined {
      const next = position + step
      if (next < 0 || next > entries.length) return undefined
      if (position === entries.length) draft = current
      position = next
      return entries[position] ?? draft
    },
  }
}
