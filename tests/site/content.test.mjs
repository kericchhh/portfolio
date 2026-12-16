import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'

import sharp from 'sharp'

import { buildSite } from './build.mjs'

const write = (path, fields, body = 'Text.') => [
  `src/content/${path}.md`,
  `---\n${fields}\n---\n\n${body}\n`,
]
const section = (name, body, extra = '') =>
  write(`sections/${name}`, `title: ${name}\norder: 3\n${extra}`, body)
const solo = (extra = '', body) =>
  write('projects/solo', `name: Solo\nsummary: About Solo.\n${extra}`, body)
const about = section('about', 'Text.')
const sampleHome = await readFile(
  new URL('sample/src/content/home.md', import.meta.url),
  'utf8',
)
const noProjects = ['src/content/projects']
const noCv = ['src/content/cv.md']

const read = (dist, page) => readFile(join(dist, page, 'index.html'), 'utf8')
const exists = (dist, path) =>
  access(join(dist, path)).then(
    () => true,
    () => false,
  )

async function readArt(dist) {
  const page = await read(dist, 'work/solo')
  const [tag = ''] = page.match(/<img[^>]*study-art[^>]*>/) ?? []
  const [, image = ''] = tag.match(/src="([^"]+)"/) ?? []
  return readFile(join(dist, image))
}

test('a project needs only a name and a summary', async () => {
  const dist = await buildSite(noProjects, about, solo())
  const list = await read(dist, 'work')
  assert.match(list, /href="\/work\/solo\/"/)
  assert.doesNotMatch(list, /\/work\/first\//)
  assert.doesNotMatch(await read(dist, 'work/solo'), /next project/i)
})

test('a project shows its links and any stack label', async () => {
  const fields = 'stack: [Rust, Fortran]\nlinks:\n  Demo: https://a.example'
  const page = await read(await buildSite(solo(fields)), 'work/solo')
  assert.match(page, /\/tech\/rust\.svg/)
  assert.match(page, /Fortran/)
  assert.doesNotMatch(page, /fortran\.svg/)
  assert.match(page, /href="https:\/\/a\.example"[^>]*>\s*Demo/)
})

test('a project uses the whole image beside it', async () => {
  const create = { width: 1600, height: 900, channels: 3, background: 'red' }
  const png = await sharp({ create }).png().toBuffer()
  const dist = await buildSite(solo(), ['src/content/projects/solo.PNG', png])
  const { width, height } = await sharp(await readArt(dist)).metadata()
  assert.ok(Math.abs(width / height - 16 / 9) < 0.01, `${width}x${height}`)
})

test('optional fields can be left blank', async () => {
  const dist = await buildSite(solo('order:\nstack:\nlinks:'), [
    'src/content/home.md',
    sampleHome.replace(/profiles:[^]*?---/, 'profiles:\n---'),
  ])
  assert.doesNotMatch(await read(dist, ''), /data-profile/)
})

test('profiles appear only in their chosen places', async () => {
  const profile = (name, places) =>
    `  - name: ${name}\n    url: https://${name}.example\n${places}`
  const profiles = [
    profile('low', '    places: [footer]\n'),
    profile('direct', '    places: [contact]\n'),
    profile('both', ''),
  ].join('')
  const dist = await buildSite([
    'src/content/home.md',
    sampleHome.replace(/profiles:[^]*?---/, `profiles:\n${profiles}---`),
  ])
  const home = await read(dist, '')
  const list = home.match(/<ul class="channel-list[^]*?<\/ul>/)?.[0] ?? ''
  const footer = home.match(/<footer[^]*?<\/footer>/)?.[0] ?? ''
  const names = (html) =>
    [...html.matchAll(/https:\/\/(\w+)\.example/g)].map(([, name]) => name)
  assert.deepEqual(names(list), ['direct', 'both'])
  assert.deepEqual(names(footer), ['low', 'both'])
})

test('the email can be left out', async () => {
  const dist = await buildSite([
    'src/content/home.md',
    sampleHome.replace(/email: .*\n/, ''),
  ])
  for (const page of ['', 'cv'])
    assert.doesNotMatch(await read(dist, page), /mailto:|data-copy=|data-email/)
})

test('a renamed CV PDF is picked up on its own', async () => {
  const dist = await buildSite(
    ['public/sample-cv.pdf'],
    ['public/New CV.pdf', 'pdf'],
  )
  assert.match(await read(dist, 'cv'), /href="\/New%20CV\.pdf"/)
})

test('the CV can be removed', async () => {
  const dist = await buildSite(noCv, about)
  assert.equal(await exists(dist, 'cv'), false)
  assert.doesNotMatch(await read(dist, ''), /\/cv\/|data-section="cv"/)
})

test('every section except help can be replaced', async () => {
  const dist = await buildSite(
    ['src/content/sections/about.md'],
    ['src/content/sections/work.md'],
    section('notes'),
  )
  const home = await read(dist, '')
  assert.match(home, /data-section="notes"/)
  assert.doesNotMatch(home, /data-section="about"/)
})

test('the last project can be removed', async () => {
  const dist = await buildSite(noProjects, about)
  assert.doesNotMatch(await read(dist, 'work'), /class="project"/)
})

test('working links between content are accepted', async () => {
  const links = ['#part', '/#about', '/cv/#skills', '/cv', '/sample-cv.pdf']
  const body = links.map((url) => `[link](${url})`).join(' ')
  await buildSite(
    solo('', `## Part\n\n${body} [mail](mailto:a@example.com)`),
    write('projects/café', 'name: Café\nsummary: Accents.'),
    section('about', '[café](/work/café/)'),
  )
})

for (const [name, edits, message] of [
  ['a removed page', [noCv], /sections\/about\.md links to missing \/cv\//],
  ['a removed heading', [section('about', '[x](/cv/#gone)')], /\/cv\/#gone/],
  ['a relative address', [section('about', '[x](gone)')], /missing gone/],
  ['a section from a project', [solo('', '[x](#about)')], /missing #about/],
  ['a missing page field', [section('about', '', 'page: /gone/')], /\/gone\//],
]) {
  test(`the build stops and names a link to ${name}`, async () => {
    await assert.rejects(buildSite(...edits), ({ stdout, stderr }) =>
      message.test(stdout + stderr),
    )
  })
}
