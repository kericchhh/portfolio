import type { Command } from './terminal-commands'

export type Suggestion = Command & Readonly<{ description: string }>

export const isSuggestion = (command: Command): command is Suggestion =>
  command.description !== undefined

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
