# Portfolio engineering

Read [design.md](design.md) before visual work. Leave unspecified visual choices open during setup. Keep architectural decisions in [docs/adr](docs/adr).

## Sprint workflow

Assign each task to the model below. Split mixed features by responsibility and agree on the component interface before editing shared files. Check model availability and effort before delegation. If an assigned model or effort is unavailable, report it and obtain explicit user approval before substituting another. Either listed reviewer is already authorized.

| Responsibility                                                          | Model                            | Effort                          |
| ----------------------------------------------------------------------- | -------------------------------- | ------------------------------- |
| Routine implementation, components, functions, data handling and wiring | Claude Opus 5.5                  | Medium                          |
| Visual design, layout, motion, 3D modeling and shaders                  | GPT-6.3 Astra                    | Medium                          |
| Test design and test code                                               | Claude Opus 5.5                  | High                            |
| Independent end-of-sprint review                                        | Claude Opus 5.5 or GPT-6.3 Astra | High for Opus, medium for Astra |

### Test-driven features

Use TDD for features with observable behavior, including keyboard navigation, command handling, state changes and regression fixes. Identify the behavior and its public interface before implementation. Verify purely visual work against the design and accessibility criteria.

1. Check existing coverage. Have the test author write one short test named for the expected behavior. Run it and confirm it fails for the intended reason.
2. Hand the failing test to the assigned implementer. Make the smallest change that passes and rerun it.
3. Simplify while green. Repeat for the next distinct behavior.

Keep tests self-explanatory and independent of implementation details. Extend an existing test when it already covers the path. Avoid duplicate assertions across layers, large snapshots and tests of trivial markup.

### Sprint review

After each sprint, run the relevant tests and repository checks. Start a fresh reviewer agent with the sprint scope, full change set including new files, acceptance criteria and verification results. The reviewer must be independent of the authors and review without editing.

Ask for prioritized findings with file locations, impact and verification gaps. Include regressions, accessibility, performance, design fidelity and redundant tests where relevant. Route fixes to the assigned owners, rerun affected checks and verify fixes before closing the sprint. Report unresolved findings and any review that could not run.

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
