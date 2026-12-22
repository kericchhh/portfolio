# Portfolio design specification

## Creative direction

Present a software engineer. The first impression should combine precision and restraint with a rebellious edge and technical authority. Balance a clear portfolio (60%) with an expressive experience (40%). Visitors should be able to reach the work directly.

## Audience and identity

Prioritize recruiters. Engineers, potential clients, collaborators and curious visitors should also be able to explore the work. Use the full name for professional identification and `kericchhh` as the online alias. Write in a direct, confident voice with occasional dry humor. Keep personal details subtle and omit portraits.

## Structure and navigation

The Index is a self-contained homepage. Show direct links to Work, Experience, About and Contact in the opening view. Visitors choose a destination by following a link. Scrolling does not advance between sections.

Design Index, Work, Experience, About and Contact to fit one viewport at typical desktop sizes. Let individual project pages scroll naturally. Allow any page to scroll when space is limited or visitors increase text size or zoom. Keep all content and controls reachable.

On desktop interior pages, keep a visible way back to the Index or Work. Support ordinary links, touch and standard keyboard navigation throughout.

### Homepage composition

On an asymmetric editorial grid, place the architecture off-center and let it extend beyond the viewport. Give the architecture visual priority. Group the name and role in a compact block in the negative space. Show `kericchhh` and “Software Engineer” without a tagline.

On desktop, group the Index links in a vertical terminal directory on the left, beside the architecture. Present Work, Experience, About and Contact as numbered, directly clickable destinations. Use a visible prompt, directory-style labels and a clear selection indicator. Typing remains optional. Keep the labels visible and selectable without hover. Let the structure reconfigure during navigation, carrying individual fragments into the more editorial layouts of interior pages.

Use partial corner brackets, registration marks and restrained edge annotations. On desktop, keep the following visible but secondary.

- Current location and local time
- GitHub, LinkedIn and résumé links
- Command palette hint, shortcuts hint and sound toggle

Use occasional subtle movement and keyboard hints to signal interactivity. Skip onboarding.

### Assembly

Assembly is the interactive centerpiece of the Index. Use the low axonometric view from A2 with a 16° elevation and a 34° horizontal angle, turned only enough to show the screen. Shape one concrete mainframe that fuses a computer and a server and reads as a building first. Set a deep screen in the upper half with a thin slot under it, server blades and heavy drawers below, and a keyboard slab jutting out at the base. Let it fill nearly the full desktop height. Avoid logos, plastic and cute retro details. Model the sides, undersides and joints exposed by rotation. Use narrow highlights on beveled edges and changes in surface roughness to reveal detail in shadow. Preserve the silhouette at phone size.

Detail every side with formwork joints, vents, recessed panels and ports. Expose dark machinery around the central core when the casing opens. Use geometry for silhouette changes and visible gaps. Cast sunlight with a shadow map that updates only when the model moves. Bake occlusion per part and avoid baking shadows across joints that open.

#### Controls

- Drag horizontally through 360°. Limit vertical tilt to keep the building upright. Limit tilt to 15° below and 45° above the horizon. With the model focused, ease arrow-key rotation in and out independently of keyboard repeat speed. Stop on focus loss.
- On release, carry the drag velocity into a damped spin. Cap the speed, allow immediate interruption and stop completely below a small velocity threshold.
- Keep the homepage free of a viewer toolbar. Double-click or press E to separate or collapse all parts together. Preserve the viewing angle. Keep individual parts attached to their assigned paths.
- Enter or the discreet Inspect overlay enables bounded zoom and rotation. Reveal zoom, expansion and reset controls only during inspection. Reset restores the opening pose, zoom and part spacing. Keep a visible, touch-accessible Exit control inside the viewer. Exit or Escape returns focus to Inspect and restores page gestures. On touchscreens, preserve page scrolling and browser zoom over the model until the visitor explicitly enters inspection.
- Honor reduced motion by disabling inertia and automatic movement. Keep manual rotation available and apply part changes immediately.

Keep the name and controls stationary. On directory hover or keyboard focus, Work slides three blades out, Experience opens the drawers in steps, About parts the casing to reveal the core, Contact pushes the keyboard forward and CV ejects a thin slab from the slot. Brighten the moving parts and turn on their narrow white light strips. Keep every strip off at rest. Light all strips in the expanded view. Show the prompt with a still cursor on the screen at rest and the section name during a preview. Keep previews working at any rotation or zoom and preserve the visitor’s chosen view. Under reduced motion, light the relevant parts in place. Every destination remains accessible without the model.

#### Delivery and performance

Use Blender to author a modular GLB and Three.js to render it directly. Use Meshopt geometry compression, vertex colors and procedural concrete grain. Revisit KTX2 only if image textures become necessary. Measure decoder overhead and keep compression where it improves delivery. Reuse geometry and materials across repeated parts.

Show a lightweight still matching the opening pose. Reserve its space and keep the directory usable immediately. On narrow touchscreens, wait for Inspect or a model command before loading the renderer, decoders and model. On larger screens, load them after critical content once the visitor first moves the pointer, presses a key, scrolls or focuses, so the directory can preview each section. Keep the still if rendering fails. Report all deferred bytes separately from the [initial page budget](README.md#performance-targets).

| Starting budget                          | Target                                 |
| ---------------------------------------- | -------------------------------------- |
| Initial JavaScript, compressed           | Under 30 KB                            |
| Model and textures combined, transferred | At most 2 MB                           |
| Visible triangles at peak                | At most 100,000                        |
| Draw calls per frame                     | At most 30                             |
| Desktop and capable phones               | 60 fps, about 16.7 ms per frame        |
| Lower-powered phones                     | Stable 30 fps, about 33.3 ms per frame |
| Stationary or hidden viewer              | No continuous rendering                |

Benchmark a production build on desktop and a physical phone. Measure cold-load time to first usable drag. Record median and 95th-percentile frame times, dropped frames and peak draw calls during sustained rotation, expansion and close inspection. Repeat after sustained use to catch thermal slowdowns. Check both the assembled and expanded silhouette at phone size.

Render on demand. Stop when motion settles or the viewer is hidden. If frame times rise, reduce pixel density first, then simplify shading and distant geometry. Preserve input responsiveness, readable controls and the outer silhouette. Validate these budgets before treating them as achieved.

### Interior destinations

On desktop, **Work** pairs a list of three or four selected projects with a large preview. Update the preview on hover or keyboard focus. Each project name links directly to its case study. Keep previews monochrome.

**Case studies** combine original-color imagery with an engineering narrative. On wide screens, align numbered section headings beside the prose. Stack headings above their paragraphs on smaller screens. Explain the problem, personal contribution, architecture, trade-offs and challenges. Report results with evidence where available. Include source and live demo links when public.

**Experience** uses oversized company names and prominent roles. Keep the role, dates and achievements visible together.

**About** pairs a concise biography with an engineering philosophy. Include a few personal interests and tools that explain how the engineer works. Where space permits, set the introduction and closing invitation across both columns and place the two topics side by side.

**Contact** closes with a short personal statement, a prominent email address and direct social links. Offer email copying alongside the email link. Keep contact actions available through the command palette.

Make the résumé accessible from every destination. Link to the CV page and offer a direct PDF download there.

### Mobile composition

On the first Index visit of a tab session, show a dismissible desktop tip on narrow touchscreens. Keep the directory usable, leave focus alone and skip the tip on deep links.

Recompose the Index for portrait screens. Let the architecture fill the frame with its strongest forms in the upper portion. Keep the name compact and the role and four numbered destinations clearly visible. Aim for one viewport while allowing overflow when needed for readability.

On interior pages, keep the back link and command prompt accessible. Let interior pages scroll naturally. In Work, stack full-width monochrome project previews with their titles. A single tap opens the case study.

Keep the résumé directly accessible, use compact GitHub and LinkedIn links and retain the sound toggle. Hide local time on narrow screens, pare back technical annotations and omit shortcut hints when no keyboard is available.

## Interaction

- **Command palette.** Offer searchable navigation, project discovery and quick actions. Support typed commands with history and autocomplete. Make the same actions available from the menu.
- **Optional Vim mode.** Use `h`, `j`, `k` and `l` for directional focus, `gg` and `G` for the first and last items, `/` for search, `:` for commands, `Enter` to open, `Esc` to close or return, and `?` for help. Preserve text input, browser shortcuts and assistive controls.
- **Pointer.** Keep the native cursor. Apply contextual hover effects to interactive elements.
- **Sound.** Start enabled and create audio only on interaction. Remember mute for the tab session. Vary one synthesized mechanical click for links and buttons, command confirmation, errors, successful copies and assembly expansion or collapse. Keep typing, hover, rotation and idle states silent. Every action must remain understandable in silence.

### Terminal suggestions

Keep the existing prompt quiet on focus. Typing opens a compact monochrome list above it. Ctrl+Space explicitly browses the catalog. Show up to five rows on desktop and four on touchscreens. Use the same command names for completion and suggestions. Keep aliases available without duplicating them in the list.

Pair each command with a short explanation. Give commands such as `cd` and `vim` an extra line of usage guidance on selection. Show an unambiguous completion in muted text after the caret. Match prefixes first and offer nearby spellings or related commands if necessary. Never silently execute a correction.

Keep focus in the prompt. Arrow keys move through suggestions while open and recall history otherwise. Tab fills a command. Escape closes suggestions before clearing the draft. Enter runs a command. Hover or keyboard selection previews the corresponding mainframe section using the directory behavior. Restore the previous preview on dismissal.

On touchscreens show “type a command...” before focus. Tapping a suggestion fills the prompt and leaves execution to Go. Keep the menu usable above the keyboard and preserve page scrolling.

### Commands

Use the portfolio’s handle for `whoami`. Pair a small ASCII mainframe with the role, location and site credits in `neofetch`. Keep the joke response to `sudo` out of suggestions and Help. The `sound` command reports the header setting. Its `on` and `off` arguments set that same preference.

Only advertise `inspect`, `expand`, `collapse` and `reset` where the mainframe is present. Use the same controls as the viewer. Repeating `expand` or `collapse` should leave the model in the requested state.

## Motion

Give architecture weight through deliberate acceleration and decisive stops. Controls respond immediately and settle precisely, without bounce. Treat the durations below as starting points for testing.

### Arrival and navigation

- **First visit.** Show the name and architecture immediately. Once per session, let directory rows settle in sequence and briefly decode their numbers. Give each number 560 ms to resolve in four steps. Stagger the rows so the last number settles just before one second. Keep the prompt usable immediately. Keep every link usable throughout.
- **Navigation.** Fade text in place without stretching it between differently sized panels. Move the square Assembly as one piece when its space changes. Shorten its transition on phones. Preserve native links, history and focus. Support interruption and skip transitions when motion is reduced.
- **Feedback.** Align the directory indicator in 150 ms. Shift external arrows diagonally on hover or focus. Show copy feedback beside the control and command results in the prompt.

### Focus and atmosphere

On hover or keyboard focus, shift the link typography, align a mechanical indicator and light the corresponding architectural detail. Keep hit areas stable. Pointer movement may subtly shift depth and perspective in the architecture while text and navigation stay fixed.

Let the idle prompt cursor pulse briefly, then settle. Keep the mainframe still at rest. Reserve brief monochrome dithering, displacement or character decoding for selected interactions. Avoid continuous distortion and RGB separation.

### Touch and rendering

Give immediate mechanical tap feedback and open links on the first tap. Simplify the typography and panel movements on touchscreens. Preserve native browser gestures and keep every action available without motion sensors.

Use CSS, SVG and the View Transitions API where supported. Adapt to device capabilities and user preferences while preserving the same content, navigation and visual identity across three levels.

- **Standard.** Start with pre-rendered architecture, fewer moving layers and simplified transitions. Keep the static composition and ordinary links usable before enhancements load.
- **Full.** Add spatial effects and richer choreography on capable devices. Load WebGL or shaders selectively only when the effect justifies its measured cost against the [performance targets](README.md#performance-targets).
- **Reduced motion.** Honor the visitor’s preference regardless of device capability. Show the settled view immediately. Replace spatial transitions, parallax, idle movement and distortion with static focus and selection cues.

## Visual language

Use near-black backgrounds and deep charcoal architecture. Keep most of the structure in shadow, with narrow highlights revealing its silhouette and joints. Use light gray text with strong contrast for readability. Vary information density by destination. Leave generous space on the Index and group more detail together in Work and Experience.

Combine architectural photography, custom 3D renders and procedural graphics. Prefer pre-rendered imagery where real-time rendering would add cost without meaningful interaction.

The proportions describe relative emphasis across the site.

- **Brutalist architecture (50%).** Combine monumental scale and deep shadows with raw material textures, exposed grids and repetition. Use editorial asymmetry and architectural scale to interrupt the grid. Keep the palette monochrome, from black through concrete grays to white.
- **Terminal (30%).** Use monospace labels, indexes, meaningful status indicators and keyboard interactions. Keep navigation understandable without command-line knowledge.
- **Mechanical motion (20%).** Let elements interlock, shift and settle with precision. Build a dark, unfamiliar atmosphere. Use brief character decoding and technical diagrams sparingly. Keep the film influences abstract.

### Typography

Use the name and alias without a separate logo or symbol. Keep the name modest in scale and avoid the heavy condensed capitals from the first studies. Pair light Swiss-style sans-serif type for the name and role with technical monospace for navigation, prompts, shortcuts and annotations. Choose exact fonts after testing readability at desktop and mobile sizes.

### Architecture and texture

Frame monumental concrete forms from extreme low angles. Combine monoliths suspended in darkness with interlocking modular blocks. Use occasional exposed mechanical details to suggest how the structures fit together.

Use hard directional light to cast sharp shadows across concrete. A thin rim of light can trace an otherwise hidden silhouette against black.

Pair rough, unfinished concrete with matte black surfaces. Keep the interface crisp and free of overall grain. Confine dithering, halftones or pixel fragmentation to selected image areas. Preserve sharp text and controls.

### Interface details

Use fine rules and exposed grid lines to organize content. Pair measurements and coordinates with the geometry they describe. Use wireframes and exploded views to reveal how components fit together. Reserve registration marks, corner brackets and ASCII illustrations for occasional accents.

## References

[Nice Underground](https://niceunderground.xyz/) is a reference for animation quality and link-based navigation. [Aonnoy Sengupta](https://aonnoysengupta.com/) is a reference for structure. Develop original layouts, assets and transitions.

## Open exploration

Chess remains optional as a secondary detail. Assembly occupies the homepage.
