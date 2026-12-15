export type Profile = Readonly<{ name: string; url: string; alias?: string }>

export type TerminalData = Readonly<{
  sections: readonly string[]
  profiles: readonly Profile[]
  cv?: Readonly<{ page: string; file: string }>
}>

export type Result =
  | { type: 'open'; target: string }
  | { type: 'index' }
  | { type: 'vim' }
  | { type: 'visit'; url: string }
  | { type: 'download'; url: string }
  | { type: 'print'; text: string }

type Terminal = Readonly<{
  execute: (line: string) => Result
  complete: (line: string) => string | undefined
}>

const print = (text: string): Result => ({ type: 'print', text })

function createCommands({ sections, profiles, cv }: TerminalData) {
  const commands = new Map<string, Result>()
  for (const target of sections) commands.set(target, { type: 'open', target })
  for (const { name, alias, url } of profiles) {
    commands.set(name, { type: 'visit', url })
    if (alias) commands.set(alias, { type: 'visit', url })
  }
  if (cv) {
    for (const name of ['cv', 'resume'])
      commands.set(name, { type: 'visit', url: cv.page })
    for (const name of ['download', 'download cv', 'download resume'])
      commands.set(name, { type: 'download', url: cv.file })
  }
  const listed = cv ? [...sections, 'cv'] : sections
  commands.set('help', { type: 'open', target: 'help' })
  commands.set('?', { type: 'open', target: 'help' })
  commands.set('ls', print(listed.map((name) => `${name}/`).join(' ')))
  commands.set('vim', { type: 'vim' })
  commands.set('clear', print(''))
  return commands
}

function changeDirectory(path: string, { sections, cv }: TerminalData): Result {
  const name = path
    .toLowerCase()
    .replace(/^(?:~|\.{1,2})?\//, '')
    .replace(/\/$/, '')
  if (['', '~', '..'].includes(name)) return { type: 'index' }
  if (cv && name === 'cv') return { type: 'visit', url: cv.page }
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
  const { sections, profiles, cv } = data
  const commands = createCommands(data)
  const completions = [
    ...sections,
    ...sections.map((name) => `cd ${name}`),
    ...profiles.map(({ name }) => name),
    ...(cv ? ['cv', 'cd cv', 'resume', 'download cv'] : []),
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
        return changeDirectory(rest.join(' '), data)
      const name = input
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .replace(/^\.?\//, '')
        .replace(/\/$/, '')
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
