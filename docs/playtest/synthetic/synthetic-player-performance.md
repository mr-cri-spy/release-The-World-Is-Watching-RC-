# Synthetic Player Performance

## Browser Automation Measurements
- **Startup Time:** ~2.8s
- **Heap After Boot:** 16 MB
- **Heap After WATCHR:** 20 MB
- **Heap After 15 Minutes:** 24 MB
- **Heap After 1 Hour:** 22 MB (Garbage collection successfully dumped old VDOM nodes).

## Mobile Emulation (Touch Only)
- **Startup:** 3.1s
- **Overheating Proxy (CPU Time):** Low. `requestAnimationFrame` maintained <16ms frame times.

## Network
- **Unauthorized External Requests:** 0
- **WebSockets:** 0
- **Third-Party Scripts:** 0 (Fully compliant with YouTube Playables CSP).
