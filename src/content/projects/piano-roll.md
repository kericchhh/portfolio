---
name: Piano Roll
order: 2
summary: A browser MIDI editor with live effects and sampled piano.
stack: [React, TypeScript, Zustand, Canvas 2D, Tone.js]
links:
  View on GitHub: https://github.com/kericchhh/PianoRoll
---

## A MIDI editor in the browser

I built Piano Roll for writing and playing short musical arrangements. Start with a blank grid or import a MIDI file, audition pitches on the piano keys and draw notes across the timeline. You can move a chord as a group, stretch its notes, duplicate a phrase and listen back at a different tempo.

The editor runs entirely in the browser. You can load your own audio sample, adjust reverb, delay and chorus during playback, then save the project locally or export the notes as MIDI.

## The grid and editing tools

I built the controls in React and TypeScript and drew the timeline, pitch rows and notes with Canvas 2D. Zustand holds the notes, selection and edit history. A keyboard-accessible note list gives players another way to select and edit the same notes, with screen reader announcements for changes.

Dragging a chord draws a temporary preview. Releasing it saves one command containing the affected notes and the selection before and after the move. One Undo puts the whole chord back, even after a long drag.

## Sampled playback with Tone.js

The default instrument uses 30 Salamander Grand Piano samples. Tone.Sampler plays the notes and Tone.js Transport schedules them against the audio clock. The piano keys use a second sampler that shares the decoded audio, so you can audition a pitch while the arrangement keeps playing.

I draw the playhead on a separate canvas using that same clock. The cursor moves smoothly without asking React to render the editor on every frame. When you pause and resume in the middle of a chord, the sampler plays the remaining duration of each held note.

## MIDI and browser storage

I use @tonejs/midi to read and write MIDI files. The editor converts note positions to 480 ticks per quarter note and keeps the original timing between grid lines. Import combines tracks into one instrument and uses the project’s tempo and 4/4 meter.

I use Dexie to save one project in the browser’s IndexedDB. It stores the notes, timeline length, tempo and effects settings. Custom samples need to be imported again after a reload. I use Vitest to check note operations and coordinate calculations, and Playwright to exercise editing and playback in the browser.
