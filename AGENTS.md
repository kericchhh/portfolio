# Portfolio engineering

Read [design.md](design.md) before visual work. Leave unspecified visual choices open during setup. Keep architectural decisions in [docs/adr](docs/adr).

## Structure

- Use Bun and commit bun.lock with dependency updates. Keep one lockfile. Justify new dependencies by the capability they add and their browser cost.
- Keep Astro output static. Use local Markdown and typed data under src/content. Keep server endpoints, secrets and React out of this project.
- Put routes in src/pages, shared shells in src/layouts and focused PascalCase Astro components in src/components. Use kebab-case for routes and TypeScript files, camelCase for values and PascalCase for types.
- Import src/styles/global.css once from the shared layout. Define shared design tokens as CSS custom properties. Prefer Tailwind utilities and scoped CSS for component details.
- Keep browser logic in src/scripts as typed modules. Import modules from Astro scripts so type-aware linting covers the logic. Use explicit type imports. Validate unknown input before using it.

## Limits

- No authored code comments, TODOs, debug logging or lint suppressions. Explain decisions in Markdown.
- Limit TypeScript and JavaScript files to 200 lines and Astro and CSS files to 250. Split by responsibility.
- Limit functions to 40 lines, four parameters, three levels of nesting and cyclomatic complexity of ten. Avoid any, non-null assertions, unsafe casts and unhandled promises.

## Browser behavior

- Start with semantic HTML, logical headings, keyboard controls, visible focus and appropriate alternative text. Check layouts from narrow screens upward.
- Use optimized responsive images with intrinsic dimensions. Load the primary image eagerly and defer offscreen media. Self-host subset fonts.
- Render essential content without JavaScript. Prefer CSS for simple motion. Load Motion only where needed, animate opacity and transforms, honor reduced motion and simplify expensive effects on slower devices.
- Check the budgets in [README.md](README.md) when changing a page. Verify keyboard navigation, reduced motion and mobile rendering manually.

## Before finishing

Run `bun run check`. Fix failures at their source. Keep warnings at zero. Report what you tested and any checks you could not run. The staged hook checks only changed files.
