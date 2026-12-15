import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createKeyboardMotion } from '../src/scripts/keyboard-motion.ts'

test('a quick tap turns slightly over several frames and settles', () => {
  const motion = createKeyboardMotion()
  const advanceFrames = (count) =>
    Array.from({ length: count }, () => motion.advance(16))

  assert.equal(motion.advance(16), null)

  motion.press('ArrowRight')
  const held = advanceFrames(3)
  motion.release('ArrowRight')
  const released = advanceFrames(120)

  const steps = [...held, ...released].filter((step) => step !== null)
  const totalYaw = steps.reduce((total, { yaw }) => total + yaw, 0)

  assert.ok(steps.length > held.length, 'motion continues after release')
  assert.ok(steps.every(({ yaw, tilt }) => yaw > 0 && tilt === 0))
  assert.ok(steps.every(({ yaw }) => yaw < totalYaw / 2))
  assert.ok(totalYaw < 15, `turned ${totalYaw} degrees`)
  assert.equal(released.at(-1), null)
})

test('stopping while a key is held leaves no residual motion', () => {
  const motion = createKeyboardMotion()

  motion.press('ArrowUp')
  assert.ok(motion.advance(16).tilt < 0)

  motion.stop()
  assert.equal(motion.advance(16), null)
})
