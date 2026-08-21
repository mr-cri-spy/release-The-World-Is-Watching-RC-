# Save / Load Audit

Date: 2026-08-21 · Branch: `post-release/youtube-and-growth`
Release tag `v0.1.1-rc` (`96d2b26`) and `main` (`a1d64f4`) untouched.

## Headline

The game has **no persistence lifecycle**. `youtubeSave.ts` is a complete,
well-written adapter that **nothing ever calls**. Worse, its type signatures do
not match the current Playables SDK, so even if it were wired up, **loading
would fail 100% of the time on the real platform**.

## 1. Call graph

Every persistence reference in the entire `src/` tree lives inside
`youtubeSave.ts` itself:

```
YouTubeSave.saveData()   <- 0 callers
YouTubeSave.loadData()   <- 0 callers
youtubeSave.ts           <- 0 importers
```

Verified by searching for `save`, `load`, `serialize`, `deserialize`, `persist`,
`hydrate`, `youtubeSave`, `gameSave`, `gameLoad`, `ytgame` across all `.ts`/`.tsx`.

What *does* exist:

```
App.tsx  ─ mount ─> YouTubePlayables.firstFrameReady()
                    YouTubePlayables.setupLifecycleListeners()
                          │
                          ├─ ytgame.system.onPause()  ─> setPaused(true)  + AudioSystem.suspend()
                          └─ ytgame.system.onResume() ─> setPaused(false) + AudioSystem.resume()

LoadingScreen ─ scene ready ─> YouTubePlayables.gameReady()
```

The pause handler is the natural save point and **does not save**. There is no
`visibilitychange`, `beforeunload`, `pagehide` or `freeze` listener anywhere.

## 2. Intended vs actual lifecycle

| Question | Answer |
| --- | --- |
| When *should* state save? | On `onPause` — official docs: *"The game has a short window to save any state before it is evicted."* |
| When *should* state load? | During init, before the world is presented / before `gameReady()`. |
| Is there any invocation? | **No.** Neither save nor load. |
| Is the implementation only an adapter? | Yes — serialization, migration and a local-dev localStorage fallback, fully implemented, never invoked. |
| Does the SDK expose a persistence lifecycle to connect to? | Yes: `ytgame.game.saveData()` / `loadData()`, plus `system.onPause()` as the documented save window. |

## 3. **SDK signature mismatch (P1)**

Official reference:

```ts
saveData(data: string): Promise<void>
loadData(): Promise<string>
```

`youtubeTypes.ts` declares:

```ts
saveData?: (data: string) => void
loadData?: () => string        // WRONG — returns a Promise
```

and `youtubeSave.ts` consumes it synchronously:

```ts
// @ts-ignore
rawData = window.ytgame.game.loadData()
...
let parsed = JSON.parse(rawData)   // JSON.parse(Promise) -> throws
```

On the real platform `JSON.parse` would receive a `Promise` object, throw, be
swallowed by the `catch`, and log *"Corrupted save data"*. **Load could never
succeed.** The `@ts-ignore` on that line is what let the mismatch through.

This is invisible in local dev because the fallback path uses
`localStorage.getItem()`, which really is synchronous.

Also unhandled: `saveData()` returns a rejectable Promise (quota, oversize,
platform error). Nothing would observe a failed save.

## 4. Schema coverage

Saved (`SaveDataV4`): `version`, `worldTime`, `stories`, `secrets`,
`playerKnowledge`, and per NPC `needs`, `mood`, `relationships`, `memories`,
`beliefs`, `rumours` (capped to last 10), `playerReputation`.

**Not saved:**

| Omitted | Consequence on load |
| --- | --- |
| NPC `id`, `currentAction`, `destination`, `position` | `npcs` is replaced with objects missing execution state; NPCs resume with `currentAction === undefined` |
| `worldClues` | Undiscovered clues in the world vanish |
| `worldTruths` | World facts lost |
| `storySeeds` | Pending story seeds lost |
| `timeSpeed` | Reverts to default |

`playerKnowledge` (clues, discoveredSecrets, metNPCs) **is** covered, so the
Journal work from the previous commit persists correctly once saving exists.

Covered by tests that assert these gaps explicitly, so they cannot regress
silently.

## 5. Migrations — PASS

| Path | Result |
| --- | --- |
| v1 → v3 → v4 | PASS |
| v2 → v3 → v4 | PASS |
| v3 → v4 | PASS, `metNPCs` present |
| unknown/future version | Refused, world untouched |

The `metNPCs` omission in the v3→v4 migration (fixed in the previous commit) is
now regression-tested: `NPC.tsx` spreads that array on first meeting and would
have thrown on any migrated save.

## 6. Save size — comfortably inside the limit

Measured on a **realistic** world, not an empty one: a full simulated day
(1440 ticks, 10 NPCs, hourly interaction events) plus 20 clues, 10 discovered
secrets and all NPCs met.

| Metric | Value |
| --- | --- |
| JSON length | **37,453 characters** |
| UTF-16 bytes | **74,906 (~73 KiB)** |
| Platform MUST | < 3 MiB |
| Usage | **2.4% of limit** |

Also inside the 500 KiB SHOULD. The per-NPC 10-rumour cap is the main bound on
growth and is regression-tested. `memories[]` remains uncapped — the largest
remaining growth risk over very long sessions, though a full day stays tiny.

## 7. Runtime test — **NOT POSSIBLE**

There is no legitimate save trigger to exercise. No autosave was invented to
manufacture a pass.

**SAVE INVOCATION: MISSING. LOAD INVOCATION: MISSING.**

## 8. Failure handling

| Scenario | Before | After |
| --- | --- | --- |
| Missing save | Safe | Safe |
| Empty string | Safe | Safe |
| Corrupt JSON | Safe (caught) | Safe |
| Unknown future version | Safe (refused) | Safe |
| **Partial v4 save** | **Crashed the simulation** | **Fixed** |

### Fixed this pass

A truncated v4 save wrote `npcs: undefined` straight into the store. The next
simulation tick then threw `Cannot read properties of undefined` in
`ConsequenceSystem.resolveStory`. Because `EmergentStoryEngine` resolves stories
through a floating `import('./ConsequenceSystem').then(...)` with **no `.catch`**,
this surfaced as an unhandled promise rejection — 96 of them in one test run.

`loadData` now applies only fields that are present and well-formed, and
backfills `playerKnowledge` arrays. A partial save degrades instead of
destroying the live world.

**Still open (not fixed, out of scope):** that dynamic import has no `.catch`,
so any error inside story resolution becomes an unhandled rejection rather than a
handled fault.

## 9. NPC position audit — **REQUIRES FIX (P1)**

**This is not unused debug data. Core simulation logic depends on it.**

- **Writer:** `SimulationEngine.ts:54`, once, at initialization
  (`position: profile.homeLocation`). **The tick never updates it.**
- **Physics:** the Rapier bodies in `NPC.tsx` move freely and are never written
  back to the store.

Observed live: four NPCs reported store position `[0,0,0]` while their physics
bodies were at `~[0,2,22]`.

Readers that depend on it:

| Consumer | Use | Effect of staleness |
| --- | --- | --- |
| `ObservationSystem.ts:25` | distance from NPC to event, gates **who witnesses an event** | Witnessing computed against home locations, not where NPCs are |
| `SocialPropagation.ts:16` | groups NPCs by exact position key to **exchange rumours** | Grouping reflects shared *home*, not proximity |
| `DecisionEngine.ts:34,97,142` | sets destinations to a target's position; enemy avoidance | NPCs navigate to where someone *lived* |
| `ConsequenceSystem.ts:22` | event location for a public argument | Wrong location |

So the game's central "who saw what, and how does the rumour spread" premise is
running on fictional geometry.

### Why a naive fix would make it worse

`SocialPropagation` groups by an **exact string key**:

```ts
const locKey = `${npc.position[0]},${npc.position[1]},${npc.position[2]}`
```

That only ever matches *because* positions are frozen constants shared by NPCs
with the same `homeLocation`. Start syncing real physics positions and no two
floats will ever be equal, so rumour grouping would silently stop working
entirely.

**Any position-sync fix must be paired with changing that grouping to a
radius/spatial-bucket test.** That is a behavioural change to the simulation and
deserves its own focused pass with before/after comparison — it is not a
one-liner, and it is not something this audit should land blind.

## 10. Required fix — recommendation, not implemented

Per instruction, nothing was auto-wired. The minimal correct integration:

**WHY** — Playables may evict a paused game; official guidance names `onPause` as
the save window. Without it, all progress is lost every session.

**WHERE** — `YouTubePlayables.setupLifecycleListeners()` in `youtubePlayable.ts`,
which already owns `onPause`/`onResume` and already imports game state.

**WHEN** — save inside the existing `onPause` handler; load once during init,
**before** `gameReady()` and **before** `SimulationEngine.start()` seeds a fresh
world, so the load cannot be overwritten by initialization.

**WHAT STATE** — the existing `SaveDataV4` payload, extended to cover the §4 gaps
(NPC execution state, `worldClues`, `worldTruths`) if resumed worlds are meant to
be faithful.

**Prerequisite:** fix the Promise signatures first (§3). Wiring load before that
guarantees a corrupt-save log on every real session.

### Load bootstrap ordering risk

`App.tsx` currently calls `SimulationEngine.start()` on mount, which seeds NPCs
when `Object.keys(state.npcs).length === 0`. A load must therefore complete
*before* that check, or the fresh world will win. This is a genuine race and is
the main reason load wiring should not be dropped in casually.

## 11. Risk summary

| Item | Severity | Status |
| --- | --- | --- |
| No save/load invocation | **P1** | Open — by design pending decision |
| SDK Promise signature mismatch | **P1** | Open — load would always fail |
| NPC store position never updated | **P1** | Open — simulation reads stale data |
| Partial save destroyed live world | P2 | **Fixed** |
| Schema omits NPC execution state, world clues, truths | P2 | Documented |
| Floating promise without `.catch` in story resolution | P2 | Documented |
| `memories[]` uncapped | P3 | Documented |
| Save size | — | PASS, 2.4% of limit |
| Migrations | — | PASS |

## 12. Changes made this pass

- `youtubeSave.ts` — load now applies only present, well-formed fields and
  backfills `playerKnowledge` arrays (fixes the partial-save crash).
- `youtubeSave.test.ts` — **new**, 14 tests: realistic save-size measurement,
  rumour cap, schema coverage (including explicit gap assertions), v1/v2/v3
  migrations, and failure safety.

No autosave was added. No simulation behaviour was changed.
