import type { Profile, Result, TerminalData } from './terminal'

export type Command = Readonly<{
  name: string
  result: Result
  description?: string | undefined
  detail?: string | undefined
  target?: string
}>

const cdUsage = 'cd <section> opens a section. cd .. goes up. cd ~ goes home.'
const vimUsage = 'Use h j k l to move, gg or G to jump and : to type.'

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

const define = (
  name: string,
  result: Result,
  description?: string,
  detail?: string,
): Command => ({ name, result, description, detail })

const openHelp: Result = { type: 'open', target: 'help' }

const helpCommands: readonly Command[] = [
  define('help', openHelp, 'Show available commands'),
  define('?', openHelp),
]

const modelCommands: readonly Command[] = [
  define(
    'inspect',
    { type: 'model', command: 'inspect' },
    'Focus the model and enable zoom',
  ),
  define(
    'expand',
    { type: 'model', command: 'expand' },
    'Separate the model parts',
  ),
  define(
    'collapse',
    { type: 'model', command: 'collapse' },
    'Reassemble the model',
  ),
  define(
    'reset',
    { type: 'model', command: 'reset' },
    'Restore the opening view',
  ),
]

const generalCommands = (sections: readonly string[]): Command[] => [
  define(
    'sound',
    { type: 'sound' },
    'Check the sound setting',
    'sound on and sound off change it.',
  ),
  define('sound on', { type: 'sound', enabled: true }, 'Turn sound on'),
  define('sound off', { type: 'sound', enabled: false }, 'Turn sound off'),
  define(
    'ls',
    { type: 'print', text: sections.map((name) => `${name}/`).join(' ') },
    'List all sections',
  ),
  define('clear', { type: 'print', text: '' }, 'Clear the output'),
  define('vim', { type: 'vim' }, 'Toggle Vim navigation', vimUsage),
]

const writeEmail = (name: string, email: string): Command =>
  define(name, { type: 'visit', url: `mailto:${email}` }, 'Write me an email')

const emailCommands = (email: string): Command[] => [
  writeEmail('email', email),
  define('copy email', { type: 'copy', text: email }, 'Copy my email address'),
]

const downloadCommands = (url: string): Command[] => [
  define('download cv', { type: 'download', url }, 'Download my CV as a PDF'),
  define('download resume', { type: 'download', url }),
  define('download', { type: 'download', url }),
]

const handleCommands = (handle: string): Command[] => [
  define('whoami', { type: 'print', text: handle }, 'Show my handle'),
  define('neofetch', { type: 'fetch' }, 'Show my profile and site credits'),
]

const formatBrand = (name: string): string =>
  brands.get(name) ?? name.charAt(0).toUpperCase() + name.slice(1)

export function openSection(target: string, { pages }: TerminalData): Result {
  const url = pages?.get(target)
  return url ? { type: 'visit', url } : { type: 'open', target }
}

function sectionCommand(
  name: string,
  target: string,
  data: TerminalData,
  detail?: string,
): Command {
  const description =
    sectionDescriptions.get(target) ?? `Open the ${target} section`
  return {
    ...define(name, openSection(target, data), description, detail),
    target,
  }
}

const visitProfile =
  (prefix: string, describe: (brand: string) => string) =>
  ({ name, alias, url }: Profile): Command[] => [
    define(prefix + name, { type: 'visit', url }, describe(formatBrand(name))),
    ...(alias ? [define(prefix + alias, { type: 'visit', url })] : []),
  ]

export function listCommands(data: TerminalData): Command[] {
  const { sections, profiles, contacts = [], email } = data
  const { cvFile, handle, hasModel } = data
  const reachable = profiles.filter(({ name }) => contacts.includes(name))
  return [
    ...sections.map((name) => sectionCommand(name, name, data)),
    ...sections.map((name) =>
      sectionCommand(`cd ${name}`, name, data, cdUsage),
    ),
    ...profiles.flatMap(
      visitProfile('', (brand) => `Visit my ${brand} profile`),
    ),
    ...(sections.includes('cv') ? [sectionCommand('resume', 'cv', data)] : []),
    ...(email ? [writeEmail('contact email', email)] : []),
    ...reachable.flatMap(
      visitProfile('contact ', (brand) => `Contact me on ${brand}`),
    ),
    ...(email ? emailCommands(email) : []),
    ...(cvFile ? downloadCommands(cvFile) : []),
    ...(handle ? handleCommands(handle) : []),
    ...(hasModel ? modelCommands : []),
    ...helpCommands,
    ...generalCommands(sections),
  ]
}

export function listReservedWords(): string[] {
  const commands = [
    ...emailCommands(''),
    ...downloadCommands(''),
    ...handleCommands(''),
    ...modelCommands,
    ...generalCommands([]),
  ]
  const words = commands.map(({ name }) => name.replace(/ .*/, ''))
  return ['cd', 'sudo', 'cv', 'resume', ...words]
}
