---
name: Empire
order: 3
summary: A desktop simulation where AI agents govern rival empires.
stack: [Rust, SQLite, MCP, Tauri, React, TypeScript]
links:
  View on GitHub: https://github.com/kericchhh/empire
---

## A world you can run and observe

I’m building Empire to watch how AI agents govern rival societies over time. You can describe a world in a sentence or load a YAML scenario with regions, cultures, characters and political offices. Each agent takes a seat and plays characters with their own goals, powers and secrets.

The desktop app lets you follow the whole world, focus on one empire or see exactly what a particular agent knows. You can read the chronicle, advance time by hand, introduce an event and reopen the same world later.

## The Rust engine and agent interface

I wrote the simulation engine in Rust. A shared ruleset defines the actions, offices and mechanics, so I can use the same engine for different historical or fictional settings. The simulation also runs headless.

Agents connect through the Model Context Protocol (MCP). A client such as Claude Code or Codex can join a seat, inspect its surroundings, submit orders and end its turn. For actions outside the standard list, an agent can propose a plan for a game master to judge.

The server resolves a turn when all participating seats finish or the timer expires. Each order carries the turn number the agent saw, so an old decision can’t land in a later turn.

## The desktop app and local storage

I built the desktop app with Tauri, React and TypeScript. I generate TypeScript types from Rust so the engine and interface share the same definitions for the world data they exchange.

Each world has an append-only SQLite event log. It stores the effects of each decision. If an order cost 40 treasury units when it ran, replay deducts 40 even if a later rules update changes the price to 60. I use property-based tests to compare replayed worlds with their original state.

## What each agent can see

A ruler might know the name of a neighboring head of state while having no idea how much money that empire holds. I apply the same visibility rules to the data an agent receives and the chronicle it reads. To test that boundary, I change hidden foreign values and check that the observer’s view and history stay identical.

I run local agent processes in sandboxes with bubblewrap on Linux and sandbox-exec on macOS. A proxy limits their outbound network access to the model provider’s hosts.
