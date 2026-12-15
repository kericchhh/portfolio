export const layers = ['blades', 'drawers', 'core', 'keyboard', 'slot'] as const

export type Layer = (typeof layers)[number]

type Offset = readonly [x: number, y: number, z: number]

type Part = Readonly<{ expanded: Offset; layer?: Layer; slide?: Offset }>

type Drive = Readonly<{
  layer: Layer | undefined
  expansion: number
  still: boolean
}>

const home: Offset = [0, 0, 0]

const parts: ReadonlyMap<string, Part> = new Map<string, Part>([
  ['Chassis', { expanded: home }],
  ['Core', { expanded: home, layer: 'core' }],
  ['Base', { expanded: [0, -0.42, 0] }],
  ['Head', { expanded: [0, 1.08, 0] }],
  ['Display', { expanded: [0, 1.08, 0.95] }],
  ['Screen', { expanded: [0, 1.08, 0.95] }],
  [
    'Keyboard',
    { expanded: [0, -0.42, 0.85], layer: 'keyboard', slide: [0, 0, 0.72] },
  ],
  ['Card', { expanded: [0, 1.08, 1.05], layer: 'slot', slide: [0, 0, 0.9] }],
  ['CasingLeft', { expanded: [-1, 0, 0], layer: 'core', slide: [-0.85, 0, 0] }],
  ['CasingRight', { expanded: [1.1, 0, 0], layer: 'core', slide: [1, 0, 0] }],
  ['Drawer1', { expanded: [2, 0, 0], layer: 'drawers', slide: [1.2, 0, 0] }],
  ['Drawer2', { expanded: [1.65, 0, 0], layer: 'drawers', slide: [0.8, 0, 0] }],
  ['Drawer3', { expanded: [1.3, 0, 0], layer: 'drawers', slide: [0.4, 0, 0] }],
  ['Blade1', { expanded: [0, 0, 1.7] }],
  ['Blade2', { expanded: [0, 0, 1.53], layer: 'blades', slide: [0, 0, 1.05] }],
  ['Blade3', { expanded: [0, 0, 1.36] }],
  ['Blade4', { expanded: [0, 0, 1.19] }],
  ['Blade5', { expanded: [0, 0, 1.02], layer: 'blades', slide: [0, 0, 1.45] }],
  ['Blade6', { expanded: [0, 0, 0.85] }],
  ['Blade7', { expanded: [0, 0, 0.68], layer: 'blades', slide: [0, 0, 0.68] }],
  ['Blade8', { expanded: [0, 0, 0.51] }],
])

export function isLayer(name: string | undefined): name is Layer {
  return layers.some((layer) => layer === name)
}

function ease(weight: number, target: number, elapsed: number): number {
  const gap = target - weight
  if (Math.abs(gap) < 0.001) return target
  return weight + gap * (1 - Math.exp(-elapsed / 82))
}

function place(part: Part, weight: number, expansion: number): Offset {
  const [x, y, z] = part.slide ?? home
  const [right, up, front] = part.expanded
  const slide = weight * (1 - expansion)
  return [
    x * slide + right * expansion,
    y * slide + up * expansion,
    z * slide + front * expansion,
  ]
}

type Weights = Map<Layer, number>

function settle(weights: Weights, { layer, still }: Drive, elapsed: number) {
  let settled = true
  for (const name of layers) {
    const target = Number(name === layer)
    const weight = weights.get(name) ?? 0
    const next = still ? target : ease(weight, target, elapsed)
    weights.set(name, next)
    if (next !== target) settled = false
  }
  return settled
}

function write(offsets: Float32Array, index: number, values: Offset) {
  let moved = false
  values.forEach((value, axis) => {
    const slot = index * 4 + axis
    if (offsets[slot] !== Math.fround(value)) moved = true
    offsets[slot] = value
  })
  return moved
}

export function createMotion(names: readonly string[]) {
  const moving = names.map((name) => parts.get(name) ?? { expanded: home })
  const offsets = new Float32Array(names.length * 4)
  const glow = new Float32Array(layers.length + 1)
  const weights: Weights = new Map()

  function arrange({ expansion, still }: Drive): boolean {
    let moved = false
    moving.forEach((part, index) => {
      const weight = part.layer ? (weights.get(part.layer) ?? 0) : 0
      const offset = place(part, still ? 0 : weight, expansion)
      if (write(offsets, index, offset)) moved = true
      offsets[index * 4 + 3] = weight
    })
    return moved
  }

  return {
    offsets,
    glow,
    advance(drive: Drive, elapsed: number) {
      const settled = settle(weights, drive, elapsed)
      const lit = layers.map((name) => weights.get(name) ?? 0)
      glow.set([...lit, 0].map((weight) => Math.max(weight, drive.expansion)))
      return { settled, moved: arrange(drive) }
    },
    overhang({ expansion, still }: Drive) {
      return still ? 0 : (weights.get('keyboard') ?? 0) * (1 - expansion)
    },
  }
}
