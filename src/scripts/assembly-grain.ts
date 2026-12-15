import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGFormat,
} from 'three'

const size = 128

function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    const mixed = Math.imul(state ^ (state >>> 15), 2246822519)
    return ((mixed ^ (mixed >>> 13)) >>> 0) / 4294967296
  }
}

function createLayer(period: number, random: () => number) {
  const values = Float32Array.from({ length: period * period }, random)
  const read = (x: number, y: number) =>
    values[(y % period) * period + (x % period)] ?? 0
  return (x: number, y: number) => {
    const u = (x / size) * period
    const v = (y / size) * period
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const fade = (t: number) => t * t * (3 - 2 * t)
    const [s, t] = [fade(u - i), fade(v - j)]
    const near = read(i, j) * (1 - s) + read(i + 1, j) * s
    const far = read(i, j + 1) * (1 - s) + read(i + 1, j + 1) * s
    return near * (1 - t) + far * t
  }
}

export function createGrain(): DataTexture {
  const random = createRandom(7)
  const layers = [4, 8, 16, 32].map((period) => createLayer(period, random))
  const data = new Uint8Array(size * size * 2)
  for (let index = 0; index < size * size; index += 1) {
    const [x, y] = [index % size, Math.floor(index / size)]
    const cloud = layers.reduce(
      (sum, layer, octave) => sum + (layer(x, y) - 0.5) * 0.62 ** octave,
      0.5,
    )
    data[index * 2] = random() * 255
    data[index * 2 + 1] = Math.max(0, Math.min(1, cloud)) * 255
  }
  const texture = new DataTexture(data, size, size, RGFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
