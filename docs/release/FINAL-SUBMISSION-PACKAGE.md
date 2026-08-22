# Final Submission Package — The World Is Watching

Release freeze. No gameplay, simulation, UI, save-schema or SDK changes were
made in this pass; verification and packaging only.

## Identity

| Field | Value |
| --- | --- |
| Verified commit | `7e167f7ecd776a474c034a25e00d03990e6bec24` (`7e167f7`) |
| Branch | `fix/final-pre-submission-hardening` |
| Existing tag (preserved) | `v0.1.1-rc` → `96d2b26` — **not moved** |
| New submission tag | `v0.1.1-playables-rc-final` → `7e167f7` |
| Worktree | clean; `git diff HEAD` empty at build time |

## Build

Clean build (`dist/` removed first) from a worktree identical to `7e167f7`.

- `tsc -b`: **PASS**, 0 errors
- `vite build`: **PASS**
- Reproducible: rebuild produced the same asset hash (`index-ubb0qiUY.js`)

| Artifact | Raw | Gzip |
| --- | --- | --- |
| `assets/index-ubb0qiUY.js` | 3,119,072 B | 1,060,990 B |
| `assets/index-DMCt25Q5.css` | 19,498 B | 4,154 B |
| `assets/AudioSystem-dcBJW2_k.js` | 1,949 B | 777 B |
| `assets/SecretSystem-Cecua0IL.js` | 1,309 B | 733 B |
| `assets/ConsequenceSystem-BN7-Rl9K.js` | 1,214 B | 605 B |
| `assets/ReputationSystem-MezMkqbM.js` | 1,040 B | 478 B |
| `index.html` | 927 B | 480 B |

## Tests

**75 / 75 passing** across 8 files, verified at `7e167f7`.

## Package

```
build/playables/the-world-is-watching.zip
SHA256  93bfb5dcf91cd997f81363aaacdf8851cd56a5c36c8255578ca1fbc6cbc9d4f8
```

| Metric | Value | Platform limit |
| --- | --- | --- |
| ZIP size | **1,069,275 B** (1044 KiB) | MUST < 30 MiB |
| Files | **7** | MUST ≤ 8000 |
| Largest file | 3,119,072 B (3045 KiB) | MUST < 30 MiB |
| Uncompressed | 3,145,009 B | — |

`unzip -t`: no errors.

**Note on reproducibility:** the ZIP embeds file timestamps, so a rebuild
produces identical *content* but a different checksum. The hash above belongs to
this exact artifact and was recorded without rebuilding afterwards.

### Contents audit

Exactly 7 files, all under `assets/` plus `index.html`. Verified **absent**:
sourcemaps, `.ts`/`.tsx` sources, test files, `.env`, markdown, `node_modules`,
`.git*`.

Verified absent from the shipped JavaScript: `HeadlessTest`, `runHeadlessDay`,
`perf-fps`, `perf-heap`, `__IR`, `__IDBG`, `__sdk`, `vitest`,
`_resetLivePositions`, and every test-harness symbol.

Asset references are relative only:

```html
<script src="./assets/index-ubb0qiUY.js">
<link   href="./assets/index-DMCt25Q5.css">
```

No `localhost`, no `127.0.0.1`, no credentials, no private keys.

## Platform compatibility

The only network origin the bundle fetches is
`https://www.youtube.com/game_api/ytgame.js`, the platform SDK, which the page
CSP explicitly allows. Other `http(s)` strings present in the bundle are inert:
W3C XML namespace identifiers and React/react-three-fiber error-message URLs.
Neither is requested at runtime.

Rapier's WASM is inlined into the main chunk, so there is no separate runtime
asset to fetch.

SDK contract matches the current official reference:
`saveData(data: string): Promise<void>` and `loadData(): Promise<string>`, both
awaited with rejection handling. `firstFrameReady()` is called before
`gameReady()`.

## Final smoke test — run against the exact hashed ZIP

Served from a nested path. The pristine extraction was used for path and
integrity checks; a copy with a Promise-based SDK mock was used to exercise the
platform lifecycle. The shipped artifact itself was not modified.

| Check | Result |
| --- | --- |
| Boot | PASS |
| `firstFrameReady` | 282 ms (203 ms on reload) |
| `loadData` | 283 ms — before `gameReady` |
| `gameReady` | 285 ms |
| NPC interaction (desktop, E) | PASS — **ARJUN** |
| Dialogue + identity card | PASS |
| Choice → consequence | *"Thank you… that's really nice of you to say."* |
| Dialogue closes | PASS |
| Journal | PASS — opens, `CLUES` / `SECRETS DISCOVERED` tabs, closes |
| WATCHR | PASS — `LOCAL RUMOURS / PEOPLE / TRENDING` |
| Pause | PASS — 1 listener |
| Save on pause | PASS — v5, 14,476 B (**0.5%** of the 3 MiB limit) |
| Resume | PASS — 1 listener |
| Reload → load | PASS — `metNPCs: ['npc_2']` restored (a fresh world is `[]`); world time continued 700 → 719, not reset to 480 |
| Simulation active after load | PASS — Work / Sleep / Eat / Explore |
| NPCs below world | **0** |
| NPCs outside bounds | **0** |
| Mobile controls (390×844) | PASS — joystick + ACT mount, canvas fills, DPR-correct 780×1688, no overflow |
| Mobile ACT → dialogue | PASS — **KARTHIK** |
| FPS (mobile) | 60 |
| JS heap | 40.1 MB (limit 512 MB) |
| Console errors | **0** |

## Issue status

**P0: 0 · P1: 0 · P2: 7** — all documented and non-blocking:

1. Floating `import().then()` without `.catch` (`ObservationSystem` →
   `MemorySystem`, `EmergentStoryEngine` → `ConsequenceSystem`). Makes memory and
   story timing depend on microtask scheduling and turns any error into an
   unhandled rejection.
2. Single 3 MB JS chunk — inside the MUST limit, exceeds the 512 KiB SHOULD.
3. Player position not persisted; player respawns at the origin on reload.
4. `memories[]` uncapped; rumours capped at 10/NPC. Save is 0.5% of the limit.
5. `DebugPanel` behind the backtick key, hidden by default.
6. `PlayerController` never removes its window listeners (flag-guarded, so no
   duplicates).
7. Esc does not close modals — SHOULD, not MUST; `preventDefault()` is never
   called on Esc.

## Git

Remote `origin` is `https://github.com/mr-cri-spy/release-The-World-Is-Watching-RC-.git`
and currently contains **only** `refs/heads/main` at `2c515c5`. It has no tags
and none of the release branches. `v0.1.1-rc` was not moved.

## History rewrite (privacy)

Before the first push to the public remote, the documentation history was
rewritten to remove personal identifiers. Performed **before** any push, so
nothing was ever published.

Removed from every commit:

- the owner's personal email address
- the YouTube channel handle and channel ID
- the owner's local filesystem path (leaked an OS username)

Deliberately preserved: the company name **Mashnu AI**, the project name, all
technical architecture, findings, test results, release documentation and commit
messages.

Only three markdown files were touched. **No source file changed** — proven by
rebuilding after the rewrite and obtaining the identical asset hash
(`index-ubb0qiUY.js`).

Refs left untouched by the rewrite:

| Ref | Commit |
| --- | --- |
| `main` | `a1d64f4` — unchanged |
| `v0.1.1-rc` | `96d2b26` — unchanged |
| `v0.1.0-rc-final` | `6aad762` — unchanged |
| `phase-6/world-reactivity` | `de8c931` — unchanged |
| `phase-7/15-minute-experience` | `96d2b26` — unchanged |
| `release/final-self-check` | `f7f9821` — unchanged |

Refs rewritten:

| Ref | Old | New |
| --- | --- | --- |
| release commit | `f440cbd` | **`7e167f7`** |
| `fix/final-pre-submission-hardening` | `63759ca` | `b2dd868` → advanced by this doc commit |
| `fix/persistence-and-spatial-consistency` | `62ad7d5` | `b5d4096` |
| `post-release/youtube-and-growth` | `50a099b` | `e3443b6` |
| `v0.1.1-playables-rc-final` | → `f440cbd` | → **`7e167f7`** |

`git fsck --full --strict`: clean. A pre-rewrite bundle of all refs was taken
first and retained outside the repository.
