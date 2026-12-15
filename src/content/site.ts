import { existsSync } from 'node:fs'

import type { CollectionEntry } from 'astro:content'
import { getCollection, getEntry } from 'astro:content'

type Section = CollectionEntry<'sections'>

export const cvPage = '/cv/'

const reserved = [
  'top',
  'command',
  'local-time',
  'cd',
  'ls',
  'clear',
  'vim',
  'cv',
  'resume',
  'download',
]

const files = Object.keys(
  import.meta.glob('./sections/**/*.{md,mdx,markdown,txt}', {
    query: '?raw',
    caseSensitive: false,
  }),
)

function assertFiles(): void {
  for (const file of files) {
    if (/^\.\/sections\/[a-z][a-z0-9-]*\.md$/.test(file)) continue
    throw new Error(
      `Rename src/content/${file.slice(2)}. Put it directly in sections, start with a lowercase letter, use only lowercase letters, digits and hyphens, and end with .md`,
    )
  }
  if (!files.includes('./sections/help.md'))
    throw new Error('src/content/sections/help.md is required')
}

function assertUnique(names: string[]): void {
  const seen = new Set(reserved)
  for (const name of names) {
    if (seen.has(name))
      throw new Error(`"${name}" is reserved or used twice in src/content`)
    seen.add(name)
  }
}

function assertLinks(sections: Section[]): void {
  const targets = new Set(['top', ...sections.map(({ id }) => id)])
  for (const { id, rendered } of sections) {
    const html = rendered?.html ?? ''
    if (html.includes('data-footnote'))
      throw new Error(`Footnotes are not supported in sections/${id}.md`)
    for (const [, target = ''] of html.matchAll(/href="#([^"]*)"/g)) {
      if (!targets.has(target))
        throw new Error(`sections/${id}.md links to missing section #${target}`)
    }
  }
}

export async function getHome(): Promise<CollectionEntry<'home'>['data']> {
  const entry = await getEntry('home', 'home')
  if (!entry) throw new Error('src/content/home.yaml is missing')
  return entry.data
}

export async function getCv(): Promise<{
  entry: CollectionEntry<'cv'>
  file: string
}> {
  const entry = await getEntry('cv', 'cv')
  if (!entry) throw new Error('src/content/cv.md is missing')
  const { file } = entry.data
  if (!existsSync(`public/${file}`))
    throw new Error(`Put your CV at public/${file}`)
  return { entry, file: `/${file}` }
}

export async function getSections(): Promise<{
  all: Section[]
  listed: Section[]
}> {
  assertFiles()
  const { profiles } = await getHome()
  const position = ({ data }: Section) => data.order ?? Infinity
  const entries = await getCollection('sections')
  const listed = entries
    .filter(({ data }) => data.order !== undefined)
    .sort((a, b) => position(a) - position(b) || a.id.localeCompare(b.id))
  const hidden = entries.filter(({ data }) => data.order === undefined)
  const all = [...listed, ...hidden]
  assertUnique([
    ...all.map(({ id }) => id),
    ...profiles.flatMap(({ name, alias }) => (alias ? [name, alias] : [name])),
  ])
  assertLinks(all)
  return { all, listed }
}
