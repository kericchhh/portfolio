import type { Profile, TerminalData } from './terminal'

function readProfile({ href, dataset }: HTMLAnchorElement): Profile[] {
  const { profile, alias } = dataset
  if (!profile) return []
  return [{ name: profile, url: href, ...(alias ? { alias } : {}) }]
}

export function readTerminalData(): TerminalData {
  const sections = document.querySelectorAll<HTMLAnchorElement>(
    '.directory a[data-section]',
  )
  const profiles = document.querySelectorAll<HTMLAnchorElement>(
    'footer a[data-profile]',
  )
  return {
    sections: [...sections].flatMap(({ dataset }) => dataset.section ?? []),
    profiles: [...profiles].flatMap(readProfile),
  }
}
