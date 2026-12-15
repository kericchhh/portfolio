import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createTerminal } from '../src/scripts/terminal.ts'

const mastodon = 'https://social.example/@someone'

function setup() {
  return createTerminal({
    sections: ['notes', 'talks'],
    profiles: [{ name: 'mastodon', url: mastodon, alias: 'masto' }],
  })
}

test('vim can be completed and run from the prompt', () => {
  const { complete, execute } = setup()
  assert.deepEqual(execute('vim'), { type: 'vim' })
  assert.deepEqual(execute(' VIM '), { type: 'vim' })
  assert.equal(complete('v'), 'vim')
})

test('only supplied sections can be listed, opened and completed', () => {
  const { complete, execute } = setup()
  const notes = { type: 'open', target: 'notes' }
  assert.deepEqual(execute('ls'), { type: 'print', text: 'notes/ talks/' })
  assert.deepEqual(execute('notes'), notes)
  assert.deepEqual(execute('cd notes'), notes)
  assert.equal(complete('n'), 'notes')
  assert.equal(complete('cd n'), 'cd notes')
  assert.equal(execute('work').type, 'print')
  assert.equal(execute('cd work').type, 'print')
  assert.equal(complete('w'), undefined)
})

test('supplied profiles can be visited by name or alias', () => {
  const { complete, execute } = setup()
  const visit = { type: 'visit', url: mastodon }
  assert.deepEqual(execute('mastodon'), visit)
  assert.deepEqual(execute('masto'), visit)
  assert.equal(complete('m'), 'mastodon')
  assert.equal(execute('github').type, 'print')
})
