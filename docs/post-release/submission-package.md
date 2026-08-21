# Playables Submission Package

Built by `scripts/package-playable.sh` from the client production build.
The script fails the build rather than shipping a non-compliant bundle.

## Output

```
build/playables/the-world-is-watching.zip
```

| Metric | Value | Limit | Result |
| --- | --- | --- | --- |
| ZIP size | 1,068,164 B (1.02 MiB) | MUST < 30 MiB, SHOULD < 15 MiB | PASS |
| File count | 8 | MUST ≤ 8000 | PASS |
| Largest file | 3,041 KiB | MUST < 30 MiB, SHOULD < 512 KiB | MUST pass, SHOULD exceeded |

## Contents

```
index.html
assets/index-*.js      (3,041 KiB — main chunk)
assets/index-*.css     (19 KiB)
assets/AudioSystem-*.js
assets/SecretSystem-*.js
assets/ConsequenceSystem-*.js
assets/ReputationSystem-*.js
assets/ClueSystem-*.js
```

## Gates enforced by the script

1. `index.html` must exist at bundle root.
2. **No absolute asset paths** (`src="/..."` / `href="/..."`) — this is the
   defect that made the RC bundle non-compliant.
3. Bundle size, file count and largest-file limits.
4. Secret / dev-leak scan for `localhost`, `127.0.0.1`, private keys and
   API-key-shaped strings.
5. Sourcemaps (`*.map`) and dotfiles are excluded from the shipped ZIP.

Current run: **PASS**.

## Deliberately excluded

`.env` (never tracked), sourcemaps, test files, `node_modules`, the `apps/server`
/ `packages/database` / `packages/ai-tools` workspaces (not imported by the
client), and all development URLs.

## External request

The bundle makes exactly one external request, to the platform SDK:

```html
<script src="https://www.youtube.com/game_api/ytgame.js"></script>
```

This is required by Playables and is allowed by the page CSP
(`script-src ... https://www.youtube.com`). Subresource Integrity is
intentionally **not** applied: the SDK is a platform-managed, mutable script and
pinning a hash would break when YouTube updates it.

## Not included — owner must supply

- Title (≤ 50 chars, no branding)
- Short description (≤ 150 chars, no branding)
- Thumbnails at 1:1, 5:7 and 16:9 (no branding or logos)
- 16:9 preview video
- Genre, publisher and developer details
- Monetization preferences

## Reproduce

```bash
cd apps/client && npm run build && cd ../.. && ./scripts/package-playable.sh
```
