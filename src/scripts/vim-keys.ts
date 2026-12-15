export type Motion =
  'next' | 'previous' | 'left' | 'right' | 'first' | 'last' | 'prompt'

const motions: ReadonlyMap<string, Motion> = new Map<string, Motion>([
  ['j', 'next'],
  ['k', 'previous'],
  ['h', 'left'],
  ['l', 'right'],
  ['G', 'last'],
  [':', 'prompt'],
])

export function createVimKeys() {
  let pending = false
  return {
    read(key: string): Motion | undefined {
      const repeated = pending && key === 'g'
      pending = key === 'g' && !repeated
      return repeated ? 'first' : motions.get(key)
    },
    reset(): void {
      pending = false
    },
  }
}
