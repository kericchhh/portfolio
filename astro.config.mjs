import { satteri } from '@astrojs/markdown-satteri'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

import { newTab } from './src/scripts/external-link.ts'

const threeCore = {
  name: 'three-core',
  test: /[\\/]node_modules[\\/]three[\\/]build[\\/]three\.core\.js$/,
}

const externalLinks = {
  name: 'external-links',
  element: {
    filter: ['a'],
    visit(node, context) {
      const target = newTab(String(node.properties?.href))
      if (target) context.setProperty(node, 'target', target)
    },
  },
}

export default defineConfig({
  output: 'static',
  markdown: {
    syntaxHighlight: false,
    processor: satteri({ hastPlugins: [externalLinks] }),
  },
  vite: {
    plugins: [tailwindcss()],
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: { codeSplitting: { groups: [threeCore] } },
          },
        },
      },
    },
  },
})
