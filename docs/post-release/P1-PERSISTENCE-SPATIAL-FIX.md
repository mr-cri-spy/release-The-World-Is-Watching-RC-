# P1 — Persistence + Spatial Consistency

Date: 2026-08-22 · Branch: `fix/persistence-and-spatial-consistency`
Release tag `v0.1.1-rc` (`96d2b26`) and `main` (`a1d64f4`) untouched. Not pushed.

## 1. SDK mismatch — fixed

Re-verified against the current official SDK reference:

```ts
saveData(data: string): Promise<void>
loadData(): Promise<string>
```

Both "reject with an `ytgame.SdkError` when failed", and errors "may be
undefined". `firstFrameReady()` **MUST** be called before `gameReady()`.

`youtubeTypes.ts` had declared `loadData: () => string`. The adapter then
`JSON.parse`d that result directly, behind an `@ts-ignore` that existed only to
silence the wrong signature. On the real platform this would parse a `Promise`,
throw, and be swallowed as *"Corrupted save data"* — **load could never
succeed**. Local dev hid it because the fallback uses synchronous
`localStorage`.

Now: signatures corrected, `@ts-ignore` removed, both calls awaited.

## 2. Save architecture

`YouTubeSave.saveData(): Promise<boolean>` — never throws, never rejects.

- Serializes the world to `SaveDataV5`
- Refuses to write anything ≥ 3 MiB (the platform MUST limit)
- Uses `ytgame.game.saveData` when present, `localStorage` otherwise
- Catches SDK rejection and returns `false`

**Write policy:** exactly one save point — the platform's `onPause` window.
No interval saves, no per-frame saves, no save-on-every-state-change. Official
guidance: *"The game has a short window to save any state before it is
evicted."* The call is async and fire-and-forget, so it never blocks the render
loop.

## 3. Load architecture

`YouTubeSave.loadData(): Promise<boolean>` — resolves `true` only when state was
actually applied, so the caller knows whether to seed a fresh world.

Failure modes, each returning `false` and leaving the world untouched: SDK
rejection, absent save, empty string, invalid JSON, unsupported version,
migration failure, and a payload with no usable fields.

### Bootstrap ordering

`SimulationEngine.initializeNPCs()` seeds a fresh world whenever `npcs` is
empty, so a load that lands afterwards would be discarded. `App.tsx` now awaits
the load before starting the engine:

```
firstFrameReady() → loadData() → SimulationEngine.start() → (LoadingScreen) gameReady()
```

Measured in-browser: `loadData` at **231 ms**, `gameReady` at **234 ms**,
`firstFrameReady` before both — ordering requirement satisfied.

**Known nuance:** `gameReady()` is owned by `LoadingScreen` and can fire before
the restored state is applied. The window is ~3 ms and NPC components read the
store reactively, so the swap is not visible, but the two are not formally
sequenced.

## 4. Schema v5

v4 stored no NPC execution state, so a restored world had NPCs with
`currentAction === undefined` and no position. v5 adds, per NPC: `id`,
`currentAction`, `actionTargetId`, `destination`, `position`; and globally:
`worldTruths`, `storySeeds`, `worldClues`.

Migrations: **v1 → v3 → v4 → v5**, all tested. The v4 → v5 step rebuilds
execution state from the NPC profiles. Absent collections stay *absent* rather
than becoming `{}`, so a truncated save cannot blank out the live world on
apply.

**Not persisted:** player position and `timeSpeed`. The player respawns at the
world origin on reload. Deliberate and documented, not an oversight.

## 5. Save size

| Source | Bytes (UTF-16) |
| --- | --- |
| Headless full simulated day + 20 clues | 74,906 (~73 KiB) |
| Live browser session (v5, 10 NPCs) | 10,730 |
| Platform MUST | 3,145,728 |

Worst measured case is **2.4% of the limit**. The per-NPC 10-rumour cap remains
the main bound on growth and is regression-tested.

## 6. NPC position architecture

### Semantics

- **Physical position** — continuous coordinates owned by the Rapier bodies,
  published to a module registry every frame (`spatial.ts`), and copied into
  `npcState.position` once per simulation tick (2 Hz, not per frame).
- **Semantic location** — already carried by `npcState.destination` and the
  schedule in `npcProfiles`. **No parallel location enum was introduced**: every
  consumer below needs real proximity, and a second representation would be a
  second source of truth.

When physics is not running the registry is empty and stored positions are left
alone, so headless seeded runs stay reproducible.

### Consumers and what each needed

| System | Reads position for | Source now used |
| --- | --- | --- |
| `ObservationSystem` | distance from NPC to event → who witnesses it | physical |
| `SocialPropagation` | grouping NPCs who can talk | physical (radius) |
| `DecisionEngine` | destination of a target NPC; enemy avoidance | physical |
| `ConsequenceSystem` | location of a public argument | physical |

All four previously read a value frozen at the seeded home location.
`ObservationSystem`'s confidence falloff (`1 - distance/maxRadius`) is unchanged
— it now simply receives true distances, so witnesses are neither universal nor
absent.

## 7. Social propagation — exact equality removed

Was:

```ts
const locKey = `${npc.position[0]},${npc.position[1]},${npc.position[2]}`
```

That only matched because positions were frozen constants shared by NPCs with
the same `homeLocation`. With live physics positions no two floats would ever be
equal and gossip would have stopped entirely — which is precisely why the
position sync could not be landed on its own.

Now `clusterByProximity(entries, SOCIAL_RADIUS)`: greedy clustering against a
**5-unit** radius, matching the `visibilityRadius` already used for gossip
events. Ids are sorted first, so grouping is order-stable and deterministic.

## 8. Determinism

Same seed + same inputs produce identical worlds, verified over 480 simulated
minutes comparing moods, actions, positions, memory/rumour/belief counts,
relationships and stories — with and without position sync active. Different
seeds produce different worlds.

One real non-determinism was found and excluded from comparison rather than
papered over: story **ids** embed `Date.now()`. The seeded random component was
byte-identical across runs, confirming the simulation itself is reproducible;
only the wall-clock id differs, which is by design.

## 9. Bugs found and fixed along the way

### 9.1 Event subscriptions were skipped for loaded worlds (P1)

`ObservationSystem.initialize()` and `RelationshipSystem.initialize()` were
called **inside** the `if (npcs is empty)` branch. Wiring load meant a restored
world would get **no event listeners at all** — NPCs would never observe events,
form memories, or update relationships. The world would look alive and be inert.

Both calls moved out of the branch. `EventBus` has no unsubscribe, so both are
now idempotent to avoid double-processing every event on restart.

### 9.2 Half the cast was falling out of the world (P1)

Surfaced the moment real positions reached the store. A live save contained:

```
npc_1  y = -10434.14
npc_2  y = -10354.20
npc_3  y = -10399.85
npc_4  y = -10353.56
npc_5  y = -10266.68
```

**5 of 10 NPCs below the world.** Root cause: the ground's top surface is
`y = 0` and NPCs spawned with their capsule *centre* at `y = 0` — the collider
(half-extent 1.2) started deeply embedded, so Rapier ejected some bodies upward
and tunnelled the rest straight through. The player never hit this because it
spawns at `y = 5` and falls cleanly.

Fixed two ways: NPCs now spawn at `max(y, NPC_SPAWN_Y = 2)`, which also repairs
a fallen position restored from an old save; and the position sync ignores any
body below `WORLD_FLOOR_Y = -5`, so a fallen NPC can never poison proximity
checks or be written into a save.

Verified in-browser after the fix: **0 of 10 below the world**, all resting
between y 1.19 and 6.98.

## 10. Evidence

### Runtime save/load (production bundle, nested path, Promise-based SDK mock)

| Check | Result |
| --- | --- |
| `loadData` called at startup | PASS — 231 ms, before `gameReady` |
| `firstFrameReady` before `gameReady` | PASS |
| No save on fresh boot | PASS |
| Save fires on `onPause` | PASS — "Saved 13238 bytes" |
| Reload restores the world | PASS |
| Restored `metNPCs` | PASS — `['npc_7']`; a fresh world is always `[]` |
| Restored `worldTime` | PASS — continued from 532, not reset to 480 |
| Restored `worldClues` | PASS |
| NPC count | PASS — 10 |
| Console errors | PASS — zero |

`metNPCs` is the decisive discriminator: clock drift alone could not distinguish
a restored world from a fresh one, so the test meets an NPC first.

### Mobile

| Check | 390×844 | 412×915 |
| --- | --- | --- |
| Canvas fills viewport | PASS | PASS (earlier pass) |
| DPR-correct drawing buffer | PASS (780×1688) | PASS |
| Horizontal overflow | none | none |
| Touch controls mount | PASS | PASS |
| Save on pause | PASS — 13,130 bytes | — |
| Load on startup | PASS — `metNPCs` restored | — |
| FPS | 60 | 60 |

**Not re-verified this pass:** ACT → dialogue on mobile. It was verified in the
P0 pass on the same routing code, which is unit-tested and unchanged, but no NPC
wandered into range during this round's attempts. Reported as untested here
rather than assumed.

### Performance

| Metric | Before | After |
| --- | --- | --- |
| FPS | 60 | **60** (measured over 2 s, matches HUD) |
| JS heap | ~25 MB | **32 MB** (limit 512 MB) |
| Simulation tick | 2 Hz | unchanged |
| Load | — | 231 ms to `loadData` |

Position sync adds one `Map` write per NPC per frame and one comparison per NPC
per tick. FPS held at 60 across five pause/save/resume cycles.

**Save duration was not isolated** — the measurement window included a
deliberate 400 ms wait, so all that can be said is that the save completes
inside it without dropping frames.

## 11. Tests

**66 passing** (was 35). New coverage: Promise-based SDK mock (save, load,
rejected load, rejected save, malformed data, absent save), full save→wipe→load
round trip, v1/v2/v3/v4 migrations, partial and corrupt saves, proximity
clustering, radius boundaries, near-but-unequal floats, order independence,
position sync, out-of-world rejection, spawn height, rumour spread by distance,
and deterministic replay with and without position sync.

## 12. Remaining risks

| Item | Severity | Status |
| --- | --- | --- |
| `gameReady()` not formally sequenced after load | P3 | ~3 ms window, documented |
| Player position not persisted | P3 | By design, documented |
| No world bounds — walking off the 100×100 map falls forever | **P2** | Pre-existing, unfixed |
| Floating `import().then()` without `.catch` in `EmergentStoryEngine` | P2 | Pre-existing, unfixed |
| `memories[]` uncapped | P3 | Save is 2.4% of limit today |
| Story ids embed `Date.now()` | P3 | Cosmetic |
| `PlayerController` never removes its window listeners | P3 | Pre-existing |
| Mobile ACT → dialogue not re-verified this pass | P3 | Verified previously |

The world-bounds gap is worth attention: it is trivially reachable by a player
holding a direction, and produces a black screen with no recovery.
