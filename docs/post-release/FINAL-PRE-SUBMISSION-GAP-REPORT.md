# Final Pre-Submission Gap Report

Date: 2026-08-21 · Branch: `post-release/youtube-and-growth`
Release tag `v0.1.1-rc` (`96d2b26`) and `main` (`a1d64f4`) were **not** modified.

## Decision: **B — TECHNICAL BLOCKER FOUND**

A P0 gameplay blocker was found during this pass. See §12.

---

## 1. Git state

| Ref | Commit |
| --- | --- |
| `HEAD` (post-release/youtube-and-growth) | `7537a63` → now advanced by this pass |
| `main` | `a1d64f4` |
| `origin/main` | `2c515c5` |
| tag `v0.1.1-rc` | `96d2b26` |
| tag `v0.1.0-rc-final` | `6aad762` |

Worktree clean. Remote has **no tags**. `main` is 9 commits ahead of
`origin/main` — the release still exists only on this machine. No retag, no
force push, no tag deletion was performed.

## 2. Build / tests

| Item | Result |
| --- | --- |
| `tsc -b --force` | PASS, 0 errors |
| `vite build` | PASS, 664 modules, ~24–33 s |
| `vitest run` | PASS, 7 tests / 2 files |
| Main JS | 3,114,709 B raw · **1,059 KiB gzip** |
| CSS | 19,502 B · 4.13 KiB gzip |
| ZIP | **1,068,183 B (1043 KiB)**, 8 files |

## 3. Nested-path test — PASS

Served the **shipped ZIP** (not `dist`) from `/game/` and `/playable/test/`.

All requests resolve relative and return 200:

```
GET /playable/test/assets/index-_eGU8gwU.js   200  (3,114,923 B)
GET /playable/test/assets/index-Cwy682wq.css  200  (19,802 B)
GET /playable/test/assets/AudioSystem-*.js    200  (2,249 B)
```

No request begins with `/assets/`, `/src/` or `/node_modules/`. No `.wasm` file
exists — Rapier's WASM is inlined into the main chunk. No fonts or icon files.

`https://www.youtube.com/game_api/ytgame.js` returns **status 0** here: this
sandbox has no external network. That is why the bundle falls back to local-dev
behaviour, and it is expected off-platform.

## 4. Load-to-interactive

5 cold loads, each from a **distinct path** so asset URLs differ and the cache is
genuinely cold.

| Load | HTML `responseEnd` | DOMContentLoaded | First Contentful Paint |
| --- | --- | --- | --- |
| cold1 | 20.2 ms | 461.4 ms | 1048 ms |
| cold2 | 23.9 ms | 365.0 ms | 968 ms |
| cold3 | 19.3 ms | 365.9 ms | 1400 ms |
| cold4 | 11.4 ms | 380.0 ms | 716 ms |
| cold5 | 16.0 ms | 365.7 ms | 1420 ms |

**FCP — min 716 ms · max 1420 ms · mean 1110 ms · median 1048 ms.**
**DCL — min 365.0 ms · max 461.4 ms · mean 387.6 ms · median 365.9 ms.**

Lifecycle timings, measured with an SDK shim so the bundle takes the **real**
Playables path (`window.ytgame` defined) rather than its fallback:

- `firstFrameReady()` — **~517 ms** after navigation start
- `gameReady()` — **~530 ms** after navigation start

Comfortably inside the "under 5 seconds" SHOULD.

**Caveats, stated plainly:** this is a desktop-class machine over localhost with
no gzip (python `http.server`). Real mobile hardware on a real network will be
slower — the 3 MB chunk must still be parsed and compiled. These numbers are a
floor, not a prediction.

## 5. Mobile — PASS (emulated)

| Viewport | Canvas CSS | Drawing buffer | DPR | Fills | Overflow | FPS |
| --- | --- | --- | --- | --- | --- | --- |
| 390×844 | 390×844 | 780×1688 | 2 | yes | none | 60 |
| 412×915 | 412×915 | 824×1830 | 2 | yes | none | 60 |

GL viewport spans the full buffer at both sizes. Canvas is the hit-target at
screen centre. No horizontal overflow.

Touch controls gate on `ontouchstart`/`maxTouchPoints`, so they do not mount
under plain viewport emulation. With touch emulated they mount and **work**:

- joystick base 96×96, ACT button 80×80 — both above the 44 px target
- joystick reachable despite the onboarding banner overlapping it
- knob tracks drag (`translate(28.28, -28.28)`, correctly clamped to 40 px) and
  recentres on release

**Gap:** `WATCHR [R]` and `JOURNAL [J]` are **34 px** tall — below the 44 px
recommended touch target.

Screenshots taken immediately after a resize show black margins. That is a
capture artifact — the compositor lags the resize; measurement confirms the
canvas is correct. Not reported as a defect.

## 6. Pause / resume — PASS

Through the shimmed SDK: 1 pause listener and 1 resume listener registered; both
invoke cleanly. The in-game clock is driven by an interval gated on `isPaused`,
so world time halts on pause and resumes after. Render loop continues at ~60 FPS
while paused, which is by design (simulation pauses, rendering does not).

## 7. Save / load — NOT VERIFIED

`saveData()` was never invoked during these sessions — no autosave fired and the
only manual trigger is behind the interaction system, which is broken (§12). The
serialized save size therefore **could not be measured**. `memories[]` is still
uncapped in `youtubeSave.ts`, so growth over a long session remains an open risk
against the 3 MiB MUST limit.

## 8. Security — PASS

No `.env`, secrets, API keys, `localhost`, `127.0.0.1`, debug endpoints or fake
APIs in the shipped bundle. Exactly one external origin
(`https://www.youtube.com`, the SDK), allowed by the page CSP.

## 9. Package

```
build/playables/the-world-is-watching.zip
SHA256  27e1ca9548f0e0b2ab08dd70dfe3d94c86601ec6d77650080826af3d0f5601c7
```

*(hash is for the pre-LoadingScreen-fix artifact; rebuild after §11 changes the hash)*

ZIP opens, `unzip -t` reports no errors, 8 files + 1 directory entry, no
sourcemaps, no dotfiles, no absolute paths, no secrets. All MUST limits pass;
the single 3 MB chunk exceeds the 512 KiB SHOULD.

## 10. Esc handling — documented, not added

Esc-to-close-modals is a **SHOULD**, not a MUST. `MUST NOT call preventDefault()
on Esc` is satisfied trivially (no Esc handler exists). Per instruction it was
**not** added: it is a genuine UX improvement but touches three modal components
and carries regression risk that is not worth taking while §12 is open.

## 11. Defects fixed this pass

### D4 — `gameReady()` never fired
### D5 — invisible overlay swallowed **all** pointer input (MUST-level)

Single root cause. `LoadingScreen.tsx` gated on
`!active && progress === 100`. The scene is entirely procedural — **there is not
one `useTexture`, `useGLTF`, `useLoader` or `Suspense` in the codebase** — so
drei's `useProgress` never registers an item, `progress` stays at `0`, and
`progress === 100` is unreachable.

Consequences, both confirmed in-browser:

1. `gameReady()` was never sent. Verified: still absent 24 s after load.
2. `setIsVisible(false)` never ran, so the full-screen overlay stayed mounted at
   `z-50` with `pointer-events: auto` and `opacity: 0` — invisible but
   intercepting everything. `elementFromPoint` returned the overlay at screen
   centre **and at all four corners, including both HUD buttons**. A synthetic
   click at centre never reached the canvas.

Only keyboard worked, because those listeners are on `window`. On mobile — no
keyboard — the game was entirely unplayable.

Fix: gate on `!active` one frame later, plus `pointer-events-none` on the faded
overlay as defence in depth.

Verified after fix: `gameReady` fires at ~530 ms · overlay unmounts ·
`elementFromPoint` returns `CANVAS` · synthetic click reaches the canvas.

## 12. **P0 BLOCKER — NPC interaction is not wired up**

`Interactable.tsx` shows the prompt `Press [E] to …` when the player is in range,
then never acts on it:

```tsx
// Listen for interaction key
useFrame(() => {
  if (inRange && window.playerInputInit) {
    // We will hook this up later, but for now we'll just log or prevent TS error
  }
})

// Hack to use onInteract to avoid TS error until fully implemented
if (false) onInteract();
```

`NPC.tsx:74` passes `onInteract={() => DialogueSystem.interact(...)}` — and it is
never called. Confirmed by search: **no `E`/`KeyE` keydown listener exists
anywhere in the codebase**, and `mobileInputState.isInteracting` is written by the
ACT button but **never read**.

Therefore, on desktop *and* mobile: approach NPC → prompt appears → press E or tap
ACT → **nothing happens**. Dialogue, choices, consequences, clue discovery and the
Journal/WATCHR loop that depends on them are unreachable.

This is the core premise of the game. It was not caught earlier because the
prompt text renders correctly, which looks like a working interaction.

**Not fixed here.** Wiring it is feature work, not gap closure, and it needs a
decision on input routing (keyboard + the unread mobile flag). It is the single
thing standing between this build and a playable submission.

## 13. Official requirements

Re-checked against the live Google docs this pass; no change from the matrix in
`youtube/current-requirements.md`. Portal remains **Private Preview, invitation
only**. Bundle, file-count, orientation, external-link, share-prompt and
exit-button rules all pass.

## 14. Interest form

Reachable, signed in as the owner's Google account. Page 1 requires an acknowledgment
checkbox that carries a rights-ownership certification, so it was **not** ticked
and **nothing was submitted**. That certification is the owner's to make.

## 15. Known limitations

- Save/load unverified; save size unmeasured; `memories[]` uncapped
- Heap grew 25 → 64 MB across a short session; no long-run soak test
- Timings are desktop/localhost/uncompressed — a floor, not mobile reality
- Touch verified via emulation, never on a physical device
- Human testing: **NOT PERFORMED**
- A debug FPS/HEAP panel at `z-[100]` ships in the production bundle

## 16. Manual owner actions

1. **Decide on §12** — wire up interaction, or accept that the build is not
   submittable. Everything else is ready.
2. **Push the release** — 9 commits and both tags exist only locally.
3. **Submit the interest form** — requires your rights certification.
4. **Resolve the tag mismatch** — tag is at `96d2b26`, not `a1d64f4`.
5. **Author metadata** — title, description, thumbnails, preview video.
