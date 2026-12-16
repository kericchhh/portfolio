import type { Profile, TerminalData } from './terminal'

function readProfile({ href, dataset }: HTMLAnchorElement): Profile[] {
  const { profile, alias } = dataset
  if (!profile) return []
  return [{ name: profile, url: href, ...(alias ? { alias } : {}) }]
}

const words = (text = ''): string[] => text.split(' ').filter(Boolean)

function readPage(entry: string): [string, string][] {
  const [name, url] = entry.split('=')
  return name && url ? [[name, url]] : []
}

export function readTerminalData({ dataset }: HTMLFormElement): TerminalData {
  const { sections, pages, cvFile } = dataset
  const profiles = document.querySelectorAll<HTMLAnchorElement>(
    'footer a[data-profile]',
  )
  return {
    sections: words(sections),
    pages: new Map(words(pages).flatMap(readPage)),
    profiles: [...profiles].flatMap(readProfile),
    ...(cvFile ? { cvFile } : {}),
  }
}
