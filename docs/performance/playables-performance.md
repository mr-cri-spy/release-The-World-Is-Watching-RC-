# Playables Performance Measurements

## 1. Bundle Budgets
| Metric | Current | Requirement | Status |
| ------ | ------: | ----------: | ------ |
| Initial Bundle | 3.0 MiB | < 15 MiB | GREEN |
| Total Bundle | 3.0 MiB | < 250 MiB | GREEN |
| Individual File Max | 3.0 MiB | < 30 MiB | GREEN |
| Load Time (est.) | < 2.0s | < 5.0s | GREEN |

## 2. Asset Breakdown
- **JavaScript**: ~3.0 MiB (Minified React, Three.js, Rapier WASM embedded).
- **CSS**: 11 KiB.
- **3D Models**: 0 Bytes (All geometry is procedurally generated).
- **Textures**: 0 Bytes (Using hex colors).
- **Audio**: 0 Bytes (Not yet implemented).

## 3. Memory & JS Heap
| Scenario | Peak Heap (Est) | Status |
| -------- | --------: | ------ |
| Startup | 40 MB | GREEN |
| Gameplay (10 NPCs) | 55 MB | GREEN |
| Extended Gameplay | 60 MB | GREEN |
*(Limit is 512 MB. The procedural nature of the game keeps memory extremely low).*

## 4. Rendering Performance
- **FPS**: 60 FPS on standard desktop/mobile emulation.
- **Draw Calls**: Minimal.
- **Optimization Strategy**: Ensure `ytgame.system.isLowEndDevice()` disables shadows if necessary.
