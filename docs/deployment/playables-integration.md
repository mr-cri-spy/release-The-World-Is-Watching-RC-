# Playables SDK Integration Design

## Target Architecture

```text
src/platform/youtube/
  ├── youtubePlayable.ts      # Main initialization and lifecycle hooks
  ├── youtubeTypes.ts         # TypeScript definitions for `window.ytgame`
  ├── youtubeLifecycle.ts     # firstFrameReady, gameReady wrappers
  ├── youtubePause.ts         # Pause/Resume event listeners
```

## Lifecycle Flow
1. `index.html` loads `<script src="https://www.youtube.com/game_api/ytgame.js"></script>` in `<head>`.
2. React mounts. R3F `<Canvas>` initializes.
3. Call `ytgame.game.firstFrameReady()`.
4. R3F `useProgress` tracks asset loading (WASM, shaders).
5. Once loaded, transition the Loading Screen out.
6. Call `ytgame.game.gameReady()`.
7. Bind `ytgame.system.onPause` to Zustand `setPaused(true)`.
8. Bind `ytgame.system.onResume` to Zustand `setPaused(false)`.

## Local Development Fallback
If `window.ytgame` is undefined (i.e. running via `npm run dev`), the abstraction layer will mock the lifecycle methods so the game remains fully playable without the SDK.
