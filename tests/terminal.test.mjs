import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createTerminal } from '../src/scripts/terminal.ts'
import { readTerminalData } from '../src/scripts/terminal-data.ts'

const mastodon = 'https://social.example/@someone'
const pages = new Map([
  ['work', '/work/'],
  ['cv', '/cv/'],
])
const cvFile = '/someone-cv.pdf'

function setup(extra = {}) {
  return createTerminal({
    sections: ['notes', 'talks'],
    profiles: [{ name: 'mastodon', url: mastodon, alias: 'masto' }],
    ...extra,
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

test('sections with their own page are visited', () => {
  const { execute } = setup({ sections: ['work'], pages })
  for (const line of ['work', 'cd work/']) {
    assert.deepEqual(execute(line), { type: 'visit', url: '/work/' }, line)
  }
})

test('cd .. goes up while cd and cd ~ return to the index', () => {
  const { execute } = setup()
  for (const line of ['cd ..', 'cd ../'])
    assert.deepEqual(execute(line), { type: 'up' }, line)
  for (const line of ['cd', 'cd ~', 'cd /'])
    assert.deepEqual(execute(line), { type: 'index' }, line)
})

test('supplied profiles can be visited by name or alias', () => {
  const { complete, execute } = setup()
  const visit = { type: 'visit', url: mastodon }
  assert.deepEqual(execute('mastodon'), visit)
  assert.deepEqual(execute('masto'), visit)
  assert.equal(complete('m'), 'mastodon')
  assert.equal(execute('github').type, 'print')
})

test('a supplied CV can be listed, visited and completed', () => {
  const sections = ['notes', 'talks', 'cv']
  const { complete, execute } = setup({ sections, pages })
  for (const line of ['cv', 'resume', 'cd cv']) {
    assert.deepEqual(execute(line), { type: 'visit', url: '/cv/' }, line)
  }
  assert.deepEqual(execute('ls'), { type: 'print', text: 'notes/ talks/ cv/' })
  assert.equal(complete('cv'), undefined)
  assert.equal(complete('r'), 'resume')
  assert.equal(setup().execute('cv').type, 'print')
})

test('a supplied CV can be downloaded', () => {
  const { complete, execute } = setup({ cvFile })
  for (const line of ['download cv', 'download resume', 'download']) {
    assert.deepEqual(execute(line), { type: 'download', url: cvFile }, line)
  }
  assert.equal(complete('d'), 'download cv')
  assert.equal(setup().execute('download cv').type, 'print')
})

test('a supplied email can be written to or copied', () => {
  const email = 'someone@social.example'
  const { complete, execute } = setup({ email })
  assert.deepEqual(execute('email'), { type: 'visit', url: `mailto:${email}` })
  assert.deepEqual(execute('copy email'), { type: 'copy', text: email })
  assert.equal(complete('e'), 'email')
  assert.equal(complete('cop'), 'copy email')
  for (const line of ['email', 'copy email'])
    assert.equal(setup().execute(line).type, 'print', line)
})

test('contact goes directly to a supplied channel', () => {
  const email = 'someone@social.example'
  const { complete, execute } = setup({ email, contacts: ['mastodon'] })
  assert.deepEqual(execute('contact email'), execute('email'))
  for (const line of ['contact mastodon', 'contact masto'])
    assert.deepEqual(execute(line), { type: 'visit', url: mastodon }, line)
  assert.equal(complete('contact e'), 'contact email')
  assert.equal(complete('contact m'), 'contact mastodon')
})

test('contact opens its section and rejects unavailable channels', () => {
  const github = { name: 'github', url: 'https://code.example/someone' }
  const { complete, execute } = setup({
    sections: ['contact'],
    profiles: [{ name: 'mastodon', url: mastodon }, github],
    contacts: ['mastodon'],
  })
  assert.deepEqual(execute('contact'), { type: 'open', target: 'contact' })
  assert.equal(complete('con'), 'contact')
  for (const line of ['contact github', 'contact email'])
    assert.equal(execute(line).type, 'print', line)
})

test('profiles are read with or without an alias', () => {
  const profiles = `mastodon,masto,${mastodon} plain,,https://a.example/?a=1,2`
  const dataset = { profiles, contacts: 'plain' }
  const data = readTerminalData({ dataset })
  assert.deepEqual(data.contacts, ['plain'])
  assert.deepEqual(data.profiles, [
    { name: 'mastodon', alias: 'masto', url: mastodon },
    { name: 'plain', url: 'https://a.example/?a=1,2' },
  ])
})
