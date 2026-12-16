import { execFile } from 'node:child_process'
import {
  cp,
  mkdir,
  mkdtemp,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const root = fileURLToPath(new URL('../..', import.meta.url))
const copied = ['astro.config.mjs', 'package.json', 'public', 'src']
const personal = [
  'public/tech',
  'src/content/cv.md',
  'src/content/home.md',
  'src/content/projects',
  'src/content/sections',
]
const made = []

after(() =>
  Promise.all(made.map((site) => rm(site, { recursive: true, force: true }))),
)

async function linkModules(site) {
  const from = join(root, 'node_modules')
  const to = join(site, 'node_modules')
  await mkdir(to)
  for (const name of await readdir(from)) {
    if (!name.startsWith('.')) await symlink(join(from, name), join(to, name))
  }
}

async function useSample(site) {
  const files = await readdir(join(site, 'public'))
  const pdfs = files.filter((name) => /\.pdf$/i.test(name))
  for (const path of [...personal, ...pdfs.map((name) => `public/${name}`)])
    await rm(join(site, path), { recursive: true, force: true })
  await cp(join(root, 'tests/site/sample'), site, { recursive: true })
}

async function edit(site, [path, text]) {
  const file = join(site, path)
  if (text === undefined) {
    await rm(file, { recursive: true })
    return
  }
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, text)
}

export async function buildSite(...edits) {
  const site = await mkdtemp(join(tmpdir(), 'portfolio-'))
  made.push(site)
  for (const path of copied)
    await cp(join(root, path), join(site, path), { recursive: true })
  await useSample(site)
  await linkModules(site)
  for (const change of edits) await edit(site, change)
  const astro = join(root, 'node_modules/astro/bin/astro.mjs')
  const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }
  await run(process.execPath, [astro, 'build'], { cwd: site, env })
  return join(site, 'dist/')
}
