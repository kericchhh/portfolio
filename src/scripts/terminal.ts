export type Profile = Readonly<{ name: string; url: string; alias?: string }>

export type TerminalData = Readonly<{
  sections: readonly string[]
  profiles: readonly Profile[]
}>

export type Result =
  | { type: 'open'; target: string }
  | { type: 'index' }
  | { type: 'vim' }
  | { type: 'visit'; url: string }
  | { type: 'print'; text: string }

export type Terminal = Readonly<{
  execute: (line: string) => Result
  complete: (line: string) => string | undefined
}>

const print = (text: string): Result => ({ type: 'print', text })

function createCommands({ sections, profiles }: TerminalData) {
  const commands = new Map<string, Result>()
  for (const target of sections) commands.set(target, { type: 'open', target })
  for (const { name, alias, url } of profiles) {
    commands.set(name, { type: 'visit', url })
    if (alias) commands.set(alias, { type: 'visit', url })
  }
  commands.set('help', { type: 'open', target: 'help' })
  commands.set('?', { type: 'open', target: 'help' })
  commands.set('ls', print(sections.map((name) => `${name}/`).join(' ')))
  commands.set('vim', { type: 'vim' })
  commands.set('clear', print(''))
  return commands
}

function changeDirectory(path: string, sections: readonly string[]): Result {
  const name = path
    .toLowerCase()
    .replace(/^(?:~|\.{1,2})?\//, '')
    .replace(/\/$/, '')
  if (['', '~', '..'].includes(name)) return { type: 'index' }
  if (sections.includes(name)) return { type: 'open', target: name }
  return print(`cd: no such directory: ${path}`)
}

function completeFrom(names: string[], line: string): string | undefined {
  const input = line.trimStart().toLowerCase()
  if (!input) return undefined
  const matches = names.filter((name) => name.startsWith(input))
  const [first] = matches
  if (!first) return undefined

  let prefix = first
  while (!matches.every((name) => name.startsWith(prefix))) {
    prefix = prefix.slice(0, -1)
  }
  return prefix.length > input.length ? prefix : undefined
}

export function createTerminal(data: TerminalData): Terminal {
  const { sections, profiles } = data
  const commands = createCommands(data)
  const completions = [
    ...sections,
    ...sections.map((name) => `cd ${name}`),
    ...profiles.map(({ name }) => name),
    'help',
    'ls',
    'clear',
    'vim',
  ]

  return {
    execute(line) {
      const input = line.trim()
      if (!input) return print('')
      const [command = '', ...rest] = input.split(/\s+/)
      if (command.toLowerCase() === 'cd')
        return changeDirectory(rest.join(' '), sections)
      const name = input.toLowerCase().replace(/^\.\//, '').replace(/\/$/, '')
      return (
        commands.get(name) ?? print(`command not found: ${input}. Try help.`)
      )
    },
    complete: (line) => completeFrom(completions, line),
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
