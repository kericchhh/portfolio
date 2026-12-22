---
title: Karim Kerimbekov — CV
description: CV of Karim Kerimbekov, software engineer based in Kraków. Work experience, projects, technical skills and education.
skills:
  - name: Languages
    shown: [TypeScript, JavaScript, Go, Python]
  - name: Frontend
    shown: [React, TanStack Query, Tailwind CSS, Zustand]
    more: [Redux, React Hook Form, HTML5, CSS3]
  - name: Backend
    shown: [Node.js, Express, Go standard library, REST APIs]
    more: [Socket.IO, Zod]
  - name: Databases
    shown: [PostgreSQL, SQL, Drizzle ORM]
    more: [sqlc]
  - name: Testing
    shown: [Vitest, Playwright, React Testing Library]
    more: [Go unit and integration tests, Manual testing]
  - name: Infra
    shown: [Docker, Kubernetes, GitHub Actions]
    more: [Docker Compose, Helm, Argo CD, Prometheus, Grafana]
  - name: Workflow
    more: [Linux, Git, Vite, Postman, Linear, Codex, Claude Code]
---

## Work Experience

### Mensa Philosophical Circle

Front-End Developer Intern _August 2026 – November 2026_

- Developed features and UI improvements for a school management platform, including dashboards with key metrics and tools for managing pupils and classes.
- Developed an OCR-assisted pupil registration workflow using React, TypeScript, React Hook Form, and Zod, enabling users to extract, review, and validate data from uploaded documents.
- Tested frontend features and bug fixes through manual and end-to-end testing, identifying regressions and validating key user flows.

## Projects

### Aux-Battles

[github.com/kericchhh/aux-battles](https://github.com/kericchhh/aux-battles)

- Built a two-player song guessing game with a Go API, a background worker, a React and TypeScript client, and PostgreSQL, where players hear the opponent’s song one stem at a time and earlier correct guesses score more.
- Designed a PostgreSQL-backed job queue: the worker claims jobs with `FOR UPDATE SKIP LOCKED`, cuts clips with FFmpeg and separates them into stems with Demucs, with retries, expiring leases and detection of hung jobs.
- Pushed live battle updates to both players over server-sent events driven by PostgreSQL `LISTEN/NOTIFY`, with guess timers, streak scoring and forfeits for abandoned battles.
- Implemented Argon2id session authentication, rate limiting and type-safe SQL with sqlc, covered by 139 Go unit and integration tests against PostgreSQL and Vitest tests for the client.
- Deployed with Docker Compose and on Kubernetes through a Helm chart and Argo CD, with a GitHub Actions pipeline that runs tests, Trivy image scans and a smoke install on a throwaway k3d cluster.

### Piano Roll

[github.com/kericchhh/PianoRoll](https://github.com/kericchhh/PianoRoll)

- Built a React and TypeScript piano-roll editor using Canvas 2D and Zustand, supporting note editing, group selection, copy and paste, zooming, and panning.
- Implemented sampled-piano playback with Tone.js, including pause and resume and an audio-clock-driven canvas playhead without per-frame React state updates.
- Added keyboard editing and screen reader announcements, with Vitest unit tests and Playwright end-to-end tests covering coordinate math, note operations, and playback.

### Empire

[github.com/kericchhh/empire](https://github.com/kericchhh/empire)

- Building a Rust simulation engine where AI agents play rival empires over MCP; every change is an event in an append-only SQLite log, and each seat sees only what its character could know.
- Ran each agent turn in an OS sandbox (bubblewrap on Linux, sandbox-exec on macOS) with no access to host files and network access only through a proxy that allows the provider’s hosts.
- Built a Tauri and React desktop app with TypeScript types generated from Rust, tested with property-based replay tests and golden snapshot tests.

## Education

### University of Economics in Krakow

Bachelor’s degree in Computer Science _August 2024 – September 2027 (expected graduation)_

**Relevant Coursework:** Data Structures and Algorithms, Software Architecture, Relational Databases, Computer Networks, DevOps
