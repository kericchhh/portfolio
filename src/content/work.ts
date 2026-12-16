import { existsSync } from 'node:fs'

import type { ImageMetadata } from 'astro'
import type { CollectionEntry } from 'astro:content'
import { getCollection } from 'astro:content'

import placeholder from '../components/project-placeholder.svg'
import { byOrder } from './order'

type Entry = CollectionEntry<'projects'>

export type Project = Entry['data'] &
  Readonly<{ entry: Entry; page: string; art: ImageMetadata }>

const images = Object.entries(
  import.meta.glob<ImageMetadata>('./projects/*.{svg,png,jpg,jpeg,webp,avif}', {
    eager: true,
    import: 'default',
    caseSensitive: false,
  }),
)

const withoutExtension = (path = '') => path.replace(/^.*\/|\.[^.]+$/g, '')

function findArt({ filePath }: Entry): ImageMetadata {
  const name = withoutExtension(filePath)
  const match = images.find(([path]) => withoutExtension(path) === name)
  return match?.[1] ?? placeholder
}

export function findIcon(name: string): string | undefined {
  const file = name.toLowerCase().replace(/[ .]/g, '-')
  const icon = `/tech/${file}.svg`
  return existsSync(`public${icon}`) ? icon : undefined
}

export async function getProjects(): Promise<Project[]> {
  const entries = await getCollection('projects')
  return entries.sort(byOrder).map((entry) => ({
    ...entry.data,
    entry,
    page: `/work/${entry.id}/`,
    art: findArt(entry),
  }))
}
