# Personal portfolio

Static Astro project with strict TypeScript, Tailwind CSS and Motion. The homepage at `/` presents the interactive Assembly model. `/assembly/` redirects to it.

## Setup

Use Node.js 24 and Bun 1.3.13. Run `bun install --frozen-lockfile` to install dependencies and activate Git hooks in a checkout.

| Command                | Purpose                                         |
| ---------------------- | ----------------------------------------------- |
| `bun run dev`          | Start Astro locally                             |
| `bun run build`        | Generate static files in dist/                  |
| `bun run preview`      | Serve the last production build                 |
| `bun run lint`         | Check code, accessibility and styles            |
| `bun run lint:fix`     | Apply automatic lint fixes                      |
| `bun run format`       | Format files and sort Tailwind classes          |
| `bun run format:check` | Verify formatting                               |
| `bun run typecheck`    | Run Astro and TypeScript diagnostics            |
| `bun run test`         | Run the Node.js test suite                      |
| `bun run check`        | Verify formatting, types, lint, tests and build |

Husky checks staged files before commits. GitHub Actions runs the complete check on pushes and pull requests. ESLint skips `no-unsafe-return` in `.astro` files because Astro types template elements as `any`. Keep prettier-plugin-astro pinned until a replacement also sorts Tailwind classes in Astro templates.

## Architecture

[Static rendering decision](docs/adr/0001-static-portfolio.md) · [Engineering conventions](AGENTS.md) · [Design specification](design.md)

Import `src/styles/global.css` in the first shared layout. Use local Markdown and typed data for content. Add Motion only to interactions that need it.

For Vercel, use the Astro preset with Node.js 24, `bun run build` and output directory `dist`. No server adapter is needed.

## Edit content

All portfolio content lives in `src/content`. Labels for controls, such as `inspect` and `snd:off`, stay in the code that operates them. The development server updates as you save. Rebuild to update the production site.

| To change                                                                  | Edit                                     |
| -------------------------------------------------------------------------- | ---------------------------------------- |
| Name, role, page title, location, time zone, prompt hint and profile links | `src/content/home.yaml`                  |
| The CV page                                                                | `src/content/cv.md`                      |
| Work, Experience, About, Contact or Help                                   | The matching `src/content/sections` file |

Write section bodies in Markdown. Start headings at `###`, because the section title is the page's second level. For a list item with a description, end its first line with `\` and put the description on the next line.

To add a section, create a Markdown file such as `src/content/sections/notes.md`:

```md
---
title: Notes
order: 5
layer: core
---

Write anything here.
```

The file name becomes the address (`#notes`), the directory label and the prompt command. Start it with a letter and use lowercase letters, digits and hyphens. Delete the file to remove the section.

- `title` is the section heading.
- `order` sets the position in the directory. Leave it out to hide the section from the directory. You can still link to it with `[Notes](#notes)`.
- `layer` is optional. It selects the part of the model that moves and lights up on hover: `blades`, `drawers`, `core`, `keyboard` or `slot`. Without it, only the text on the model's screen changes.

In `help.md`, write keys as ``**`Esc`**`` to draw keycaps and typed commands as ``_`ls`_`` to show plain text.

Keep `help.md`, because the `[?]` link and `?` shortcut open it. The build stops with a message for invalid fields, file names already taken or badly formed, links to missing sections, and footnotes, which are not supported.

### Update the CV

The `/cv/` page and the PDF are separate, so update both when your CV changes.

1. Edit the text, email or page title in `src/content/cv.md`. Sections start with `##` and entries with `###`. Put dates in `_underscores_`.
2. Replace `public/karim-kerimbekov-cv.pdf` with the new export, keeping the file name. To use another name, change `file` in `src/content/cv.md`.

Anyone can download the PDF. The current copy has the phone number removed, so leave it out of new exports too. The build stops if the file is missing.

The name, job title and profile links on the page come from `src/content/home.yaml`.

| Command          | Action           |
| ---------------- | ---------------- |
| `cv` or `resume` | Open the CV page |
| `download cv`    | Save the PDF     |

On the CV page with Vim mode on, `j` and `k` scroll, `gg` and `G` go to the top and bottom, and `h` returns to the homepage. `Escape` also returns to the homepage.

## Homepage

Run `bun run dev` and open `/` on the development server. The poster loads first. After the page loads, the viewer imports [Three.js](https://threejs.org/) as a deferred rendering engine and fetches the model. The poster stays visible if WebGL or loading fails.

| Input                              | Action                                 |
| ---------------------------------- | -------------------------------------- |
| Click and drag                     | Rotate the model                       |
| Arrow keys, with the model focused | Rotate and tilt                        |
| Double-click or `E`                | Expand or collapse the model           |
| Inspect button or `Enter`          | Inspect, enabling zoom and touch drag  |
| `Escape`                           | Exit inspection or close an open panel |
| `R`                                | Reset the view                         |
| `/`                                | Focus the command input                |
| `?`                                | Open keyboard help                     |
| `vim:off` button or `vim` command  | Toggle Vim mode                        |

Vim mode focuses the directory when enabled and is remembered across visits. `j` and `k` move from anywhere on the page, `gg` and `G` jump to the first and last item, `l` focuses the model, `h` returns or goes back, and `:` focuses the command input. `Escape` leaves the input. Touch-only devices hide the toggle.

Sound starts muted on every page load. Select `snd:off` in the header to enable click sounds for links and buttons. The footer shows the current time in Warsaw.

The model ships as `public/assembly.glb` with Meshopt compression. Vertex colors carry the concrete tones, baked occlusion and light strips. A small procedural grain shader adds surface detail, so there are no texture assets to download.

### Rebuild the model

Install Blender, then run both commands from the repository root. The first writes `assembly-raw.glb` to the current directory and the second compresses it.

```sh
blender -b -t 3 -P scripts/assembly.py
bunx @gltf-transform/cli@4.5.1 meshopt assembly-raw.glb public/assembly.glb
```

After a visible model change, capture the opening pose as a 1200 × 1200 WebP and save it as `public/assembly.webp`. It must match the viewer's initial rotation, tilt and zoom with the parts closed and the prompt on the screen.

Slide distances live in `src/scripts/assembly-parts.ts`. The light spilled by each strip is baked for the open position, so update `OPENINGS` in `scripts/mainframe/layout.py` to match and rebuild the model. Keep the section order in `scripts/mainframe/solids.py` the same as `layers` in `assembly-parts.ts`.

## Performance targets

Measure representative production pages on mobile. These targets require browser and field measurements and are outside the setup checks.

| Metric                           | Target             |
| -------------------------------- | ------------------ |
| Lighthouse performance           | ≥ 95               |
| Lighthouse accessibility and SEO | 100 each           |
| Largest Contentful Paint         | < 2 s              |
| Interaction to Next Paint        | < 200 ms           |
| Cumulative Layout Shift          | < 0.1              |
| Initial JavaScript per route     | < 30 KB compressed |

Use the 75th percentile of field data for Core Web Vitals when available. Check initial script transfer sizes with a cold cache. Report Three.js, the Meshopt decoder and the model separately as deferred bytes.
