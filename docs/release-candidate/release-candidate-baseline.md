# Release Candidate 0.1 Baseline

**Date:** 2026-08-19

## Build Status
- **TypeScript Errors:** 0
- **Build Errors:** 0
- **Build Script:** `npm run build --workspaces --if-present`
- **Compiler Outcome:** Success (17.33s on client)

## Bundle Size (Production Client)
- **index.js (main chunk):** 3,108.16 kB (gzipped 1,057.68 kB)
- **AudioSystem.js:** 1.95 kB
- **Other Module Chunks:** ~5 kB combined
- **Overall JS Payload Size:** ~3.12 MB (unminified/raw) / ~1.06 MB (gzipped)

## Known Simulation State (Phase 5)
- **NPC Count:** 10 active autonomous NPCs
- **Save Architecture:** YouTube Playables compatible (v4 migration schema)
- **Memory Count:** Empty on fresh save, grows based on event bus (checked in headless).
- **Rumour/Story Count:** Initially 0 on fresh world.
- **Dependencies:** React, React Three Fiber, Rapier, Zustand, Vite.
- **External Requests:** Zero runtime external APIs.

## Outstanding Audit Needs
- FPS and real heap measurements require a browser session (`browser_subagent`).
- Story evaluation, Chaos test, mobile test, save test all require the execution of the full test matrix.

This establishes our stable baseline before any code modification or debugging in the Release Candidate phase.
