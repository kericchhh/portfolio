import type { Profile, TerminalData } from './terminal'

function readProfile({ href, dataset }: HTMLAnchorElement): Profile[] {
  const { profile, alias } = dataset
  if (!profile) return []
  return [{ name: profile, url: href, ...(alias ? { alias } : {}) }]
}

export function readTerminalData({ dataset }: HTMLFormElement): TerminalData {
  const { sections = '', cvPage: page, cvFile: file } = dataset
  const profiles = document.querySelectorAll<HTMLAnchorElement>(
    'footer a[data-profile]',
  )
  return {
    sections: sections.split(' ').filter(Boolean),
    profiles: [...profiles].flatMap(readProfile),
    ...(page && file ? { cv: { page, file } } : {}),
  }
}
