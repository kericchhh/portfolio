import { statSync } from 'node:fs'

type Entry = Readonly<{
  id: string
  collection: string
  data: object
  rendered?: { html: string } | undefined
}>

export type LinkedPage = Readonly<{ path: string; entries: readonly Entry[] }>

type Anchors = ReadonlyMap<string, ReadonlySet<string>>

const origin = 'https://local'

const readAll = (html: string, pattern: RegExp): string[] =>
  [...html.matchAll(pattern)].map(([, value = '']) => value)

const isInternal = (url: string): boolean =>
  !/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)

const isFile = (path: string): boolean =>
  statSync(`public${path}`, { throwIfNoEntry: false })?.isFile() ?? false

function findAnchors({ path, entries }: LinkedPage): string[] {
  const ids =
    path === '/'
      ? entries.map(({ id }) => id)
      : entries.flatMap(({ rendered }) =>
          readAll(rendered?.html ?? '', /<h\d id="([^"]*)"/g),
        )
  return ['', 'top', ...ids]
}

function findLinks({ data, rendered }: Entry): string[] {
  const links = readAll(rendered?.html ?? '', /<a[^>]* href="([^"]*)"/g)
  const page =
    'page' in data && typeof data.page === 'string' ? [data.page] : []
  return [...links.filter(isInternal), ...page]
}

function exists(url: string, base: string, pages: Anchors): boolean {
  const { pathname, hash } = new URL(url, origin + base)
  const path = decodeURI(pathname)
  const anchors = pages.get(path) ?? pages.get(`${path}/`)
  return anchors?.has(decodeURIComponent(hash.slice(1))) ?? isFile(path)
}

function nameFile({ id, collection }: Entry): string {
  return id === collection ? `${id}.md` : `${collection}/${id}.md`
}

export function assertLinks(pages: readonly LinkedPage[]): void {
  const anchors = new Map(
    pages.map((page) => [page.path, new Set(findAnchors(page))]),
  )
  for (const { path, entries } of pages) {
    for (const entry of entries) {
      const missing = findLinks(entry).find(
        (url) => !exists(url, path, anchors),
      )
      if (missing !== undefined)
        throw new Error(
          `${nameFile(entry)} links to missing ${decodeURI(missing)}`,
        )
    }
  }
}
