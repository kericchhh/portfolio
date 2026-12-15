import type { Motion } from './vim-keys'

export type Motions = Readonly<Record<Motion, () => void>>

export type Navigation = Readonly<{
  focus: () => void
  captureHover?: (enabled: boolean) => void
  motions: Motions
}>
