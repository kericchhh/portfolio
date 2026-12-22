import { test } from 'node:test'

import { useSite } from './browser.mjs'
import { buildSite } from './build.mjs'

const open = useSite(buildSite)

test('the skills toggle reveals and hides the extra skills', async () => {
  const page = await open('/cv/')
  const skills = page.locator('#skills')
  const extra = skills.getByText('Fortran')
  await extra.waitFor({ state: 'hidden' })
  await skills.getByRole('button', { name: 'See more' }).click()
  await extra.waitFor()
  await skills.getByRole('button', { name: 'See less', expanded: true }).click()
  await extra.waitFor({ state: 'hidden' })
})

test('every skill shows without JavaScript', async () => {
  const page = await open('/cv/', { javaScriptEnabled: false })
  const skills = page.locator('#skills')
  for (const name of ['Rust', 'Fortran', 'Bun'])
    await skills.getByText(name, { exact: true }).waitFor()
})
