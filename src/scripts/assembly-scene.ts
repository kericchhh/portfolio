import type { Object3D } from 'three'
import {
  Group,
  MathUtils,
  Mesh,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import { frameHalf, frameStage, restingYaw } from './assembly-camera'
import { createSunlight } from './assembly-light'
import { createMaterials } from './assembly-material'
import { createMotion } from './assembly-parts'
import type { Pose } from './assembly-pose'
import { watchPreview } from './assembly-preview'
import { createScreen } from './assembly-screen'

const radians = MathUtils.degToRad

const isMesh = (object: Object3D | undefined): object is Mesh =>
  object instanceof Mesh

function findMesh(scene: Group, name: string): Mesh {
  const mesh = scene.getObjectByName(name)
  if (!isMesh(mesh)) throw new Error(`The model needs ${name}`)
  return mesh
}

function readNames({ parts }: Record<string, unknown>): string[] {
  if (!Array.isArray(parts)) throw new Error('The model needs part names')
  return parts.map(String)
}

async function loadModel() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.loadAsync('/assembly.glb')
  scene.updateMatrixWorld(true)
  return {
    body: findMesh(scene, 'Mainframe'),
    screen: findMesh(scene, 'Screen'),
  }
}

function createRenderer(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.debug.onShaderError = () => {
    throw new Error('The concrete shader failed')
  }
  return renderer
}

async function sculpture(canvas: HTMLCanvasElement) {
  const { body, screen } = await loadModel()
  const motion = createMotion([...readNames(body.userData), 'Screen'])
  const materials = createMaterials(body, motion)
  const detailed = canvas.clientWidth > 500
  const caster = new Mesh(body.geometry, materials.depth)
  const sunlight = createSunlight(caster, detailed ? 2048 : 1024)
  const solid = new Mesh(body.geometry, materials.build(sunlight))
  const write = await createScreen(screen)
  for (const mesh of [caster, solid, screen]) mesh.frustumCulled = false
  return {
    motion,
    sunlight,
    write,
    turn: materials.turn,
    turntable: new Group().add(solid, screen),
    seat: createSeat(screen, motion.offsets),
  }
}

type Sculpture = Awaited<ReturnType<typeof sculpture>>

function createSeat(screen: Mesh, offsets: Float32Array) {
  const home = screen.position.clone()
  return () => {
    const [x = 0, y = 0, z = 0] = offsets.subarray(-4)
    screen.position.set(home.x + x, home.y + y, home.z + z)
  }
}

function rotate({ turntable, turn }: Sculpture, pose: Pose): boolean {
  const { rotation } = turntable
  const tilt = radians(pose.tilt)
  const yaw = radians(pose.yaw + restingYaw)
  if (rotation.x === tilt && rotation.y === yaw) return false
  rotation.set(tilt, yaw, 0, 'XYZ')
  turntable.updateMatrixWorld()
  turn.setFromMatrix4(turntable.matrixWorld)
  return true
}

async function createStage(renderer: WebGLRenderer, model: Sculpture) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40)
  const scene = new Scene().add(model.turntable)
  camera.position.z = 12
  if (renderer.extensions.has('KHR_parallel_shader_compile'))
    await Promise.all([
      model.sunlight.prepare(renderer),
      renderer.compileAsync(scene, camera),
    ])
  return (half: number, { w, h }: Size) => {
    const { right, top } = frameStage(half, w, h)
    Object.assign(camera, { right, top, left: -right, bottom: -top })
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
}

function describe(
  { width, height, clientWidth, clientHeight }: HTMLCanvasElement,
  { yaw, tilt, zoom }: Pose,
  levels: readonly number[],
): string {
  const size = [width, height, clientWidth, clientHeight]
  return [...size, yaw, tilt, zoom, ...levels].join()
}

export async function createScene(
  canvas: HTMLCanvasElement,
  invalidate: () => void,
) {
  const renderer = createRenderer(canvas)
  const model = await sculpture(canvas)
  const draw = await createStage(renderer, model)
  const preview = watchPreview(invalidate)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const resize = fit(canvas, renderer)
  let last = 0
  let drawn = ''
  canvas.addEventListener('webglcontextrestored', () => {
    drawn = ''
  })
  return (pose: Pose, amount: number, density: number) => {
    const size = resize(density)
    if (!size) return
    const now = performance.now()
    const { layer, section } = preview()
    const drive = { layer, expansion: amount, still: reduced.matches }
    const elapsed = Math.min(32, now - last)
    const { settled, moved } = model.motion.advance(drive, elapsed)
    last = now
    if (!settled) invalidate()
    const picture = describe(canvas, pose, [amount, ...model.motion.glow])
    if (picture + section === drawn && !moved) return
    const stale = !drawn
    drawn = picture + section
    model.write(section)
    model.seat()
    if (rotate(model, pose) || moved || stale)
      model.sunlight.cast(renderer, model.turntable.matrixWorld, amount)
    const half = frameHalf(pose, amount, model.motion.overhang(drive))
    draw(half / pose.zoom, size)
  }
}

type Size = Readonly<{ w: number; h: number }>

function fit(canvas: HTMLCanvasElement, renderer: WebGLRenderer) {
  let width = 0
  let height = 0
  return (density: number): Size | undefined => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return undefined
    const ratio = Math.min(density, 1700 / Math.max(w, h))
    const nextWidth = Math.round(w * ratio)
    const nextHeight = Math.round(h * ratio)
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth
      height = nextHeight
      renderer.setSize(width, height, false)
    }
    return { w, h }
  }
}
