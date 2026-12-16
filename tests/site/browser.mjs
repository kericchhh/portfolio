import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before } from 'node:test'

import { chromium } from 'playwright-core'

const origin = 'http://portfolio.test'
const serveFrom = (dist) => async (route) => {
  const { pathname } = new URL(route.request().url())
  const file = pathname.endsWith('/') ? `${pathname}index.html` : pathname
  try {
    const body = await readFile(join(dist, file))
    await route.fulfill({ body, contentType: contentType(file) })
  } catch {
    await route.fulfill({ status: 404 })
  }
}

function contentType(file) {
  const types = {
    css: 'text/css',
    html: 'text/html',
    js: 'text/javascript',
    svg: 'image/svg+xml',
    webp: 'image/webp',
    woff2: 'font/woff2',
  }
  return types[file.split('.').at(-1)] ?? 'application/octet-stream'
}

export function useSite(build) {
  let browser
  let dist
  before(async () => {
    dist = await build()
    browser = await chromium.launch({ channel: 'chrome' })
  })
  after(() => browser?.close())

  return async function open(path, { vim = false, ...options } = {}) {
    const context = await browser.newContext({
      baseURL: origin,
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
      ...options,
    })
    context.setDefaultTimeout(3000)
    await context.route('**/*', serveFrom(dist))
    if (vim)
      await context.addInitScript(() => localStorage.setItem('vim', 'on'))
    const page = await context.newPage()
    await page.goto(path)
    return page
  }
}
