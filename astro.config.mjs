import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

const threeCore = {
  name: 'three-core',
  test: /[\\/]node_modules[\\/]three[\\/]build[\\/]three\.core\.js$/,
}

export default defineConfig({
  output: 'static',
  markdown: { syntaxHighlight: false },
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
