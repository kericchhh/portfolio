import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createVimKeys } from '../src/scripts/vim-keys.ts'

const readAll = (keys, pressed) => pressed.map((key) => keys.read(key))

test('single keys map to motions and unknown keys do nothing', () => {
  assert.deepEqual(
    readAll(createVimKeys(), ['j', 'k', 'h', 'l', 'G', ':', 'x', 'Enter']),
    [
      'next',
      'previous',
      'left',
      'right',
      'last',
      'prompt',
      undefined,
      undefined,
    ],
  )
})

test('gg jumps to the first item once per pair', () => {
  assert.deepEqual(readAll(createVimKeys(), ['g', 'g', 'g']), [
    undefined,
    'first',
    undefined,
  ])
})

test('another key or a reset cancels a pending g', () => {
  const keys = createVimKeys()

  assert.deepEqual(readAll(keys, ['g', 'j', 'g']), [
    undefined,
    'next',
    undefined,
  ])

  keys.reset()
  assert.equal(keys.read('g'), undefined)
})
