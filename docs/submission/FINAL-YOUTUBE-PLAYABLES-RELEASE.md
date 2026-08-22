# Final YouTube Playables Release

## Identity

| Field | Value |
| --- | --- |
| Repository | `github.com/mr-cri-spy/release-The-World-Is-Watching-RC-` |
| Main commit | `91ae01f5ef0b0ca352f7065ca6bac5b7b18acbf8` (`91ae01f`) |
| Final tag | **`v0.1.1-playables-submission`** → `91ae01f` |
| PR | [#2](https://github.com/mr-cri-spy/release-The-World-Is-Watching-RC-/pull/2) — MERGED |
| Merge parents | `7c723be` (previous main) + `5c205ce` (integration branch) |
| Built from | detached checkout of `v0.1.1-playables-submission`, clean worktree |

### Tags — all prior releases untouched

| Tag | Commit | Status |
| --- | --- | --- |
| `v0.1.0-rc-final` | `162bcbd` | unchanged |
| `v0.1.1-rc` | `96d2b26` | unchanged |
| `v0.1.1-playables-rc-final` | `7e167f7` | unchanged |
| `v0.1.1-playables-final` | `7c723be` | unchanged |
| `v0.1.1-playables-submission` | `91ae01f` | **new** |

## Build and tests

| Check | Result |
| --- | --- |
| Tests | **96 / 96** across 9 files |
| TypeScript | **0 errors** |
| Production build | **PASS** |
| Save schema | v5, unchanged — `youtubeSave.ts` not modified by this PR |

Verified three times: on the branch pre-merge, on merged `main`, and on the
detached tag checkout that produced the artifact.

## Artifact

```
Filename  the-world-is-watching.zip
Path      build/playables/the-world-is-watching.zip
SHA256    07d89efd6538e0e93961aa03ee357c013a674f849b79b7f1bcb04755fc9759d7
Size      1,069,930 bytes (1044 KiB)
Entries   6 files
```

`unzip -t`: no errors. Hash re-verified with `sha256sum -c` before smoke testing;
no rebuild occurred afterwards.

| File | Raw | Gzip |
| --- | --- | --- |
| `assets/index-LlO2SEk2.js` | 3,123,164 B | 1,062,830 B |
| `assets/index-DMCt25Q5.css` | 19,498 B | 4,154 B |
| `assets/SecretSystem-Dh-w3vWD.js` | 1,309 B | 733 B |
| `assets/ConsequenceSystem-8f9cCXnZ.js` | 1,214 B | 605 B |
| `assets/ReputationSystem-C35CQXIq.js` | 1,040 B | 477 B |
| `index.html` | 927 B | 481 B |

**Reproducibility caveat:** the ZIP embeds file timestamps, so a rebuild yields
identical content with a different checksum. This hash belongs to this artifact.

## Package audit

| Check | Result |
| --- | --- |
| Nested-path serving | PASS — all assets 200 from `/sub/` |
| Absolute asset paths | **0** |
| `localhost` / `127.0.0.1` | 0 |
| Secrets / API keys / private keys | 0 |
| Personal identifiers | 0 |
| Debug overlay (`perf-fps`, `perf-heap`) | 0 |
| `HeadlessTest` / `runHeadlessDay` backdoor | 0 |
| Test-harness symbols (`__IR`, `__sdk`, `__audioProbe`, `vitest`) | 0 |
| Source maps / `.ts` / `.tsx` / tests / `.env` / `.md` | 0 |
| `node_modules` / dotfiles | 0 |
| Filename charset | all comply |

Single external request: `https://www.youtube.com/game_api/ytgame.js`, loaded
before the game module, CSP-allowed.

## T1 — saveData on material progress · PASS

A single `SaveCoordinator` watches the canonical store and computes a progress
signature (NPCs met, clues, secrets, world clues, stories, player relationship
standing). No polling, no per-frame hook, never writes before `loadData`
resolves, coalesces bursts, and skips writes when the signature has not moved.

| Evidence on the exact artifact | Result |
| --- | --- |
| Desktop: NPC met + dialogue choice | **1 save**, 12,104 B |
| Mobile fresh world: ACT → dialogue → choice | **2 saves** (progress, then pause) |
| Pure simulation churn (5 s) | **0 saves** |
| Re-meeting an already-known NPC | **0 saves** — correct dedupe |

The dedupe case is worth stating plainly: on a restored world where the NPC is
already known, meeting them again is not new progress and is correctly skipped.
This produced two apparent "failures" during testing; both were re-run against a
genuinely fresh world and passed.

## T2 — YouTube audio settings · PASS

`isAudioEnabled` and `onAudioEnabledChange` are read and subscribed, guarded so
an older SDK cannot throw. Output is gated on YouTube's state **and** pause
state, so un-pausing never overrides a YouTube mute.

Measured on the real `AudioContext`, not internal flags:

| State | Context | Master gain |
| --- | --- | --- |
| Running | `running` | 0.3 |
| YouTube muted | `suspended` | **0** |
| YouTube unmuted | `running` | 0.3 |
| Paused | `suspended` | **0** |
| Resumed | `running` | 0.3 |

AudioContexts created: **1**. Audio listeners: **1**. Pause listeners: **1**.
No duplication across repeated toggling. Same behaviour on mobile.

## T3 — Pause including rendering · PASS

`platformPaused` — set only by the SDK callbacks, deliberately separate from the
debug-panel `isPaused` — drives `<Canvas frameloop={platformPaused ? 'never' : 'always'}>`,
halting react-three-fiber's loop and therefore physics, NPC steering, camera and
animation together. The Canvas is not unmounted, so scene and Rapier state
survive and continue on resume.

Proven with WebGL draw calls, not state variables:

| Phase | Draw calls / 1.2 s |
| --- | --- |
| RUNNING | **11,764** |
| PAUSED | **0** |
| RESUMED | **11,245** |

Mobile: 0 paused → 10,512 resumed.

## SDK lifecycle · PASS

`firstFrameReady` → `loadData` → `gameReady`, correct order on every run of the
exact artifact: 330 → 330 → 358 ms, and 427 → 427 → 461 ms on reload. Load always
resolved before `gameReady`.

## Save / load · PASS

Reload restores the world: `metNPCs` `['npc_4']` preserved (a fresh world is
`[]`), world time 504 preserved (a fresh world is 480), 10 NPCs, simulation
active across Work / GoHome / Exercise / Explore, **0** NPCs below the world,
**0** outside bounds. Schema v5.

## Mobile · PASS

390×844, on the exact artifact:

| Check | Result |
| --- | --- |
| Canvas fills viewport | PASS |
| DPR-correct buffer | 780×1688 |
| Horizontal overflow | none |
| Joystick + ACT mount | PASS |
| ACT → dialogue | PASS (ANIKA, prompt `[TALK] STRANGER`) |
| Material save + pause save | PASS (2 saves, 12,010 B) |
| Audio mute / unmute | PASS |
| Render stops / resumes on pause | PASS (0 → 10,512) |
| Console errors | **0** |

## Security · PASS

Zero hits across the shipped bundle for personal identifiers, secrets, API keys,
private keys, `localhost`, debug overlays, backdoors and test-harness symbols.
Zero console errors in every session of this audit.

The `[Local Dev]` strings are the documented off-platform fallback used when
`window.ytgame` is absent; when the SDK is present every call goes through it.

## WASM — RISK ONLY

The privacy page lists WebAssembly among features that "may be declined". The
Certification FAQ, however, gives bundle-sizing guidance for Unity and Godot
titles and notes "both engines use `.wasm`" — WASM games plainly go through
certification. Discretionary review risk, not a prohibition. Rapier unchanged.

## Issue status

**P0: 0 · P1: 0 · P2: 6**

1. WASM discretionary review risk
2. Single 3 MB JS chunk — MUST met, 512 KiB SHOULD exceeded
3. Player position not persisted; player respawns at origin
4. `memories[]` uncapped (save is ~0.4% of the 3 MiB limit)
5. Esc does not close modals (SHOULD)
6. `gameReady` fires while the faded loading overlay is still mounted ~500 ms

Open question for certification: "MUST communicate end of content" (C13) has no
natural mapping onto an open-ended simulation with no win state.

## Not done

Not submitted to YouTube. Portal access remains invitation-only and has not been
granted — see `OWNER-ACTIONS.md`. Metadata (title, description, thumbnails,
preview video, genre, publisher) is still unauthored and is owner work.
