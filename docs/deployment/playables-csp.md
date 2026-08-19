# Content Security Policy (CSP) Audit

## Current Status
- `index.html` currently lacks a `<meta http-equiv="Content-Security-Policy">` tag. 
- While no external assets are fetched, the default behavior of Vite during development relies on inline scripts and `eval` which are blocked by standard Playables CSP.

## Required Playables CSP Structure
```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self' https://www.youtube.com;
  script-src 'self' 'wasm-unsafe-eval' https://www.youtube.com;
  style-src 'self' 'unsafe-inline';
  connect-src 'self';
  img-src 'self' data:;
  media-src 'self';
  font-src 'self';
  object-src 'none';
  base-uri 'none';
  form-action 'none';
">
```

## Audit Findings
| Resource | Status |
| -------- | ------ |
| External APIs / LLMs | None (Clean) |
| WebSockets | Unused `socket.io-client` dependency (Will Remove) |
| Images/Textures | None (Clean) |
| WASM | `@react-three/rapier` uses WASM. Requires `'wasm-unsafe-eval'` |
| Inline Styles | Emotion/Tailwind use inline styles. Requires `'unsafe-inline'` |
| External Scripts | Only the `ytgame.js` SDK is permitted |
