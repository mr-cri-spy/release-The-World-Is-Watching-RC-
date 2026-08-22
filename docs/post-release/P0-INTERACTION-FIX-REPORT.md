# P0 Interaction Fix Report

Date: 2026-08-21 · Branch: `post-release/youtube-and-growth`
Release tag `v0.1.1-rc` (`96d2b26`) and `main` (`a1d64f4`) untouched.

## Root cause

The P0 had **two independent causes**. Fixing only the first would not have made
interaction reachable.

### Cause 1 — the interaction command was never invoked

`Interactable.tsx` rendered the `Press [E] to …` prompt and then discarded the
callback:

```tsx
useFrame(() => {
  if (inRange && window.playerInputInit) {
    // We will hook this up later, but for now we'll just log or prevent TS error
  }
})
if (false) onInteract();
```

`NPC.tsx:74` and `ClueItem.tsx:27` both passed real handlers in. Neither ran.
There was no `E` keydown listener anywhere in the codebase, and
`mobileInputState.isInteracting` was written by the mobile ACT button but never
read by anything.

### Cause 2 — range was measured from the camera, not the player

`Interactable` computed `state.camera.position.distanceTo(objPos)` against a
3-unit threshold. `ThirdPersonCamera` places the camera at offset
`(1.2, 1.5, 6)` — **~6.32 units behind the player**.

So a candidate had to be within 3 units *of the camera*, i.e. roughly 3.3–9.3
units **behind** the player. Walking towards an NPC could never satisfy it. Even
with the command wired, the prompt would essentially never fire in normal play.

This was confirmed empirically before fixing: with the player standing at
`(0, 1.5, 0)` and four NPCs seeded at `[0,0,0]`, the registry reported **zero**
candidates in range across 10 s of polling.

## Files changed

| File | Change |
| --- | --- |
| `components/interaction/interactionRegistry.ts` | **New.** Single interaction command + nearest-candidate registry. |
| `components/interaction/InteractionController.tsx` | **New.** The only `E` listener in the app, with cleanup. |
| `components/interaction/Interactable.tsx` | Removed dead `if (false)`; registers/clears itself; measures from the player; clears a stranded prompt on unmount. |
| `components/player/playerPosition.ts` | **New.** Player world position published for range checks. |
| `components/player/PlayerController.tsx` | Publishes player position each frame. |
| `components/ui/MobileControls.tsx` | ACT button routes into the shared command. |
| `App.tsx` | Mounts `InteractionController` once. |
| `components/interaction/interactionRegistry.test.ts` | **New.** 8 tests. |

No new dependencies. No simulation, quest, story, UI-redesign or Phase 8 work.

## Architecture

Both inputs converge on one command, as specified:

```
E ──┐
    ├─> InteractionRegistry.trigger() ─> nearest candidate ─> onInteract()
ACT ┘
```

- Interactables register `{distance, onInteract}` each frame while in range and
  clear on leaving range or unmounting.
- `trigger()` picks the **nearest** candidate, and is suppressed while paused or
  while a dialogue is already open — so repeated presses cannot stack dialogue.
- `onInteract` is read through a ref, so the inline arrows in `NPC`/`ClueItem`
  never leave a stale closure in the registry.

## Desktop implementation

One `keydown` listener, added and removed in a single `useEffect`. Ignores
`e.repeat` (key-repeat), and ignores events targeting `input`, `textarea`,
`select` or `contentEditable`. `DialogueUI` has no keyboard controls, so nothing
was displaced. Camera controls are untouched.

## Mobile implementation

The ACT button calls the same `InteractionRegistry.trigger()`. It still writes
`mobileInputState.isInteracting` for movement-state parity. Dispatching at the
source rather than polling a flag means a fast tap can never be dropped between
frames. There is no mobile-only gameplay path.

## Test results — driven through the real production bundle

Verified by walking the player with genuine keyboard events and tapping the real
ACT element, served from a nested path.

| Check | Result | Evidence |
| --- | --- | --- |
| Prompt appears near NPC | PASS | `PRESS [E] TO [TALK] STRANGER` |
| **E opens dialogue** | PASS | Karthik: *"Hello there. Nice weather today."* |
| NPC identity revealed on first meet | PASS | `KARTHIK / FITNESS ENTHUSIAST` |
| Dialogue choices render | PASS | Be Kind / Be Neutral / Be Dismissive |
| Choice changes outcome | PASS | Be Kind → *"Thank you… that's really nice of you to say."* |
| Dialogue closes | PASS | overlay count 0 |
| Re-interact after close | PASS | dialogue reopens |
| **ACT opens dialogue** | PASS | same Karthik flow, touch-emulated 390×844 |
| Rapid E (8 presses) | PASS | exactly 1 dialogue, no stacking |
| ACT spam (6 taps) | PASS | exactly 1 dialogue |
| Nearest-of-two selection | PASS | NPC at 1.35 chosen over clue at 1.88 |
| **Clue interaction** | PASS | `CLUE DISCOVERED — A discarded ledger detailing unusual municipal expenses.` |
| Clue removed after pickup | PASS | registry count 3→0 |
| No duplicate clue | PASS | second E does nothing |
| Prompt cleared on despawn | PASS | fixed (see below) |
| Console errors | PASS | zero |
| Debug hooks absent from shipped bundle | PASS | `__IR`/`__IDBG` undefined |

### Additional bug found and fixed during testing

An interactable that unmounted while the player stood in range left its
`Press [E] to …` prompt on the HUD forever — the prompt was only cleared by the
distance branch, never on unmount. Observed with a despawning clue. Now cleared
in the unmount cleanup. Verified: after clue pickup the prompt disappears.

## Edge cases

Covered: nothing in range, in range, two candidates, leaving range, unmount
while in range, dialogue already open, rapid E, ACT spam, immediate re-interact.
8 unit tests plus in-browser confirmation.

## Input cleanup

- Exactly one `E` listener, removed on unmount.
- Registry entries cleared on leaving range **and** on unmount — verified by
  count returning to 0 after clue pickup.
- No stale closures (handler read via ref).
- No accumulation across sessions.

Pre-existing and untouched: `PlayerController` attaches its movement listeners
behind a global `window.playerInputInit` flag and never removes them. Out of
scope, noted.

## Regression

| Item | Result |
| --- | --- |
| TypeScript (`tsc -b`) | PASS, 0 errors |
| Unit tests | PASS, **15/15** (was 7, +8 new) |
| Production build | PASS |
| Package | PASS — 1,068,656 B, 8 files |
| SHA256 | `8f9e05f675e0b54c66faa3ff076c05cc20f0337c23f49854c740d3b5ede5d5a7` |

## Performance

60 FPS sustained during interaction. Registry work is one `Map` write per
in-range interactable per frame with a reused vector — no per-frame allocation
added. No listener growth.

**Concern (pre-existing, not from this change):** JS heap climbed from ~25 MB to
~113 MB over an extended session. Well under the 512 MB limit but worth a soak
test.

## Not fixed — outside "interaction/input routing" scope

### Journal does not record picked-up clues — **FIXED (follow-up commit)**

Originally FAIL: `PlayerLogUI` renders `playerKnowledge.clues`, but clue pickup
called only `discoverSecret()`, which writes `playerKnowledge.discoveredSecrets`.
Nothing populated `clues`.

Resolved by routing physical pickup through the existing canonical producer,
`ClueSystem.addClue()`. See "Journal clue data model" below.

### Save/load — NOT VERIFIED

`YouTubeSave` has **zero call sites**. Nothing autosaves, saves on pause, or
saves on interaction. Save/load cannot be exercised through gameplay at all, so
no save result is reported. Wiring persistence is a separate system.

### Store NPC positions are stale

`npcState.position` stays at the seeded value while the physics bodies move —
four NPCs reported `[0,0,0]` while their bodies were at `~[0,2,22]`. Interaction
is unaffected (it reads the physics body), but anything reasoning about NPC
position from the store is working from stale data. Worth a look.

## Verdict

The P0 is resolved: NPC dialogue and clue interaction are reachable on desktop
and mobile through one shared command. Two acceptance items — Journal update and
save/load — remain open for reasons unrelated to interaction routing.

---

# Journal clue data model (follow-up)

## Canonical model

`playerKnowledge.clues: Clue[]` is the single record of what the player knows,
and `ClueSystem.addClue()` is its only producer. That producer already existed
and was already used by `SecretSystem`; physical clue pickup simply bypassed it.

```
WorldClue (world object)
   └─ pickup ─> ClueSystem.addClue()  ──> playerKnowledge.clues ──> Journal
              └ discoverSecret()      ──> playerKnowledge.discoveredSecrets
```

`WorldClue` stays a spawn/placement record only. It is **not** a second
representation of player knowledge — it is deleted from the world on pickup.
`clues` and `discoveredSecrets` hold two different facts (a journal entry, and an
unlocked secret), not two copies of one.

`addClue()` supplies id, `timestamp` (from `worldTime`), `visibility: 'Private'`,
and de-duplicates by `summary`.

## Field mapping — no invented content

| Clue field | Source |
| --- | --- |
| `summary` | `WorldClue.description`, verbatim |
| `relatedEntities` | `[WorldClue.secretId]` |
| `source` | `'Physical Evidence'` — describes the discovery mechanism |
| `reliability` | `'High'` — directly observed, matching `SecretSystem`'s use for first-hand knowledge |
| `id`, `timestamp`, `visibility` | generated by `addClue()` |

`source` and `reliability` are required by the `Clue` type and absent from
`WorldClue`, so a value had to be chosen. Both describe *how* the clue was
obtained rather than adding narrative content.

## Supporting fixes

- `GameState.playerKnowledge` was typed `any`, which is exactly what let the
  Journal and clue discovery drift onto different fields. Now typed
  `PlayerKnowledge`. Typecheck passes with no other changes, so the rest of the
  codebase already matched the contract.
- The v3→v4 save migration built `playerKnowledge` without `metNPCs`. `NPC.tsx`
  spreads that array on first meeting and would have thrown on a migrated save.
  Added.

## Save compatibility

No schema version bump. `SaveDataV4` already serializes `playerKnowledge`
wholesale and restores it on load, so clues persist with the existing schema
once saving is actually invoked.

## Test results — production bundle, nested path

| Check | Result |
| --- | --- |
| Physical clue interaction | PASS — `CLUE DISCOVERED: A discarded ledger detailing unusual municipal expenses.` |
| Journal shows the clue | PASS — no longer "empty" |
| Summary rendered | PASS |
| Source rendered | PASS — `Source: Physical Evidence` |
| Reliability rendered | PASS — `RELIABILITY: High` |
| Timestamp rendered | PASS — `0h ago` |
| Close and reopen Journal | PASS — entry persists |
| 10 rapid re-interactions | PASS — exactly 1 entry |
| Stale prompt after pickup | PASS — cleared |
| Console errors | PASS — zero |
| Unit tests | PASS — 21/21 (was 15, +6) |
| TypeScript | PASS — 0 errors |
| Production build | PASS |

Bundle is now 7 files rather than 8: `ClueSystem` became a static import of
`ClueItem`, so its lazy chunk merged into the main bundle.

## Persistence — still NOT VERIFIED

`YouTubeSave` continues to have **zero call sites**. Nothing autosaves, saves on
pause, or saves on discovery. Clue persistence across a reload therefore cannot
be exercised, and no save result is claimed. No autosave was invented to make
this look green.
