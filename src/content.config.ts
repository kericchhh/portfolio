import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

import { layers } from './scripts/assembly-parts'

const text = z.string().trim().min(1)
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => value ?? undefined, schema)
const command = z
  .string()
  .regex(
    /^[a-z][a-z0-9-]*$/,
    'Start with a letter. Use lowercase letters, digits and hyphens',
  )

const webAddress = z.url({
  protocol: /^https?$/,
  error: 'Use a full https:// address',
})

const places = ['footer', 'contact'] as const

const isTimeZone = (timeZone: string): boolean => {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone }))
  } catch {
    return false
  }
}

const home = defineCollection({
  loader: glob({ base: './src/content', pattern: 'home.md' }),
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
    email: blank(z.email().optional()),
    timeZone: text.refine(isTimeZone, 'Use a time zone such as Europe/Warsaw'),
    labels: z.strictObject({ home: text, next: text, download: text }),
    profiles: blank(
      z
        .array(
          z.strictObject({
            name: command,
            alias: command.optional(),
            places: z.array(z.enum(places)).default([...places]),
            url: z.url({
              protocol: /^(?:https?|mailto)$/,
              error: 'Use a full https:// or mailto: address',
            }),
          }),
        )
        .default([]),
    ),
  }),
})

const sections = defineCollection({
  loader: glob({ base: './src/content/sections', pattern: '*.md' }),
  schema: z.strictObject({
    title: text,
    description: blank(text.optional()),
    order: blank(z.number().optional()),
    layer: blank(z.enum(layers).optional()),
    channels: blank(z.boolean().default(false)),
    page: blank(
      z
        .string()
        .regex(/^\/(?:[a-z0-9-]+\/)+$/, 'Use a local address such as /work/')
        .optional(),
    ),
  }),
})

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: z.strictObject({
    name: text,
    order: blank(z.number().optional()),
    summary: text,
    stack: blank(z.array(text).default([])),
    links: blank(z.record(text, webAddress).default({})),
  }),
})

const cv = defineCollection({
  loader: glob({ base: './src/content', pattern: 'cv.md' }),
  schema: z.strictObject({
    title: text,
    description: text,
    skills: blank(
      z
        .array(
          z.strictObject({
            name: text,
            shown: blank(z.array(text).default([])),
            more: blank(z.array(text).default([])),
          }),
        )
        .default([]),
    ),
  }),
})

export const collections = { home, sections, projects, cv }
