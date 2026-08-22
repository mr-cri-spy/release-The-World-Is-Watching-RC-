# Final Pre-Submission Audit — v0.1.1-rc

Date: 2026-08-22 · Branch: `fix/final-pre-submission-hardening`
Release tag `v0.1.1-rc` (`96d2b26`) and `main` (`a1d64f4`) untouched. Not pushed.

Scope: hardening only. No gameplay features, no map redesign, no Phase 8.

## 1. Build

`npm run build` (`tsc -b && vite build`): **PASS**, 0 TypeScript errors.

| Artifact | Raw | Gzip |
| --- | --- | --- |
| `index-*.js` | 3,119,072 B | 1,061,304 B |
| `index-*.css` | 19,498 B | 4,154 B |
| `index.html` | 927 B | 480 B |
| `AudioSystem-*.js` | 1,949 B | 777 B |
| `SecretSystem-*.js` | 1,309 B | 733 B |
| `ConsequenceSystem-*.js` | 1,214 B | 605 B |
| `ReputationSystem-*.js` | 1,040 B | 478 B |

## 2. Tests

**75/75 passing** across 8 files (was 66). New this pass: world-boundary clamping
(6), 30-day simulation regression (3).

## 3. Desktop interaction — PASS

Driven with real keyboard events against the production bundle from a nested
path.

| Step | Result |
| --- | --- |
| Prompt on approach | `PRESS [E] TO [TALK] STRANGER` |
| E opens dialogue | PASS — **ANIKA** |
| Identity card | PASS — `ANIKA STUDENT` |
| Options | Be Kind / Be Neutral / Be Dismissive |
| Choice → consequence | *"Thank you… that's really nice of you to say."* |
| Second choice branches differently | *"Excuse me? You don't have to be a jerk about it."* |
| Dialogue closes | PASS |
| Re-interact after close | PASS |
| 8 rapid E presses | PASS — exactly 1 dialogue, no stacking |
| Move after dialogue | PASS |

## 4. Mobile interaction — PASS

Touch-emulated, both viewports, full flow observed in-browser.

| Step | 390×844 | 412×915 |
| --- | --- | --- |
| Canvas fills viewport | PASS | PASS |
| DPR-correct buffer | 780×1688 | 824×1830 |
| Horizontal overflow | none | none |
| Joystick + ACT mount | PASS | PASS |
| Joystick moves player | PASS | PASS |
| **ACT opens dialogue** | PASS — **ANIKA** | PASS — **ARJUN** |
| Identity card | PASS | PASS |
| Choice → consequence | *"Thank you… that's really nice of you to say."* | — |
| Dialogue closes | PASS | PASS |
| ACT after close | PASS — reopens, no stuck state | — |
| 6 rapid ACT taps | PASS — no stacking | — |
| Save on pause | PASS — 13,130 B | — |
| FPS | 56–60 | 60 |

This closes the one item left open in the previous pass. The earlier failures
were a harness artifact: the joystick maps `moveDir.z = -my`, so joystick **up**
is the `s` direction, and the approach and the ACT tap must happen in one
uninterrupted run or the NPC wanders out of range between tool calls.

## 5. Journal — PASS

Opens and closes with `J`. Clue entries render summary, `Source`, `RELIABILITY`
and age (verified in the P0/Journal passes; unchanged here).

## 6. Save — PASS

One write, in the platform `onPause` window. v5 schema. 13,362 UTF-16 bytes on a
live session — **0.4% of the 3 MiB limit**. No interval or per-frame writes.

## 7. Load — PASS

`loadData` at 289 ms, before `gameReady` at 290 ms, with `firstFrameReady` first.
Awaited before `SimulationEngine.start()` so a restored world is never
overwritten by fresh seeding.

Post-hardening regression: `metNPCs: ['npc_4']` restored (a fresh world is always
`[]`), world time continued from 547 → 566 rather than resetting to 480, 10 NPCs,
and the simulation was **active** on the restored world (actions spread across
Work / GoHome / Exercise / Explore), confirming event listeners attach on load.

## 8. SDK — PASS

`saveData(data): Promise<void>` and `loadData(): Promise<string>` per the current
official reference, both awaited, rejections handled, no `@ts-ignore`.
`firstFrameReady()` precedes `gameReady()`.

## 9. NPC positions — PASS

Live physics positions adopted once per tick; bodies below the world floor
ignored. Across a 30-day simulated run and every live session: **0 NPCs below the
world, 0 outside bounds**.

## 10. Rumours — PASS

Proximity clustering at a 5-unit social radius. Verified: spreads between NPCs
standing together, spreads at near-but-unequal float coordinates (the case the
old exact-string grouping silently dropped), and does not spread across the map.

## 11. Determinism — PASS, with a documented boundary

Identical seeds produce identical worlds on the synchronous simulation path —
positions, relationships, event counts — over both a 480-minute run
(`determinism.test.ts`, strict) and a 30-day run.

**Boundary:** memory formation and story escalation are *not* strictly
deterministic. `ObservationSystem` hands off to `MemorySystem` through a floating
`import().then()`, so which tick a memory lands on depends on microtask
scheduling rather than the seed. This is asserted honestly rather than papered
over, and is tracked as a P2 below.

## 12. World boundaries — PASS

The ground plate is 100×100 centred on the origin; the player capsule radius is
0.5. Movement is clamped to **±49** on both axes.

Implemented on the *velocity* (outward movement is suppressed at the edge) with a
position clamp as a safety net, so the body stops rather than fighting the
integrator each frame. NPC movement is untouched. No invisible collision geometry
was added.

Edge test — each direction held for 14–24 s, far longer than needed to cross the
map:

| Direction | Result |
| --- | --- |
| W | Player stops at plate edge, world visible, 60 FPS |
| S | Player stops at opposite edge, world visible, 55–60 FPS |
| A | Player stops at edge, world visible, 60 FPS |
| D | Player stops, world visible, 61 FPS |

No black void, no teleporting, no jitter, no NaN, GL context never lost, zero
console errors. `clampToWorld` is idempotent and NaN-safe (a non-finite
coordinate recovers to the world centre instead of propagating into the camera,
proximity checks and the save file).

Mobile boundary: the joystick routes through the same clamped velocity, so it
cannot bypass the boundary.

## 13. Performance

| Metric | Previous | Now |
| --- | --- | --- |
| FPS (rAF-measured) | 60 | **59–60** |
| JS heap | 32 MB | **47.5 MB** (limit 512 MB) |
| DOMContentLoaded | ~430 ms | **597 ms** |
| First Contentful Paint | ~588 ms | **728 ms** |
| loadData | 231 ms | **289 ms** |
| gameReady | 234 ms | **290 ms** |
| Save size | 10,730 B | **13,362 B** |

No meaningful regression. Timings vary run to run on this host; all remain far
inside the "interactive under 5 s" guidance.

## 14. Security — PASS

- No secrets, API keys, private keys, `localhost` or `127.0.0.1` in the bundle
- One external origin: `https://www.youtube.com` (the platform SDK), CSP-allowed
- **Removed this pass:** `HeadlessTest`, which shipped in production and attached
  a `window.runHeadlessDay` backdoor that ran a full 1440-minute simulation and
  flooded the console
- **Removed this pass:** the always-visible FPS/HEAP development overlay
- Verified absent from the shipped bundle: `HeadlessTest`, `runHeadlessDay`,
  `perf-fps`, `perf-heap`, `__IR`, `__IDBG`, `__sdk`, `vitest`, test harnesses
- Zero console errors across every session in this audit

`DebugPanel` remains, gated behind the backtick key and hidden by default. Noted
below rather than removed, since it has no default visual presence.

## 15. Package integrity — PASS

```
build/playables/the-world-is-watching.zip
SHA256  93bfb5dcf91cd997f81363aaacdf8851cd56a5c36c8255578ca1fbc6cbc9d4f8
```

| Metric | Value | Limit |
| --- | --- | --- |
| ZIP size | 1,069,275 B (1044 KiB) | MUST < 30 MiB |
| Files | 7 | MUST ≤ 8000 |
| Largest file | 3,045 KiB | MUST < 30 MiB |

`unzip -t`: no errors. Served from a nested path, **every asset returns 200 and
zero references begin with `/assets/`**. WASM is inlined into the main chunk —
there is no separate runtime asset to fetch. No sourcemaps, no dotfiles, no
test files.

## 16. Remaining P2 issues

| Item | Notes |
| --- | --- |
| Floating `import().then()` without `.catch` (`ObservationSystem` → `MemorySystem`, `EmergentStoryEngine` → `ConsequenceSystem`) | Makes memory/story timing depend on microtask scheduling and turns any error into an unhandled rejection. Root cause of the determinism boundary in §11. |
| Single 3 MB JS chunk | Inside the MUST limit, exceeds the 512 KiB SHOULD. Parse/compile cost is the main risk on low-end mobile. |
| Player position not persisted | Player respawns at the origin on reload; world state is restored. Deliberate. |
| `memories[]` uncapped | Save is 0.4% of the limit today; rumours are capped at 10/NPC. |
| `DebugPanel` behind the backtick key | Hidden by default, no default visual presence. |
| `PlayerController` never removes its window listeners | Guarded by a global flag, so no duplicate listeners. |
| Esc does not close modals | SHOULD, not MUST. `preventDefault()` is never called on Esc. |

**P0: 0 · P1: 0**

## 17. Commit

Branch `fix/final-pre-submission-hardening`, commit `386f332`.
