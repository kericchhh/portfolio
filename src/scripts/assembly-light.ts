import type { Mesh, WebGLRenderer } from 'three'
import {
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  OrthographicCamera,
  RedFormat,
  Scene,
  UnsignedShortType,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from 'three'

export const rig = {
  sunDirection: new Vector3(-0.7, 0.55, 0.45).normalize(),
  rimDirection: new Vector3(0.15, 0.5, -0.85).normalize(),
  fillDirection: new Vector3(0.88, 0.22, 0.44).normalize(),
  power: new Vector4(1.3, 1, 0.11, 0.07),
}

const distance = 12
const drop = 0.25
const toTexture = new Matrix4().set(
  ...([0.5, 0, 0, 0.5] as const),
  ...([0, 0.5, 0, 0.5] as const),
  ...([0, 0, 0.5, 0.5] as const),
  ...([0, 0, 0, 1] as const),
)

function createTarget(size: number) {
  const depthTexture = new DepthTexture(size, size, UnsignedShortType)
  depthTexture.compareFunction = LessEqualCompare
  depthTexture.minFilter = LinearFilter
  depthTexture.magFilter = LinearFilter
  const target = new WebGLRenderTarget(size, size, {
    format: RedFormat,
    depthTexture,
  })
  return { depthTexture, target }
}

function createLamp() {
  const lamp = new OrthographicCamera(-1, 1, 1, -1, distance - 5, distance + 5)
  lamp.position.copy(rig.sunDirection).multiplyScalar(distance)
  lamp.lookAt(0, 0, 0)
  return lamp
}

export function createSunlight(caster: Mesh, size: number) {
  const { depthTexture, target } = createTarget(size)
  const lamp = createLamp()
  const scene = new Scene()
  const matrix = new Matrix4()
  caster.matrixAutoUpdate = false
  scene.add(caster)

  return {
    map: depthTexture,
    matrix,
    texel: 1 / size,
    async prepare(renderer: WebGLRenderer) {
      renderer.setRenderTarget(target)
      const compiled = renderer.compileAsync(scene, lamp)
      renderer.setRenderTarget(null)
      await compiled
    },
    cast(renderer: WebGLRenderer, pose: Matrix4, expansion: number) {
      const reach = 3.85 + expansion * 0.9
      lamp.right = reach
      lamp.left = -reach
      lamp.top = reach - drop
      lamp.bottom = -reach - drop
      lamp.updateProjectionMatrix()
      lamp.updateMatrixWorld()
      caster.matrix.copy(pose)
      matrix
        .copy(toTexture)
        .multiply(lamp.projectionMatrix)
        .multiply(lamp.matrixWorldInverse)
        .multiply(pose)
      renderer.setRenderTarget(target)
      renderer.render(scene, lamp)
      renderer.setRenderTarget(null)
    },
  }
}
