import assert from 'node:assert/strict'
import { test } from 'node:test'

import { useSite } from './browser.mjs'
import { buildSite } from './build.mjs'

const open = useSite(buildSite)
const project = (page, name) => page.locator('.project', { hasText: name })

async function assertPreview(page, name) {
  const preview = project(page, name).locator('.project-art')
  await page.waitForFunction(
    (image) => getComputedStyle(image).opacity === '1',
    await preview.elementHandle(),
  )
  const visible = await page
    .locator('.project-art')
    .evaluateAll(
      (images) =>
        images.filter((image) => getComputedStyle(image).opacity !== '0')
          .length,
    )
  assert.equal(visible, 1)
}

async function run(page, command) {
  await page.keyboard.press('/')
  await page.keyboard.type(command)
  await page.keyboard.press('Enter')
}

const hasScrolled = () =>
  [document.documentElement, ...document.querySelectorAll('main')].some(
    ({ scrollTop }) => scrollTop > 0,
  )

for (const key of ['PageDown', 'Space', 'ArrowDown', 'End']) {
  test(`${key} scrolls a case study on arrival`, async () => {
    const page = await open('/work/third/')
    await page.keyboard.press(key)
    await page.waitForFunction(hasScrolled)
  })
}

test('page keys scroll the project list when it overflows', async () => {
  const page = await open('/work/', { viewport: { width: 900, height: 700 } })
  await page.keyboard.press('PageDown')
  await page.waitForFunction(hasScrolled)
})

test('short screens scroll the whole page', async () => {
  const viewport = { width: 844, height: 390 }
  for (const path of ['/work/', '/work/third/']) {
    const page = await open(path, { viewport })
    const overflow = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight,
    )
    assert.ok(overflow > 0, path)
  }
})

test('the preview follows the pointer, then the keyboard', async () => {
  const page = await open('/work/')
  await assertPreview(page, 'First')
  await project(page, 'Third').hover()
  await assertPreview(page, 'Third')
  await project(page, 'Second').focus()
  await assertPreview(page, 'Second')
})

test('the preview follows the pointer without JavaScript', async () => {
  const page = await open('/work/', { javaScriptEnabled: false })
  await page.mouse.move(0, 0)
  await project(page, 'Third').hover()
  assert.equal(
    await project(page, 'Third')
      .locator('.project-art')
      .evaluate((image) => getComputedStyle(image).opacity),
    '1',
  )
})

test('Vim keys move between projects and open one', async () => {
  const page = await open('/work/', { vim: true })
  for (const [keys, name] of [
    ['j', 'Second'],
    ['G', 'Third'],
    ['k', 'Second'],
    ['gg', 'First'],
  ]) {
    for (const key of keys) await page.keyboard.press(key)
    await assertPreview(page, name)
  }
  await page.keyboard.press('l')
  await page.waitForURL('**/work/first/')
})

test('Vim opens the hovered project from anywhere on the page', async () => {
  const page = await open('/work/', { vim: true })
  await page.locator('footer a').first().focus()
  await project(page, 'Third').hover()
  await assertPreview(page, 'Third')
  await page.keyboard.press('l')
  await page.waitForURL('**/work/third/')
})

test('Enter opens the hovered project after a click on empty space', async () => {
  const page = await open('/work/', { vim: true })
  await page.locator('h1').click()
  await project(page, 'Third').hover()
  await page.keyboard.press('Enter')
  await page.waitForURL('**/work/third/')
})

test('Escape and cd .. go up one level', async () => {
  const page = await open('/work/third/')
  await page.keyboard.press('Escape')
  await page.waitForURL('**/work/')
  await page.keyboard.press('Escape')
  await page.waitForURL('http://portfolio.test/')

  await page.goto('/work/third/')
  await run(page, 'cd ..')
  await page.waitForURL('**/work/')
})

test('cd ~ returns home from a case study', async () => {
  const page = await open('/work/third/')
  await run(page, 'cd ~')
  await page.waitForURL('http://portfolio.test/')
})
