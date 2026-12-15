import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { frameHalf, frameStage } from '../src/scripts/assembly-camera.ts'
import { createMotion, isLayer, layers } from '../src/scripts/assembly-parts.ts'
import { fitText, lineHeight, textWidth } from '../src/scripts/assembly-text.ts'

const baked = readExtras()
const names = [...baked.parts, 'Screen']
const rest = { layer: undefined, expansion: 0, still: false }
const exploded = { ...rest, expansion: 1 }
const open = (layer) => ({ ...rest, layer })

function readExtras() {
  const file = readFileSync(`${import.meta.dirname}/../public/assembly.glb`)
  const { nodes } = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)))
  return nodes.find(({ name }) => name === 'Mainframe').extras
}

function settle(motion, drive) {
  for (let frame = 0; frame < 300; frame += 1)
    if (motion.advance(drive, 16).settled) return motion
  return assert.fail('the parts never came to rest')
}

const settled = (drive) => settle(createMotion(names), drive)

function locate({ offsets }, name) {
  const start = names.indexOf(name) * 4
  return Array.from(offsets.subarray(start, start + 3), (value) => value + 0)
}

const locateAll = (motion) => names.map((name) => locate(motion, name))
const findMoved = (motion) =>
  names.filter((name) => locate(motion, name).some((value) => value !== 0))
const findLit = ({ offsets }) =>
  names.filter((_, index) => offsets[index * 4 + 3] > 0)
const findStrips = ({ glow }) => layers.filter((_, index) => glow[index] > 0)

function assertDark({ offsets, glow }) {
  assert.ok([...offsets, ...glow].every((value) => value === 0))
}

test('the baked strip order matches the section order', () => {
  assert.deepEqual(baked.layers, [...layers])
})

test('each section moves and lights only its own parts', () => {
  const sections = {
    blades: ['Blade', 'Blade', 'Blade'],
    drawers: ['Drawer', 'Drawer', 'Drawer'],
    core: ['CasingLeft', 'CasingRight'],
    keyboard: ['Keyboard'],
    slot: ['Card'],
  }
  for (const [layer, kinds] of Object.entries(sections)) {
    const motion = settled(open(layer))
    const moved = findMoved(motion)
    const lit = findLit(motion).filter((name) => name !== 'Core')
    assert.deepEqual(
      moved.map((name) => name.replace(/\d/, '')),
      kinds,
    )
    assert.deepEqual(lit, moved)
    assert.deepEqual(findStrips(motion), [layer])
  }
})

test('parts slide out by different amounts and the casings move apart', () => {
  const slides = (layer, axis) => {
    const motion = settled(open(layer))
    return findMoved(motion).map((name) => locate(motion, name)[axis])
  }
  for (const steps of [slides('blades', 2), slides('drawers', 0)]) {
    assert.ok(steps.every((step) => step > 0))
    assert.equal(new Set(steps).size, 3)
  }
  const [left, right] = slides('core', 0)
  assert.ok(left < 0 && right > 0)
  assert.ok(slides('keyboard', 2)[0] > 0)
  assert.ok(slides('slot', 2)[0] > 0)
})

test('a missing or unknown layer leaves the model still and dark', () => {
  for (const layer of [undefined, '', 'top']) {
    assert.equal(isLayer(layer), false)
    const motion = createMotion(names)
    const update = motion.advance(open(layer), 16)
    assert.deepEqual(update, { settled: true, moved: false })
    assertDark(motion)
  }
  assert.ok(layers.every(isLayer))
})

test('switching section mid-move carries on from where the parts are', () => {
  const travel = Math.max(...settled(open('blades')).offsets)
  const motion = createMotion(names)
  for (let frame = 0; frame < 8; frame += 1) motion.advance(open('blades'), 16)
  const midway = motion.offsets.slice()
  motion.advance(open('drawers'), 16)

  const steps = motion.offsets.map((value, slot) =>
    Math.abs(value - midway[slot]),
  )
  assert.ok(Math.max(...midway) > travel / 2)
  assert.ok(Math.max(...steps) < travel / 4)

  settle(motion, open('drawers'))
  assert.deepEqual(locateAll(motion), locateAll(settled(open('drawers'))))
})

test('a finished move goes idle and returning to rest ends exactly home', () => {
  const motion = createMotion(names)
  for (const drive of [open('blades'), rest]) {
    settle(motion, drive)
    const update = motion.advance(drive, 16)
    assert.deepEqual(update, { settled: true, moved: false })
  }
  assertDark(motion)
})

test('the exploded view lights every strip and ignores the section', () => {
  const motion = settled(exploded)
  const apart = locateAll(motion)
  const fixed = names.filter((name) => !findMoved(motion).includes(name))
  assert.deepEqual(fixed, ['Chassis', 'Core'])
  assert.deepEqual(locate(motion, 'Screen'), locate(motion, 'Display'))

  for (const layer of layers) {
    settle(motion, { ...exploded, layer })
    assert.deepEqual(locateAll(motion), apart)
    assert.ok(motion.glow.every((level) => level === 1))
  }
})

test('reduced motion switches the lights at once without moving a part', () => {
  const motion = createMotion(names)
  for (const layer of layers) {
    const update = motion.advance({ ...open(layer), still: true }, 16)
    assert.deepEqual(update, { settled: true, moved: false })
    assert.deepEqual(findMoved(motion), [])
    assert.deepEqual(findLit(motion), findLit(settled(open(layer))))
    assert.deepEqual(findStrips(motion), [layer])
  }
  motion.advance({ ...rest, still: true }, 16)
  assertDark(motion)
})

test('the frame widens for tilted and exploded poses and any aspect', () => {
  const resting = frameHalf({ yaw: 0, tilt: 16 }, 0)
  assert.ok(frameHalf({ yaw: 0, tilt: 45 }, 0) > resting)
  assert.ok(frameHalf({ yaw: 0, tilt: -15 }, 0) > resting)
  assert.ok(frameHalf({ yaw: 0, tilt: 16 }, 1) > resting)
  const turned = { yaw: -30, tilt: 16 }
  assert.ok(frameHalf(turned, 0, 1) > frameHalf(turned, 0, 0))

  assert.deepEqual(frameStage(3, 200, 100), { right: 6, top: 3 })
  assert.deepEqual(frameStage(3, 100, 200), { right: 3, top: 6 })
})

test('section names fit the screen and long ones break at hyphens', () => {
  const box = { width: 1.8, height: 0.85, size: 0.4 }
  assert.deepEqual(fitText('work/', box), { lines: ['work/'], size: box.size })

  const text = 'open-source-contributions/'
  const { lines, size } = fitText(text, box)
  assert.equal(lines.join(''), text)
  assert.ok(lines.length > 1)
  assert.ok(lines.slice(0, -1).every((line) => line.endsWith('-')))
  assert.ok(textWidth(text, size) > box.width)

  for (const name of [text, 'internationalization/', 'a-b-c-d-e-f-g-h/']) {
    const fitted = fitText(name, box)
    const widths = fitted.lines.map((line) => textWidth(line, fitted.size))
    assert.ok(Math.max(...widths) < box.width + 1e-9)
    assert.ok(fitted.lines.length * lineHeight(fitted.size) < box.height + 1e-9)
  }
})
