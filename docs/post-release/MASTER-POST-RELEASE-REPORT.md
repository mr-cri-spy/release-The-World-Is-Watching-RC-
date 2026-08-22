# Master Post-Release Report — The World Is Watching

Date: 2026-08-21
Release under evaluation: `v0.1.1-rc`
Working branch: `post-release/youtube-and-growth`
The release tag and `main` were **not** modified.

---

## 1. Repository status

- Repo: `<repo root>`
- Remote: `https://github.com/mr-cri-spy/release-The-World-Is-Watching-RC-.git`
- Worktree: clean at start of work
- **`main` is 9 commits ahead of `origin/main`; nothing is pushed**
- **The remote has no tags at all.** The release exists only locally.

## 2. Release status — tag mismatch

The brief asserted `v0.1.1-rc → a1d64f4`. The repository disagrees:

- tag `v0.1.1-rc` → **`96d2b26`**
- `main` HEAD → **`a1d64f4`** (2 commits ahead)

The delta is **46 lines across 2 files, docs + a root `tsconfig.json`. No game
source.** The freeze report itself records the tag as pointing at `96d2b26`, so
this was known. It is a bookkeeping error, not corruption. **The tag was left
untouched** — retagging is an owner decision.

## 3. Build

`npm run build` (`tsc -b && vite build`): **PASS**, 0 TypeScript errors,
664 modules. Two non-fatal Vite advisories (chunk > 500 kB; a module both
statically and dynamically imported, defeating its code-split).

## 4. Tests

`npx vitest run`: **PASS — 7 tests across 2 files.**

Correction to prior reporting: this is 7 *tests*, not "7 suites". For a
simulation of this scope, coverage is thin.

## 5. Browser validation — PARTIAL

Served from a **nested path** to reproduce Playables hosting. Loads, renders,
60 FPS, 25 MB heap, lifecycle hooks fire, **0 console errors, 0 warnings** after
fixes. Gameplay flows, mobile viewport and touch were **not** driven end-to-end
and are not claimed. See `browser-validation.md`.

## 6. Mobile validation — NOT PERFORMED

`nipplejs` joystick and `MobileControls.tsx` exist in source but were not
verified on a device or a trustworthy emulated viewport.

## 7. Performance

Desktop preview only: 60 FPS, 25 MB heap (limit 512 MB). **Load-to-interactive
was not measured**, and it is the metric most at risk: a single 3 MB JS chunk
plus Three.js and Rapier WASM initialisation is parse/compile-heavy on low-end
mobile, against a SHOULD of under 5 seconds.

## 8. Security

No credentials, tokens, dev URLs or `localhost` in the bundle. `.env` untracked.
One external origin (`https://www.youtube.com`, the SDK), explicitly allowed by
the CSP. `'unsafe-inline'` on `script-src` is the weakest point.

## 9. Current YouTube requirements

Full matrix in `youtube/current-requirements.md`, sourced from official Google
developer documentation. Headline: bundle limits are met comfortably
(**1.02 MiB / 8 files** against 30 MiB / 8000), and the MUST-NOT design rules
(no orientation lock, no external links, no share prompts, no exit button) all
pass.

## 10. Submission readiness

**Not ready.** Two classes of blocker:

- **Platform:** no portal access (§11).
- **Content:** no title, description, thumbnails, preview video, genre or
  publisher details exist.

The *code* is now packaging-compliant on the branch.

## 11. Account and portal status

The Playables Developer Portal is in **Private Preview** —
*"Participation is by invitation only and may require additional agreements."*
It requires channel manager permission on a channel **that has been onboarded by
YouTube**.

- Channel **Mashnu AI** exists and is owner-controlled.
- The mailbox was searched: **zero** Playables correspondence — no invitation, no
  onboarding, no portal access.

**Creating a channel does not grant Playables access.** The only official route
is the Playables interest form, and YouTube states it may not respond to every
submission.

## 12. Submission status

**NOT SUBMITTED.** No submission ID exists. No draft was created — the portal is
unreachable without an invitation. Nothing was fabricated.

## 13. Manual owner actions

1. **Submit the official Playables interest form.** Requires a legal
   self-certification of rights ownership, so it must be done by the owner. It
   is the only route to access.
2. **Decide the tag question** — retag `v0.1.1-rc` to `a1d64f4`, or leave it and
   correct the documentation.
3. **Push the release** — 9 commits and both tags exist only locally. A single
   disk failure loses the release.
4. **Author metadata** — title (≤50), description (≤150), thumbnails (1:1, 5:7,
   16:9), 16:9 preview video, genre, publisher. No branding or logos.
5. **Real human playtesting** — still `NOT PERFORMED`.

## 14. Defects found and fixed on the branch

| ID | Severity | Defect |
| --- | --- | --- |
| D1 | **Certification blocker** | Absolute asset paths (`/assets/...`) violate the relative-paths requirement |
| D2 | High (latent) | Committed `vite.config.js` silently shadowed `vite.config.ts`, making config edits no-ops |
| D3 | Medium (visual) | `getHexString()` without `#` broke five building roof colours |

Plus one **unfixed gap**: no `Escape` handling anywhere, so modals cannot be
closed with Esc — a SHOULD-level design requirement.

## 15. Risks

- **The release is unpushed and untagged remotely.** Highest-probability loss
  event, and entirely avoidable.
- **Access is not purchasable or earnable on a timeline.** Invitation-only means
  the schedule is not ours.
- **Load-to-interactive is unmeasured** and is the likeliest certification
  failure if access is granted.
- **D2 class of bug can recur** — committed build artifacts shadowing source is
  silent by nature.
- Test coverage (7 tests) is too thin to catch simulation regressions.

## 16. Unknowns

Review turnaround, region availability, age/content classification mechanics,
CSP acceptance, and whether a company entity is required — all sit behind the
gated portal. Marked unknown rather than guessed.

## 17. Recommended next step

**OPTION B — MANUAL ACTION REQUIRED**, with an engineering track running behind
it.

The platform path is blocked by an invitation the owner must request. Everything
technical that could be done without portal access has been done. The highest-
value engineering work while waiting is measuring and fixing load-to-interactive,
adding Esc handling, and validating mobile — not new features.

**Phase 8 implementation is not recommended yet.** Building more content before
the loop is validated on a real device, by real humans, would add surface area to
something whose core has never been played by anyone.
