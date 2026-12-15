import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

import { layers } from './scripts/assembly-parts'

const text = z.string().trim().min(1)
const command = z
  .string()
  .regex(
    /^[a-z][a-z0-9-]*$/,
    'Start with a letter. Use lowercase letters, digits and hyphens',
  )

const isTimeZone = (timeZone: string): boolean => {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone }))
  } catch {
    return false
  }
}

const home = defineCollection({
  loader: glob({ base: './src/content', pattern: 'home.yaml' }),
  schema: z.strictObject({
    title: text,
    description: text,
    handle: text,
    path: text,
    name: text,
    role: text,
    listing: text,
    promptHint: text,
    location: text,
    timeZone: text.refine(isTimeZone, 'Use a time zone such as Europe/Warsaw'),
    profiles: z.array(
      z.strictObject({
        name: command,
        alias: command.optional(),
        url: z.url({
          protocol: /^(?:https?|mailto)$/,
          error: 'Use a full https:// or mailto: address',
        }),
      }),
    ),
  }),
})

const sections = defineCollection({
  loader: glob({ base: './src/content/sections', pattern: '*.md' }),
  schema: z.strictObject({
    title: text,
    order: z.number().optional(),
    layer: z.enum(layers).optional(),
  }),
})

const cv = defineCollection({
  loader: glob({ base: './src/content', pattern: 'cv.md' }),
  schema: z.strictObject({
    title: text,
    description: text,
    email: z.email(),
    file: z.string().regex(/^[\w-]+\.pdf$/, 'Use a file name such as cv.pdf'),
  }),
})

export const collections = { home, sections, cv }
