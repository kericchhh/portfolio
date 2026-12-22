import assert from 'node:assert/strict'
import { test } from 'node:test'

import { useSite } from './browser.mjs'
import { buildSite } from './build.mjs'

const open = useSite(buildSite)
const fetchedModel = () =>
  globalThis.performance
    .getEntriesByType('resource')
    .some(({ name }) => name.endsWith('/assembly.glb'))

test('the model waits for the visitor before loading', async () => {
  const page = await open('/')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1000)
  assert.equal(await page.evaluate(fetchedModel), false, 'model fetched early')
  assert.equal(await page.locator('.assembly').getAttribute('data-ready'), null)
  await page.mouse.move(400, 300)
  await page.locator('.assembly[data-ready="true"]').waitFor({ timeout: 15000 })
})
