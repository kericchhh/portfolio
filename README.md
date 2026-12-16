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
| `bun run test:site`    | Build sample content and test it in Chrome      |
| `bun run check`        | Verify formatting, types, lint, tests and build |

Site tests in `tests/site` build temporary copies with sample content, so changing yours never breaks them. They drive Google Chrome through `playwright-core`, which downloads no browser. Chrome must be installed, as it is on GitHub’s Ubuntu runners.

Husky checks staged files before commits. GitHub Actions runs the complete check on pushes and pull requests. ESLint skips `no-unsafe-return` in `.astro` files because Astro types template elements as `any`. Keep prettier-plugin-astro pinned until a replacement also sorts Tailwind classes in Astro templates.

## Architecture

[Static rendering decision](docs/adr/0001-static-portfolio.md) · [Engineering conventions](AGENTS.md) · [Design specification](design.md)

Import `src/styles/global.css` in the first shared layout. Use local Markdown and typed data for content. Add Motion only to interactions that need it.

For Vercel, use the Astro preset with Node.js 24, `bun run build` and output directory `dist`. No server adapter is needed.

Canonical links and social previews use `https://kericchhh.dev`, set in `astro.config.mjs`. Set `SITE_URL` during a build to use another address. Every page shares the image at `public/social.png`.

## Edit content

All content is Markdown in `src/content`. Fields between the `---` lines hold titles and settings, and the text below them is the page body. The development server updates as you save. Rebuild to update the production site.

| To change                                                                       | Do this                                                             |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Name, role, email, location, time zone, profile links or link and button labels | Edit `src/content/home.md`                                          |
| A project                                                                       | Add, edit or delete its file in `src/content/projects`              |
| A homepage section                                                              | Add, edit or delete its file in `src/content/sections`              |
| The CV page                                                                     | Edit `src/content/cv.md`, or delete it and the PDF to remove the CV |
| The CV PDF                                                                      | Replace the PDF in `public`, or delete it to remove the download    |
| An icon                                                                         | Add or delete an SVG in `public/tech`                               |

When you delete something, also remove links to it from your other text. The build stops and names the file if a link leads nowhere. Text tied to controls, such as `vim:off`, `inspect` and prompt error messages, stays in the code that operates them.

Run `bun run format` before committing, because the commit check also covers Markdown formatting.

### Projects

Create a file such as `src/content/projects/my-project.md`. Only `name` and `summary` are required.

```md
---
name: My Project
summary: One line for the project list.
order: 4
stack: [Go, React]
links:
  View on GitHub: https://github.com/someone/my-project
  Live demo: https://example.com
---

## What it does

Write the case study here.
```

The file name becomes the address, `/work/my-project/`. Start headings at `##`. Projects without an `order` come last, sorted by file name.

For artwork, put an image with the same name beside the file, such as `my-project.svg` or `my-project.png`. SVG, PNG, JPEG, WebP and AVIF work. Other shapes than 5:4 are shown whole with space around them. Without one, the project shows a blank plinth. To remove a project, delete its Markdown file and image.

Stack labels, profiles and project links show an icon when `public/tech` has a matching SVG, and plain text otherwise. Name the SVG in lowercase with spaces and dots replaced by hyphens, such as `tone-js.svg`. Project links match on the site name, such as `github.svg` for github.com. The brand icons come from [Simple Icons](https://github.com/simple-icons/simple-icons). Canvas 2D, Tone.js and Zustand use custom symbols.

### Work page controls

On Work, Vim mode moves between projects with `j` and `k`. Use `gg` or `G` for the first or last project and `l` or Enter to open it. Inside a case study, the same movement keys scroll the article. Escape works in either mode and goes up one level, as do `cd ..` in the prompt and `h` in Vim mode. Use `/` to open the prompt or `:` in Vim mode.

### Sections

The Work section's `title` and `description` also label the `/work/` page. Its body shows only for older `/#work` links.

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
- `channels` is optional. Set it to `true` to show the email address and contact profiles under the text, as Contact does.
- `page` is optional. Set a local address such as `/work/` to make the directory and prompt open that page instead of the section.

In `help.md`, write keys as ``**`Esc`**`` to draw keycaps and typed commands as ``_`ls`_`` to show plain text.

Keep `help.md`, because the `[?]` link and `?` shortcut open it. The build stops with a message for invalid fields, file names already taken or badly formed, links to missing sections, and footnotes, which are not supported.

### Contact details

Set `email` and `profiles` in `src/content/home.md`. Leave `email` out to remove the address and its prompt commands, then delete those commands from `help.md`. Every profile becomes a prompt command under its `name` and optional `alias`. Use `places` to choose where its link appears. `footer` covers the site footer and the CV page, and `contact` covers sections with `channels: true` and the `contact` commands. Without `places`, it appears in both.

| Command            | Action                                                  |
| ------------------ | ------------------------------------------------------- |
| `email`            | Start an email                                          |
| `copy email`       | Copy the address                                        |
| `telegram`         | Open a named profile                                    |
| `contact telegram` | Open a contact profile. `contact email` starts an email |

### Update the CV

The `/cv/` page and the PDF are separate, so update both when your CV changes.

1. Edit the text or page title in `src/content/cv.md`. Sections start with `##` and entries with `###`. Put dates in `_underscores_`.
2. Delete the old PDF from `public` and drop in the new one. Any file name works, and visitors download it under that name. Keep one PDF there.

Anyone can download the PDF. The current copy has the phone number removed, so leave it out of new exports too.

The name, job title, email and profile links on the page come from `src/content/home.md`.

| Command          | Action           |
| ---------------- | ---------------- |
| `cv` or `resume` | Open the CV page |
| `download cv`    | Save the PDF     |

On the CV page with Vim mode on, `j` and `k` scroll, `gg` and `G` go to the top and bottom, and `h` returns to the homepage. `Escape` also returns to the homepage.

## Homepage

Run `bun run dev` and open `/` on the development server. The poster loads first. On narrow touchscreens, Inspect or a model command starts the [Three.js](https://threejs.org/) viewer and downloads the model. On larger screens, the viewer loads automatically after the page so directory previews work on hover. The poster stays visible if WebGL or loading fails.

| Input                              | Action                                 |
| ---------------------------------- | -------------------------------------- |
| Click and drag                     | Rotate the model                       |
| Arrow keys, with the model focused | Rotate and tilt                        |
| Double-click or `E`                | Expand or collapse the model           |
| Inspect button or `Enter`          | Inspect, enabling zoom and touch drag  |
| `Escape`                           | Exit inspection or close an open panel |
| `R`                                | Reset the view                         |
| `/`                                | Focus the command input                |
| `Ctrl+Space` in the prompt         | Browse commands                        |
| `?`                                | Open keyboard help                     |
| `vim:off` button or `vim` command  | Toggle Vim mode                        |

Run `whoami` for the handle or `neofetch` for the profile and site credits. On the homepage, `inspect`, `expand`, `collapse` and `reset` operate the model.

Vim mode focuses the directory when enabled and is remembered across visits. `j` and `k` move from anywhere on the page, `gg` and `G` jump to the first and last item, `l` focuses the model, `h` returns or goes back, and `:` focuses the command input. `Escape` leaves the input. Touch-only devices hide the toggle.

Sound starts on and activates after an interaction. Run `sound` to check the setting. Use the header toggle or `sound off` and `sound on` to change it for the tab session. The site synthesizes short clicks locally for controls, commands, copying and assembly changes. The footer shows the current time in Warsaw.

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
