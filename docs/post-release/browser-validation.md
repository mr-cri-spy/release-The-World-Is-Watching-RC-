# Browser Validation

Date: 2026-08-21. Build: production `dist` from
`post-release/youtube-and-growth`.

## Method

The bundle was served from a **nested path** (`http://localhost:8099/game/`)
rather than a server root. This deliberately reproduces the Playables hosting
condition and is what exposed the absolute-path defect.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| Page loads from nested path | PASS | title `The World Is Watching` |
| JS asset resolves | PASS | `GET /game/assets/index-*.js → 200 OK` |
| CSS asset resolves | PASS | `GET /game/assets/index-*.css → 200 OK` |
| Lazy chunk resolves | PASS | `GET /game/assets/AudioSystem-*.js → 200 OK` |
| Renders 3D scene | PASS | screenshot: street, NPC, buildings, trees, lamp |
| HUD present | PASS | `WATCHR [R]` and `JOURNAL [J]` visible |
| Frame rate | 60 FPS | in-game debug readout |
| Heap | 25 MB | in-game debug readout (limit 512 MB) |
| Lifecycle hooks fire | PASS | `firstFrameReady() simulated`, `Starting engine...` |
| SDK absent outside YouTube | PASS (expected) | `typeof window.ytgame === "undefined"`, fallbacks used |
| Console errors | **0** | — |
| Console warnings | **0 after fix** (was 10) | see below |

### Before the fix

Every load emitted ten warnings:

```
THREE.Color: Unknown color dddac9
THREE.Color: Unknown color cb6e55
THREE.Color: Unknown color 363952
THREE.Color: Unknown color 74a18b
THREE.Color: Unknown color dbb981
```

Traced to `ModularBuilding.tsx:52` (`getHexString()` returns hex without `#`).
The five values are the five `Downtown.tsx` building colours × 0.8, so all five
roof parapets rendered with a fallback colour.

### After the fix

Loaded in a **fresh tab** to rule out console buffering. Output was exactly:

```
[Local Dev] firstFrameReady() simulated
[Simulation] Starting engine...
```

Zero warnings, zero errors.

## Not validated

These were **not** tested and must not be reported as passing:

- Mobile viewport / responsive behaviour and state-preservation on resize. The
  browser pane was not compositing frames, so canvas-size readings were
  unreliable and were discarded rather than reported.
- Real touch input on a physical device.
- Movement, camera, dialogue, choices, clue discovery, WATCHR, Journal, save,
  load, pause, resume and restart as **interactive flows**. The scene renders and
  the engine starts; the loop was not driven end-to-end.
- Load-to-interactive timing on target mobile hardware/network.
- Long-session stability, save-file growth, memory over time.

## Consequence

`browser validation: PARTIAL`. The build loads, renders and runs cleanly from a
nested path, which is the specific thing that had to be proven for packaging.
Gameplay-flow and mobile validation remain open.
