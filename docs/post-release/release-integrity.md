# Release Integrity — v0.1.1-rc

Verified: 2026-08-21. Verification performed on a separate branch
(`post-release/youtube-and-growth`); the release itself was not modified.

## 1. Tag / commit discrepancy (IMPORTANT)

The operating brief stated `v0.1.1-rc → a1d64f4`. That is **not** what the
repository contains.

| Ref | Commit | Subject |
| --- | --- | --- |
| tag `v0.1.1-rc` | `96d2b26` | docs: Phase 7 Final Acceptance Report |
| `main` / HEAD | `a1d64f4` | docs: V0.1.1-RC Freeze Report |

`a1d64f4` is **two commits ahead** of the tag:

```
eb843bd  chore: add root tsconfig.json to limit language server scope
a1d64f4  docs: V0.1.1-RC Freeze Report
```

Diff `v0.1.1-rc..HEAD` is **46 added lines across 2 files**
(`docs/release/v0.1.1-rc/V0.1.1-RC-FREEZE.md`, `tsconfig.json`).
**Zero game source changed.**

This is a tagging bookkeeping error, not a code integrity problem: the tag was
placed before the commit that documents the freeze. `V0.1.1-RC-FREEZE.md` itself
records `Tag: v0.1.1-rc (points to 96d2b26)`, so the mismatch was known at freeze
time.

The tag was **not** moved or rewritten. Resolving it is an owner decision.

## 2. Publication status

`main` is **9 commits ahead of `origin/main`** and nothing is pushed.
`origin/main` is at `2c515c5` ("Release Candidate 0.1"). `git ls-remote --tags
origin` returns **no tags** — neither `v0.1.0-rc-final` nor `v0.1.1-rc` exists on
the remote. The release exists only on this machine.

## 3. Build

Command: `npm run build` (`tsc -b && vite build`) in `apps/client`.

- TypeScript project build: **PASS**, 0 errors
- Vite production build: **PASS**, 664 modules transformed
- Exit code: 0

Advisory emitted by Vite (not an error):

- `MemorySystem.ts` is both dynamically and statically imported, so the dynamic
  import cannot be split into its own chunk.
- Main chunk exceeds the 500 kB warning threshold.

## 4. Tests

Command: `npx vitest run` in `apps/client`.

- **2 test files, 7 tests, all passing.** Exit code 0.

Note: the earlier reported "7/7 suites" is inaccurate — it is 7 *tests* across
2 *files*. Coverage is thin for a simulation of this size; see Phase 8 notes.

## 5. Bundle

| Artifact | Raw | Gzip |
| --- | --- | --- |
| `index.html` | 0.93 kB | 0.47 kB |
| `index-*.css` | 19.50 kB | 4.13 kB |
| `index-*.js` (main) | 3,114.61 kB | 1,059.41 kB |
| `AudioSystem-*.js` | 1.95 kB | 0.75 kB |
| `SecretSystem-*.js` | 1.33 kB | 0.72 kB |
| `ConsequenceSystem-*.js` | 1.21 kB | 0.58 kB |
| `ReputationSystem-*.js` | 1.04 kB | 0.45 kB |
| `ClueSystem-*.js` | 0.62 kB | 0.35 kB |

Total `dist`: **3.1 MB across 8 files.** Packaged ZIP: **1,068,164 bytes
(1.02 MiB)**.

The five lazy chunks are ~1 kB each; effectively the whole game is in one 3 MB
chunk. Code splitting is not meaningfully in effect.

## 6. Runtime requirements

- Browser with WebGL and WASM (`wasm-unsafe-eval` is in the CSP for Rapier physics)
- No backend required by the client
- No network calls at runtime other than the YouTube Playables SDK
- `packages/server`, `packages/database` (`pg`) and `packages/ai-tools`
  (`@google/generative-ai`) exist in the monorepo but are **not** imported by the
  client and are **not** in the shipped bundle

## 7. Security scan

Scanned `dist/` for credentials, localhost references and dev URLs:

- No API keys, tokens, private keys, `localhost` or `127.0.0.1` in the bundle
- No `.env` file is tracked (`.gitignore` covers it)
- The only external origin referenced is `https://www.youtube.com` (the SDK),
  which is explicitly allowed by the page CSP
- The single `.env` substring in the bundle is an unrelated inline string, not a
  file reference or leaked value

CSP shipped in `index.html`:

```
default-src 'self' https://www.youtube.com;
script-src  'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.youtube.com;
style-src   'self' 'unsafe-inline';
connect-src 'self';
img-src     'self' data:;
media-src   'self';
font-src    'self';
object-src  'none';
base-uri    'none';
form-action 'none';
```

`'unsafe-inline'` on `script-src` is weaker than ideal but is required by the
current inline bootstrap.

## 8. Defects found during verification

Two defects were found that the freeze report did not record. Both are fixed on
`post-release/youtube-and-growth`; neither is fixed in the RC.

### D1 — Absolute asset paths break a nested-path deployment (certification blocker)

`vite.config` set no `base`, so `dist/index.html` emitted:

```html
<script src="/assets/index-*.js">
<link  href="/assets/index-*.css">
```

Playables certification requires *"File references must use relative paths
only."* Served from any non-root path the bundle would fail to load.

Reproduced by serving the bundle from `/game/`: with the RC build the assets
404. With `base: './'` the same paths resolve `200 OK`.

### D2 — `vite.config.js` silently shadows `vite.config.ts`

`tsconfig.node.json` is `composite: true` with no output redirect, so `tsc -b`
emitted `vite.config.js` and `vite.config.d.ts` **next to the source**, and all
three were committed. Vite resolves `vite.config.js` **before** `vite.config.ts`,
so the `.ts` config was dead code — editing it had no effect on the build.

This is why D1 could not be fixed by editing `vite.config.ts` alone. Fix:
redirect the composite project's emit to a scratch directory, delete and ignore
the emitted artifacts. (`noEmit` is not usable here — TS rejects it on a
referenced composite project with `TS6310`.)

### D3 — Three.js colours silently fall back (visual defect, found in browser)

`ModularBuilding.tsx:52` passed `.getHexString()` — which returns bare hex with
no `#` — straight back into a `color` prop:

```tsx
color={new THREE.Color(color).multiplyScalar(0.8).getHexString()}
```

Every load logged five warnings:

```
THREE.Color: Unknown color dddac9 / cb6e55 / 363952 / 74a18b / dbb981
```

Those five values are exactly the five `Downtown.tsx` building colours
(`#f4f1de`, `#e07a5f`, `#3d405b`, `#81b29a`, `#f2cc8f`) multiplied by 0.8, so all
five **roof parapets** rendered with a fallback colour instead of the intended
darkened shade. Fixed by prefixing `#`; console is now clean on load.

The dark ground is **not** part of this defect — it is `#2b2b2b` by design in
`Downtown.tsx:18`.

## 9. Verdict

| Check | Result |
| --- | --- |
| Build | PASS |
| TypeScript | PASS (0 errors) |
| Tests | PASS (7/7) |
| Bundle within Playables MUST limits | PASS |
| Secrets / dev-URL leakage | PASS |
| Relative-path requirement | **FAIL in RC** — fixed on branch |
| Worktree clean | PASS |

The RC builds, tests and runs. It is **not** shippable to Playables as-is
because of D1.
