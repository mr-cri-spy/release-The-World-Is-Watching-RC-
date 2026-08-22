# YouTube Playables — Integration Blocker Closure

Branch `fix/youtube-playables-integration`, based on `main` = `7c723be`.
Platform integration only. No gameplay, content, architecture or Phase 8 work.
`main`, `v0.1.1-rc` and `v0.1.1-playables-final` are untouched. Nothing pushed.

## Result

| Item | Result |
| --- | --- |
| **T1 Material Progress Save** | **PASS** |
| **T2 YouTube Audio** | **PASS** |
| **T3 Pause Rendering** | **PASS** |
| SDK lifecycle | PASS |
| Desktop | PASS |
| Mobile | PASS |
| Save/load | PASS |
| Performance | PASS |
| Security | PASS |
| Tests | **96 / 96** (was 75) |
| Build | PASS — 0 TypeScript errors |
| P0 | 0 |
| P1 | 0 |
| P2 | 6 |
| WASM | **RISK** — not a blocker |

---

## T1 — Save on material progress

**Was:** `saveData` had exactly one call site, `onPause`. The requirement is
*"MUST invoke saveData when players achieve material progress"*.

**Now:** a single coordinator, `saveCoordinator.ts`, owns all persistence
timing. It subscribes to the canonical store and computes a compact *progress
signature* — NPCs met, clues, discovered secrets, world clues, story count, and
the player's relationship standing with each NPC quantised to one decimal.
Ordinary simulation churn does not move that signature.

Design constraints honoured:

- Never writes before `loadData` resolves (`SaveCoordinator.start()` is called
  from the `loadData().then(...)` continuation)
- No polling interval, no per-frame hook — it reacts to state transitions
- Bursts coalesce into one write via a 1500 ms debounce
- A write is skipped entirely when the signature has not moved
- `saveNow()` bypasses the debounce for the short `onPause` window
- Rejections are swallowed; gameplay never awaits the write
- Existing v5 schema and migrations unchanged

### A real bug this caught

The first implementation reset the debounce timer on every store change. The
simulation mutates the store roughly twice a second, so the deadline was
continually pushed forward and **the save never fired**. Unit tests passed
because they had no background simulation; the browser test on the real build is
what exposed it. Fixed by not restarting a pending timer, and by rejecting
non-material changes before any timer is armed.

### Evidence (production build, Promise-based SDK mock)

| Check | Result |
| --- | --- |
| 5 s of pure simulation churn | **0 saves** |
| Meeting an NPC (ANIKA) | **1 save**, 11,546 B |
| Fresh world: meet NPC, then pause | save count 0 → **1** |
| Mobile: meet NPC (ARJUN) then pause | 1 → **2** (progress save, then pause save) |
| Re-meeting an already-known NPC | **no save** — correctly deduplicated |
| Before load resolves | **0 saves** |

The "no save" case is worth stating plainly: when a world is restored that
already contains a given NPC, meeting them again is not new progress and is
correctly skipped. Two apparent failures during testing were this behaviour, not
defects — confirmed by re-running against a genuinely fresh world.

## T2 — YouTube audio settings

**Was:** `isAudioEnabled` and `onAudioEnabledChange` appeared nowhere. A viewer
muting YouTube would still hear the game.

**Now:** both are read and subscribed in `YouTubePlayables.setupAudioListeners()`,
guarded so an older SDK cannot throw. `AudioSystem` gained two independent gates
— `youtubeAudioEnabled` and `paused` — and output is permitted only when both
allow it. Muting suspends the `AudioContext` *and* zeroes the master gain, so
ambient, footsteps and UI sounds stop together; one-shot sounds also return early
rather than constructing oscillators. No second global mute system was
introduced, and no mute button was added (the docs say defer to YouTube).

### Evidence — real `AudioContext`, not internal flags

Captured by wrapping the `AudioContext` constructor in the harness:

| Cycle | Muted | Unmuted |
| --- | --- | --- |
| 1 | `suspended`, gain **0** | `running`, gain **0.3** |
| 2 | `suspended`, gain **0** | `running`, gain **0.3** |
| 3 | `suspended`, gain **0** | `running`, gain **0.3** |

- AudioContexts created: **1** (no duplication)
- Audio listeners after 4 toggle cycles: **1** (no multiplication)
- Un-pausing while YouTube is still muted keeps audio silent (unit-tested)
- No throw when the SDK or audio context is absent
- Same behaviour verified at 390×844 and 412×915

## T3 — Pause including rendering

**Was:** 61 fps running vs 56 fps paused — the render loop kept going.

**Now:** a dedicated `platformPaused` store field, set only by the SDK
`onPause`/`onResume` callbacks, drives
`<Canvas frameloop={platformPaused ? 'never' : 'always'}>`. That halts
react-three-fiber's loop outright, which stops every `useFrame` consumer at
once: physics stepping, NPC steering, camera, animation and the player
controller.

`platformPaused` is deliberately separate from `isPaused`, which the debug panel
also toggles — halting rendering must answer only to the platform.

The Canvas is **not** unmounted, so scene graph and Rapier state survive and
continue from where they were. No hook ordering changed; no conditional mounting.

### Evidence — WebGL draw calls, not state variables

Measured by instrumenting `gl.drawElements` on the live canvas:

| Phase | Draw calls / 1.5 s |
| --- | --- |
| RUNNING | **12,870** |
| PAUSED | **0** |
| RESUMED | **13,013** |

Confirmed again in the combined desktop run (0 paused → 10,512 resumed) and on
both mobile viewports (0 paused → 8,437 and 8,931 resumed).

Audio suspends and resumes with it; save fires within the pause window.

## SDK lifecycle

`firstFrameReady` → `loadData` → `gameReady`, measured repeatedly on the exact
build: 109 → 109 → 141 ms, 236 → 237 → 256 ms, 268 → 268 → 295 ms. Order correct
every time, load always resolved before `gameReady`.

Listener registration is idempotent — module-level guards prevent duplicate
pause/resume/audio subscriptions, since the SDK offers no way to unsubscribe.

## Save / load

Reload restores the world: `metNPCs` `['npc_4']` preserved (a fresh world is
always `[]`), world time continued 502 → 503 rather than resetting to 480, 10
NPCs, simulation active across Work / GoHome / Exercise / Explore, 0 NPCs below
the world, 0 outside bounds. Schema still v5; migrations untouched.

## Mobile

| Check | 390×844 | 412×915 |
| --- | --- | --- |
| Canvas fills viewport | PASS | PASS |
| DPR-correct buffer | 780×1688 | 824×1830 |
| Horizontal overflow | none | none |
| Joystick + ACT mount | PASS | PASS |
| ACT → dialogue | PASS (ARJUN) | PASS |
| Audio mute / unmute | PASS | PASS |
| Render stops on pause | PASS (0 draws) | PASS (0 draws) |
| Render resumes | PASS (8,437) | PASS (8,931) |
| Save on progress + pause | PASS | PASS |
| Console errors | **0** | **0** |

## Performance

No regression. Rendering is unchanged while running and fully stopped while
paused, which is strictly less work than before. The coordinator adds one store
subscription and a signature comparison per state change — no per-frame cost, no
interval.

## Security

Shipped bundle scanned: **0** hits for personal identifiers, secrets, API keys,
private keys, `localhost`, `127.0.0.1`, `runHeadlessDay`, `HeadlessTest`,
`perf-fps`, `perf-heap`, `__IR`, `__IDBG`, `__sdk`, `__audioProbe`, `ytgame-sdk`
or `vitest`.

The `[Local Dev]` strings are the documented off-platform fallback used when
`window.ytgame` is absent. When the SDK **is** present every call goes through
it — that is a fallback, not a bypass.

## Bundle delta

Attributable entirely to these integration fixes.

| Metric | Before (`v0.1.1-playables-final`) | After | Delta |
| --- | --- | --- | --- |
| Main JS raw | 3,119,072 B | 3,123,164 B | +4,092 B |
| Main JS gzip | 1,060,990 B | 1,062,830 B | +1,840 B |
| ZIP | 1,069,275 B | 1,069,930 B | +655 B |
| Files | 7 | **6** | −1 |

The file count drops because `AudioSystem` is now a static import of
`youtubePlayable` (audio state must be applied synchronously on the SDK
callback), so its lazy chunk merged into the main bundle. All limits still pass.

## WASM — RISK, not a blocker

The privacy page lists WebAssembly among features that "may be declined". The
**Certification FAQ**, however, gives explicit bundle-sizing guidance for Unity
and Godot titles, noting "both engines use `.wasm`" — so WASM games are plainly
expected to go through certification.

Read together: discretionary review risk, not a prohibition. Per instruction,
Rapier is unchanged and no physics migration was attempted. Classified **R1 —
RISK**.

## Artifact

```
build/playables/the-world-is-watching.zip
SHA256  0ca8908c33cfb4c7d6a5f120841cc9a723c45593a1a8f0ad6ade7ed7863d1f13
Size    1,069,930 bytes · 6 files
```

`unzip -t`: no errors. This artifact is from the integration branch and is **not**
the tagged release; `v0.1.1-playables-final` still points at `7c723be`.

## Remaining P2 (6)

1. WASM discretionary review risk (R1)
2. Single 3 MB JS chunk — MUST met, 512 KiB SHOULD exceeded
3. Player position not persisted; player respawns at origin
4. `memories[]` uncapped (save is ~0.4% of the limit today)
5. Esc does not close modals (SHOULD)
6. `gameReady` fires while the faded loading overlay is still mounted for ~500 ms

Previously listed `DebugPanel` and `PlayerController` listener items remain
accurate but unchanged; "end of content" (C13) still has no natural mapping onto
an open-ended simulation and needs a certification ruling.
