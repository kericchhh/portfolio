import type { Mesh } from 'three'
import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three'

import { fitText, lineHeight, textWidth } from './assembly-text'

const pixels = 1024
const glass = '#090909'
const ink = '#d2d2d2'
const margin = 0.16
const largest = 0.4
const prompt = '~ $ '

type Sheet = Readonly<{
  context: CanvasRenderingContext2D
  width: number
  height: number
  scale: number
}>

function readSize({ width, height }: Record<string, unknown>) {
  if (typeof width !== 'number' || typeof height !== 'number')
    throw new Error('The Screen node needs width and height')
  return { width, height }
}

function createSheet(mesh: Mesh): Sheet {
  const { width, height } = readSize(mesh.userData)
  const scale = pixels / width
  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('The screen text needs a 2D canvas')
  return { context, width, height, scale }
}

function write({ context, width, height, scale }: Sheet, section: string) {
  const text = section ? `${section}/` : prompt
  const fitted = fitText(text, {
    width: width - margin * 2,
    height: height - margin,
    size: largest,
  })
  const { lines } = fitted
  const size = fitted.size * scale
  const left = margin * scale
  const middle = context.canvas.height / 2
  const first = middle - ((lines.length - 1) * lineHeight(size)) / 2
  context.fillStyle = glass
  context.fillRect(0, 0, context.canvas.width, context.canvas.height)
  context.fillStyle = ink
  context.font = `${String(size)}px Plex, monospace`
  lines.forEach((line, index) => {
    context.fillText(line, left, first + index * lineHeight(size) + size * 0.3)
  })
  if (!section)
    context.fillRect(
      left + textWidth(text, size),
      middle - size * 0.52,
      size * 0.59,
      size * 1.04,
    )
}

function createGlass(map: CanvasTexture) {
  const material = new MeshBasicMaterial({ map })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor *= texture2D(map, vMapUv, -0.8);',
    )
  }
  return material
}

export async function createScreen(mesh: Mesh) {
  const sheet = createSheet(mesh)
  const texture = new CanvasTexture(sheet.context.canvas)
  texture.colorSpace = SRGBColorSpace
  texture.flipY = false
  texture.anisotropy = 8
  mesh.material = createGlass(texture)
  await document.fonts.load('64px Plex').catch(() => [])
  let shown: string | undefined
  return (section: string) => {
    if (section === shown) return
    shown = section
    write(sheet, section)
    texture.needsUpdate = true
  }
}
