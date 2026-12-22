import { readdirSync } from 'node:fs'

import type { CollectionEntry } from 'astro:content'
import { getCollection, getEntry } from 'astro:content'

import type { Layer } from '../scripts/assembly-parts'
import { listReservedWords } from '../scripts/terminal-commands'
import { assertLinks } from './links'
import { byOrder } from './order'
import { getProjects } from './work'

type Section = CollectionEntry<'sections'>

type Profile = CollectionEntry<'home'>['data']['profiles'][number]

type Place = Profile['places'][number]

type Cv = Readonly<{ entry: CollectionEntry<'cv'>; file: string | undefined }>

type Destination = Readonly<{
  id: string
  page?: string | undefined
  layer?: Layer | undefined
}>

const cvPage = '/cv/'

const reserved = [
  'top',
  'command',
  'commands',
  'command-detail',
  'local-time',
  'desktop-tip',
  ...listReservedWords(),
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

function assertFootnotes(sections: Section[]): void {
  for (const { id, rendered } of sections) {
    if (rendered?.html.includes('data-footnote'))
      throw new Error(`Footnotes are not supported in sections/${id}.md`)
  }
}

function findCvFile(): string | undefined {
  const files = readdirSync('public').filter((name) => /\.pdf$/i.test(name))
  if (files.length > 1)
    throw new Error(`Keep only your CV in public. Found ${files.join(', ')}`)
  return files[0] && `/${encodeURIComponent(files[0])}`
}

export async function getHome(): Promise<CollectionEntry<'home'>['data']> {
  const entry = await getEntry('home', 'home')
  if (!entry) throw new Error('src/content/home.md is missing')
  return entry.data
}

export async function getProfiles(place: Place): Promise<Profile[]> {
  const { profiles } = await getHome()
  return profiles.filter(({ places }) => places.includes(place))
}

export async function getCv(): Promise<Cv | undefined> {
  const [entry] = await getCollection('cv')
  return entry && { entry, file: findCvFile() }
}

export const skillsId = 'skills'

function skillsAnchor({ entry }: Cv) {
  if (entry.data.skills.length === 0) return []
  const html = `<h2 id="${skillsId}">`
  return [{ id: skillsId, collection: 'cv', data: {}, rendered: { html } }]
}

async function assertContent(all: Section[], cv?: Cv): Promise<void> {
  const projects = await getProjects()
  assertFootnotes(all)
  assertLinks([
    { path: '/', entries: all },
    { path: '/work/', entries: [] },
    ...projects.map(({ page, entry }) => ({ path: page, entries: [entry] })),
    ...(cv ? [{ path: cvPage, entries: [cv.entry, ...skillsAnchor(cv)] }] : []),
  ])
}

export async function getSections(): Promise<{
  all: Section[]
  listed: Section[]
}> {
  assertFiles()
  const { profiles } = await getHome()
  const entries = await getCollection('sections')
  const listed = entries
    .filter(({ data }) => data.order !== undefined)
    .sort(byOrder)
  const hidden = entries.filter(({ data }) => data.order === undefined)
  const all = [...listed, ...hidden]
  assertUnique([
    ...all.map(({ id }) => id),
    ...profiles.flatMap(({ name, alias }) => (alias ? [name, alias] : [name])),
  ])
  await assertContent(all, await getCv())
  return { all, listed }
}

export async function getDestinations(): Promise<Destination[]> {
  const { listed } = await getSections()
  const sections = listed.map(({ id, data: { page, layer } }) => ({
    id,
    page,
    layer,
  }))
  if (!(await getCv())) return sections
  return [...sections, { id: 'cv', page: cvPage, layer: 'slot' }]
}
