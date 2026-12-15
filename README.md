# Personal portfolio

Static Astro project with strict TypeScript, Tailwind CSS and Motion. This setup has no routes yet. A successful build produces zero pages and the development server returns 404 until a route exists.

## Setup

Use Node.js 24 and Bun 1.3.13. Run `bun install --frozen-lockfile` to install dependencies and activate Git hooks in a checkout.

| Command                | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| `bun run dev`          | Start Astro locally                      |
| `bun run build`        | Generate static files in dist/           |
| `bun run preview`      | Serve the last production build          |
| `bun run lint`         | Check code, accessibility and styles     |
| `bun run lint:fix`     | Apply automatic lint fixes               |
| `bun run format`       | Format files and sort Tailwind classes   |
| `bun run format:check` | Verify formatting                        |
| `bun run typecheck`    | Run Astro and TypeScript diagnostics     |
| `bun run check`        | Verify formatting, types, lint and build |

Husky checks staged files before commits. GitHub Actions runs the complete check on pushes and pull requests. Keep prettier-plugin-astro pinned until a replacement also sorts Tailwind classes in Astro templates.

## Architecture

[Static rendering decision](docs/adr/0001-static-portfolio.md) · [Engineering conventions](AGENTS.md) · [Design specification](design.md)

Import `src/styles/global.css` in the first shared layout. Use local Markdown and typed data for content. Add Motion only to interactions that need it.

For Vercel, use the Astro preset with Node.js 24, `bun run build` and output directory `dist`. No server adapter is needed.

## Performance targets

Measure representative production pages on mobile once routes exist. These targets require browser and field measurements and are outside the setup checks.

| Metric                           | Target             |
| -------------------------------- | ------------------ |
| Lighthouse performance           | ≥ 95               |
| Lighthouse accessibility and SEO | 100 each           |
| Largest Contentful Paint         | < 2 s              |
| Interaction to Next Paint        | < 200 ms           |
| Cumulative Layout Shift          | < 0.1              |
| Initial JavaScript per route     | < 30 KB compressed |

Use the 75th percentile of field data for Core Web Vitals when available. Check initial script transfer sizes with a cold cache.
