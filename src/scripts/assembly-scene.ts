import {
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshPhongMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import type { Pose } from './assembly-pose'
import { previewLayer, previewLink } from './assembly-preview'

const radians = MathUtils.degToRad

function concrete(occluded: boolean) {
  const material = new MeshPhongMaterial({
    vertexColors: true,
    specular: 0x101010,
    shininess: 24,
  })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 surface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsurface = position;',
      )
    shader.fragmentShader =
      'varying vec3 surface;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 cell = fract(floor(surface * 740.) * vec3(.1031,.1030,.0973));
      cell += dot(cell,cell.yzx+33.33);
      float grain = fract((cell.x + cell.y) * cell.z);
      float shade = ${occluded ? 'smoothstep(.24,1.22,length(surface.xz))' : '1.'};
      diffuseColor.rgb *= (.80 + .40 * grain) * (.13 + .87 * shade);
      diffuseColor.rgb *= .76 - .40 * surface.x - .17 * surface.z;
    `,
      )
  }
  material.customProgramCacheKey = () => String(occluded)
  return material
}

function lighting(scene: Scene) {
  const key = new DirectionalLight(0xffffff, 2.4)
  key.position.set(-4, 7, 1)
  const rim = new DirectionalLight(0xffffff, 3.8)
  rim.position.set(1, 2, -5)
  scene.add(key, rim, new HemisphereLight(0xffffff, 0x444444, 0.55))
}

async function sculpture() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.loadAsync('/assembly.glb')
  const layers = scene.children.map((part) => {
    const material = concrete(/^Deck[0-3]$/.test(part.name))
    if (part instanceof Mesh) part.material = material
    const preview = previewLayer(part, material, Number(part.name.at(4)))
    const base = part.position.clone()
    const deck = part.name.startsWith('Deck')
      ? Number(part.name.slice(4)) - 2
      : 0
    const side = part.name === 'East' ? 1 : part.name === 'West' ? -1 : 0
    const scale = part.scale.y
    return (
      amount: number,
      offset: (deck: number) => number,
      elapsed: number,
    ) => {
      part.position.copy(base)
      part.position.y += (deck * 0.44 + side * 0.22) * amount
      part.position.x += side * 0.47 * amount
      part.position.z -= side * 0.24 * amount
      if (part.name === 'Spine') part.scale.y = scale * (0.76 + 0.28 * amount)
      return preview(offset, elapsed)
    }
  })
  return { scene, layers }
}

function createRenderer(canvas: HTMLCanvasElement) {
  return new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
}
export async function createScene(
  canvas: HTMLCanvasElement,
  invalidate: () => void,
) {
  const model = await sculpture()
  const renderer = createRenderer(canvas)
  const offset = previewLink(canvas, invalidate)
  let last = 0
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40)
  const scene = new Scene()
  scene.add(model.scene)
  lighting(scene)
  camera.position.z = 12
  const resize = fit(canvas, renderer)
  return (pose: Pose, amount: number, density: number) => {
    const dimensions = resize(density)
    if (!dimensions) return
    const { w, h } = dimensions
    const lift = Math.max(0, pose.tilt - 16)
    const half = (3.32 + lift * 0.009 + amount * 0.85) / pose.zoom
    camera.top = half * Math.max(1, h / w)
    camera.right = half * Math.max(1, w / h)
    camera.left = -camera.right
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    model.scene.rotation.set(
      radians(pose.tilt),
      radians(pose.yaw - 44),
      0,
      'XYZ',
    )
    const now = performance.now()
    for (const move of model.layers)
      if (move(amount, offset, Math.min(32, now - last))) invalidate()
    last = now
    renderer.render(scene, camera)
  }
}

function fit(canvas: HTMLCanvasElement, renderer: WebGLRenderer) {
  let width = 0
  let height = 0
  return (density: number) => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio, density, 1700 / Math.max(w, h))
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
