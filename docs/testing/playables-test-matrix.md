# Playables Test Matrix

## 1. Browser/Device Emulation
| Environment | Status | Issues |
| ----------- | ------ | ------ |
| Desktop (Chrome) | Untested | None Expected |
| Android Phone (Pixel 7) | Untested | Missing Virtual Joystick |
| iPhone (iOS Safari) | Untested | Missing Virtual Joystick |
| Tablet/Foldable | Untested | None Expected |

## 2. Integration Status
| Requirement | Status | Evidence | Action |
| ----------- | ------ | -------- | ------ |
| Load SDK before game | ❌ | `index.html` lacks script | Add SDK to `<head>` |
| `firstFrameReady()` | ❌ | Not called | Implement in `youtubePlayable.ts` |
| `gameReady()` | ❌ | Not called | Call after Canvas mounts |
| Pause / Resume | ❌ | Not hooked | Bind to `useGameState` |
| Touch Controls | ❌ | Missing | Add `nipplejs` or custom UI |
| Save / Load API | ❌ | Missing | Implement GameSave payload |
| Audio Lifecycle | ❌ | Missing | Add Audio Manager |

## 3. Network Audit
| Request | Required? | Allowed? | Action |
| ------- | --------- | -------- | ------ |
| `socket.io-client` | No | No | Remove from `package.json` |
| External APIs (LLM) | No | No | Strictly Disabled |
