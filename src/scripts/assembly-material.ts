import type { Matrix4, Mesh, Texture } from 'three'
import { Matrix3, ShaderMaterial, Vector4 } from 'three'

import {
  depthFragmentShader,
  depthVertexShader,
  fragmentShader,
  vertexShader,
} from './assembly-concrete'
import { createGrain } from './assembly-grain'
import { rig } from './assembly-light'

type Motion = Readonly<{ offsets: Float32Array; glow: Float32Array }>

type Sunlight = Readonly<{ map: Texture; matrix: Matrix4; texel: number }>

function readPlace({ matrixWorld }: Mesh): Vector4 {
  const [scale] = matrixWorld.elements
  const [x, y, z] = matrixWorld.elements.slice(12, 15)
  return new Vector4(x, y, z, scale)
}

export function createMaterials(body: Mesh, { offsets, glow }: Motion) {
  const defines = { PARTS: offsets.length / 4, LAYERS: glow.length }
  const turn = new Matrix3()
  const shared = {
    place: { value: readPlace(body) },
    motion: { value: offsets },
  }
  const depth = new ShaderMaterial({
    defines,
    uniforms: shared,
    vertexShader: depthVertexShader,
    fragmentShader: depthFragmentShader,
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 1,
  })
  const build = (sun: Sunlight) =>
    new ShaderMaterial({
      defines,
      uniforms: {
        ...shared,
        glow: { value: glow },
        turn: { value: turn },
        grain: { value: createGrain() },
        sunMap: { value: sun.map },
        sunMatrix: { value: sun.matrix },
        sunTexel: { value: sun.texel },
        ...Object.fromEntries(
          Object.entries(rig).map(([name, value]) => [name, { value }]),
        ),
      },
      vertexShader,
      fragmentShader,
      vertexColors: true,
    })
  return { depth, turn, build }
}
