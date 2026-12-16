import type { ModelCommand } from './model-commands.ts'
import { listCommands, openSection } from './terminal-commands.ts'
import type { Suggestion } from './terminal-suggestions.ts'
import {
  isSuggestion,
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

function changeDirectory(path: string, data: TerminalData): Result {
  if (/^\.\.\/?$/.test(path)) return { type: 'up' }
  const name = path
    .toLowerCase()
    .replace(/^(?:~|\.{1,2})?\//, '')
    .replace(/\/$/, '')
  if (['', '~', '..'].includes(name)) return { type: 'index' }
  if (data.sections.includes(name)) return openSection(name, data)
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
  const commands = listCommands(data)
  const results = new Map(commands.map(({ name, result }) => [name, result]))
  const suggestions = commands.filter(isSuggestion)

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
      return results.get(name) ?? miss(`command not found: ${input}. Try help.`)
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
