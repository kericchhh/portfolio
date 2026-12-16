import type { Profile, TerminalData } from './terminal'

function readProfile(entry: string): Profile[] {
  const [name, alias, ...rest] = entry.split(',')
  const url = rest.join(',')
  return name && url ? [{ name, url, ...(alias ? { alias } : {}) }] : []
}

const words = (text = ''): string[] => text.split(' ').filter(Boolean)

function readPage(entry: string): [string, string][] {
  const [name, url] = entry.split('=')
  return name && url ? [[name, url]] : []
}

export function readTerminalData({ dataset }: HTMLFormElement): TerminalData {
  const { sections, pages, profiles, contacts, email, cvFile, handle } = dataset
  return {
    sections: words(sections),
    pages: new Map(words(pages).flatMap(readPage)),
    contacts: words(contacts),
    profiles: words(profiles).flatMap(readProfile),
    ...(email ? { email } : {}),
    ...(cvFile ? { cvFile } : {}),
    ...(handle ? { handle } : {}),
  }
}
