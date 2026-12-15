import assert from 'node:assert/strict'
import { test } from 'node:test'

import { initialPose, updatePose } from '../src/scripts/assembly-pose.ts'

test('expanding after rotation preserves orientation and toggles expansion', () => {
  const rotated = updatePose(initialPose, {
    type: 'rotate',
    yaw: 30,
    tilt: -10,
  })
  const expanded = updatePose(rotated, { type: 'expand' })

  assert.deepEqual(expanded, {
    ...initialPose,
    yaw: 30,
    tilt: initialPose.tilt - 10,
    expanded: true,
  })
  assert.deepEqual(updatePose(expanded, { type: 'expand' }), rotated)
})

test('rotation clamps tilt and leaves yaw unrestricted', () => {
  const up = updatePose(initialPose, { type: 'rotate', yaw: 800, tilt: 100 })
  assert.deepEqual(up, { ...initialPose, yaw: 800, tilt: 45 })

  const down = updatePose(up, { type: 'rotate', yaw: -1600, tilt: -100 })
  assert.deepEqual(down, { ...initialPose, yaw: -800, tilt: -15 })
})

test('inspection gates and clamps zoom, exits to the prior pose and resets', () => {
  const expanded = updatePose(initialPose, { type: 'expand' })
  assert.deepEqual(updatePose(expanded, { type: 'zoom', delta: 0.5 }), expanded)

  const inspecting = updatePose(expanded, { type: 'inspect' })
  assert.deepEqual(inspecting, { ...expanded, zoom: 1, inspecting: true })

  const zoomed = updatePose(inspecting, { type: 'zoom', delta: 5 })
  assert.deepEqual(zoomed, { ...inspecting, zoom: 2 })
  assert.deepEqual(updatePose(zoomed, { type: 'zoom', delta: -5 }), inspecting)

  const exited = updatePose(zoomed, { type: 'exit' })
  assert.deepEqual(exited, { ...expanded, zoom: 1, inspecting: false })

  assert.deepEqual(updatePose(zoomed, { type: 'reset' }), initialPose)
})
