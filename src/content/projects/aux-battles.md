---
name: Aux-Battles
order: 1
summary: A two-player music quiz with clues from isolated tracks.
stack: [Go, React, TypeScript, PostgreSQL, Kubernetes]
links:
  View on GitHub: https://github.com/kericchhh/aux-battles
---

## A music quiz for two

I built Aux-Battles so two friends can test how well they know each other’s music. One player opens a lobby, chooses the number of rounds and sets an optional guess timer. Both players build a secret lineup from the song catalog, then try to name each other’s picks.

Each round starts with twelve seconds of isolated drums. Guess the title and you earn 100 points. Miss it and you can hear the bass for 75, the melody for 50, then the full mix for 20. Correct guesses in consecutive rounds earn a streak bonus. After the battle, players can check their scores and see how their record has changed.

## The web client and live game

I built the lobby, lineup picker, playback controls and results screens in React and TypeScript with Vite, Tailwind CSS and shadcn/ui. TanStack Query keeps each browser’s view of the battle up to date.

A Go HTTP API handles sessions, checks guesses and scores each round. I use sqlc to generate typed Go queries from SQL. PostgreSQL transactions keep each guess and its score together, and the next round starts once both players finish.

When a battle changes, PostgreSQL sends a notification through LISTEN/NOTIFY. Go forwards a small change signal to both browsers over server-sent events. Each client fetches its own current view, so it can catch up after missing an update.

## From MP3 to playable clues

The admin tools let me upload an MP3, choose a clip and track its progress. A separate Go worker uses FFmpeg to cut the twelve-second excerpt and Demucs to split it into four audio stems. The song appears in the catalog once all the files are ready.

PostgreSQL also holds the job queue. Workers claim jobs with FOR UPDATE SKIP LOCKED and renew a lease while processing. If a worker stops, another can pick up the job after the lease expires.

## Deployment and monitoring

I run the stack locally with Docker Compose. For Kubernetes, I packaged the application in a Helm chart and used Argo CD to sync the cluster with the repository. CloudNativePG manages PostgreSQL. GitHub Actions runs tests against a real database, scans container images with Trivy and installs the chart on a temporary k3d cluster.

Prometheus collects service and worker metrics, Grafana displays them, and Alertmanager sends alerts to Telegram.

## My “software factory” experiment

I also used Aux-Battles to try out an agentic development workflow. My goal was to turn a feature brief into a change I could verify in a running game. I kept the backlog in Linear and agreed on the scope with a lead agent. Each branch carried a shared work file with the expected behavior, test results and handoff notes.

A test agent demonstrated the missing behavior with a failing test. An implementation agent made it pass. The lead checked the test files’ SHA-256 hashes to catch changed expectations, then a fresh reviewer assessed the brief and diff independently. I made the final call after trying the feature.

To check the workflow itself, I ran a two-player script against a disposable environment with seeded songs. Both players earned 110 points in round two. When I deliberately removed the streak bonus, the same script reported 100 each. That ten-point difference showed the check could catch a scoring regression.
