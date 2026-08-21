# YouTube Playables — Current Requirements vs. Our Implementation

Researched 2026-08-21 from official Google/YouTube developer documentation.
Where an old project document disagrees with these pages, **these pages win.**

Official sources used:

- Developer portal — https://developers.google.com/youtube/gaming/playables/developer_portal
- Stability & performance — https://developers.google.com/youtube/gaming/playables/certification/requirements_stability
- Design — https://developers.google.com/youtube/gaming/playables/certification/requirements_design
- Programme overview — https://developers.google.com/youtube/gaming/playables

Status values: `VERIFIED`, `VERIFIED WITH CAVEAT`, `UNKNOWN`,
`MANUAL ACTION REQUIRED`, `NOT APPLICABLE`.

---

## A. Access and account

| Requirement | Current official rule | Our position | Status |
| --- | --- | --- | --- |
| Developer access | Portal is in **Private Preview**. *"Participation is by invitation only and may require additional agreements."* | We hold no invitation. | **MANUAL ACTION REQUIRED** |
| Channel | Requires *"channel manager permission on a YouTube channel that has been onboarded to YouTube Playables."* | Channel **Mashnu AI** exists and is owner-controlled, but is **not onboarded**. | **MANUAL ACTION REQUIRED** |
| How to request access | Official **Playables interest form** linked from the programme overview page. Developer access is *"in an early access stage."* | Not yet submitted. | **MANUAL ACTION REQUIRED** |
| Unsolicited concepts | Form states: *"We do not accept unsolicited game ideas or concepts. Please only submit fully developed games or games in a playable state."* | We have a playable, running build — we qualify to apply. | VERIFIED |
| Rights ownership | Applicant must confirm they own all rights to the game and its content and may license it. | Owner must self-certify. | **MANUAL ACTION REQUIRED** |
| Response guarantee | *"we may not be able to respond to every submission."* | No SLA. Access is not guaranteed. | VERIFIED |

**Creating a YouTube channel does not grant Playables access.** The channel is a
prerequisite, not the key. Onboarding is initiated by YouTube.

## B. Bundle and packaging

| Requirement | Official rule | Our build | Status |
| --- | --- | --- | --- |
| Initial bundle | MUST < 30 MiB; SHOULD < 15 MiB | ZIP **1.02 MiB** | VERIFIED |
| Total bundle | MUST < 250 MiB | 1.02 MiB | VERIFIED |
| Individual file | MUST < 30 MiB; SHOULD < 512 KiB | largest **3,041 KiB** | **VERIFIED WITH CAVEAT** — MUST met, SHOULD exceeded by the single 3 MB JS chunk |
| File count | MUST ≤ 8000 | **8** | VERIFIED |
| Relative paths | *"File references must use relative paths only."* | RC emitted `/assets/...` (absolute). Fixed on branch to `./assets/...`, re-verified `200 OK` from a nested `/game/` path. | **VERIFIED (branch) / FAIL (RC)** |
| Filename charset | alphanumeric plus `_ - .` | Vite hashed names comply | VERIFIED |
| Saved game data | MUST < 3 MiB; SHOULD < 500 KiB | Versioned JSON, rumours capped to 10/NPC; `memories[]` **not** capped | **UNKNOWN** — not measured under long play |

## C. Performance and stability

| Requirement | Official rule | Our build | Status |
| --- | --- | --- | --- |
| Load + interactive | SHOULD be under 5 seconds | Not measured on target hardware/network. 1.02 MiB transfer is small, but a 3 MB JS chunk plus Three.js + Rapier init is parse/compile-heavy on low-end mobile. | **UNKNOWN** |
| Peak JS heap | MUST NOT exceed 512 MB | Observed **25 MB** at idle in desktop preview | **VERIFIED WITH CAVEAT** — short desktop session only |
| Frame rate | Not specified in the stability doc | Observed **60 FPS** desktop | VERIFIED WITH CAVEAT |
| Reproducible crashes | MUST NOT have any | None seen; no long-run or mobile soak test performed | **UNKNOWN** |
| Standards-compliant Web APIs | MUST (JS, Canvas, WebGL) | React + Three.js (WebGL) + Rapier (WASM) | VERIFIED |

## D. Design and input

| Requirement | Official rule | Our build | Status |
| --- | --- | --- | --- |
| Responsive, all aspect ratios | MUST | r3f canvas is responsive by default; **not confirmed** — the browser pane was not compositing, so measured canvas size was unreliable | **UNKNOWN** |
| Maintain state on resize | MUST | Not tested | **UNKNOWN** |
| No orientation/posture lock | MUST NOT lock | No `screen.orientation` / lock APIs in source | VERIFIED |
| Touch input for all interactions | MUST | `nipplejs` joystick + `MobileControls.tsx` present | VERIFIED WITH CAVEAT — present, not verified on a real device |
| Mouse input for all interactions | MUST | Desktop controls present | VERIFIED |
| Keyboard input | SHOULD | `R`, `J`, `` ` ``, Shift, movement handled | VERIFIED |
| Esc closes modals | SHOULD | **No `Escape` handling anywhere in source.** Modals (Journal, WATCHR, dialogue) cannot be closed with Esc. | **GAP — SHOULD not met** |
| No `preventDefault()` on Esc | MUST NOT | No Esc handler at all, so trivially satisfied | VERIFIED |
| Haptics toggle if haptics used | MUST if applicable | No haptics used | NOT APPLICABLE |
| Clear text/graphics at all densities | MUST | Not verified across densities | **UNKNOWN** |
| Communicate end of content | MUST | Not verified | **UNKNOWN** |
| No in-game share prompts | MUST NOT | None in source | VERIFIED |
| No clickable external links | MUST NOT | No `<a>` / `window.open` in source | VERIFIED |
| No additional user agreements | MUST NOT | None | VERIFIED |
| No in-game exit/quit button | MUST NOT | None | VERIFIED |
| No branding/logos in title, description, thumbnails | MUST NOT | Metadata not yet authored — must respect this | **MANUAL ACTION REQUIRED** |

## E. Lifecycle SDK

The bundle loads the platform SDK externally:

```html
<script src="https://www.youtube.com/game_api/ytgame.js"></script>
```

`src/platform/youtube/` implements:

| Hook | Implemented | Notes |
| --- | --- | --- |
| `firstFrameReady()` | yes | `youtubePlayable.ts:14` |
| `gameReady()` | yes | `youtubePlayable.ts:26` |
| `system.onPause()` | yes | `youtubePlayable.ts:34` |
| `system.onResume()` | yes | `youtubePlayable.ts:40` |
| `system.isLowEndDevice()` | yes | `youtubePlayable.ts:49` |
| `game.saveData()` / `loadData()` | yes | `youtubeSave.ts`, with v1→v4 migrations |

All calls are guarded by `if (window.ytgame)` with local-dev fallbacks, so the
build runs standalone. Confirmed in preview: `typeof window.ytgame ===
"undefined"` outside YouTube and the fallback path logs correctly.

**Status: VERIFIED as implemented, UNKNOWN as accepted** — none of these
callbacks can be exercised against the real SDK without portal access.

## F. Metadata assets required at submission

From the portal workflow and design requirements:

| Asset | Requirement | Have it? |
| --- | --- | --- |
| Title | ≤ 50 characters, no branding | No |
| Short description | ≤ 150 characters, no branding | No |
| Thumbnails | 1:1, 5:7, 16:9, no branding/logos | **No** |
| Preview video | 16:9 | **No** |
| Genre | required | No |
| Publisher / developer info | required | No |
| Monetization prefs | interstitial + rewarded ad settings | No |

## G. Things that could not be determined

- Exact certification review turnaround (docs give no SLA)
- Region availability rules for a new title
- Age/content classification mechanics inside the portal
- Whether our specific CSP is accepted as-is by certification
- Whether a company entity (vs. individual) is required to license

These sit behind the portal, which is invitation-gated. They are marked
`UNKNOWN` rather than guessed.
