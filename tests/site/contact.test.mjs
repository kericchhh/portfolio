import assert from 'node:assert/strict'
import { test } from 'node:test'

import { useSite } from './browser.mjs'
import { buildSite } from './build.mjs'

const open = useSite(buildSite)
const email = 'sample@example.com'

async function openWithClipboard(path, { rejects = false } = {}) {
  const page = await open(path)
  const copied = []
  await page.exposeFunction('recordCopy', (text) => {
    if (rejects) throw new Error('Clipboard blocked')
    copied.push(text)
  })
  await page.evaluate(() =>
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: { writeText: (text) => globalThis.recordCopy(text) },
    }),
  )
  return { page, copied }
}

async function clickCopy(page) {
  const about = page.locator('#about')
  await about.getByRole('button', { name: 'Copy email' }).click()
  return about.getByRole('status')
}

test('the copy button puts the email on the clipboard', async () => {
  const { page, copied } = await openWithClipboard('/#about')
  const status = await clickCopy(page)
  await status.filter({ hasText: 'copied' }).waitFor()
  assert.deepEqual(copied, [email])
})

test('copy email works from the prompt on any page', async () => {
  const { page, copied } = await openWithClipboard('/work/')
  await page.keyboard.press('/')
  await page.keyboard.type('copy email')
  await page.keyboard.press('Enter')
  await page.locator('.output', { hasText: 'copied' }).waitFor()
  assert.deepEqual(copied, [email])
})

test('a blocked clipboard is reported as a failed copy', async () => {
  const { page } = await openWithClipboard('/#about', { rejects: true })
  const status = await clickCopy(page)
  await status.filter({ hasText: 'could not copy' }).waitFor()
})
