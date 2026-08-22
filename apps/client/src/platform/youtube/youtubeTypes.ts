/**
 * Mirrors the current YouTube Playables SDK reference.
 *
 * saveData and loadData are asynchronous: both return Promises and reject with
 * an ytgame.SdkError on failure. An earlier version of this file declared
 * loadData as returning a plain string, which made the load path JSON.parse a
 * Promise and fail on every real session.
 */
export interface YTGame {
  game: {
    firstFrameReady: () => void
    gameReady: () => void
    saveData?: (data: string) => Promise<void>
    loadData?: () => Promise<string>
  }
  system: {
    onPause: (callback: () => void) => void
    onResume: (callback: () => void) => void
    isLowEndDevice: () => boolean
    /**
     * YouTube's own audio state. Certification requires the game to respect it
     * rather than only its own controls.
     */
    isAudioEnabled?: () => boolean
    onAudioEnabledChange?: (callback: (enabled: boolean) => void) => void
  }
}

declare global {
  interface Window {
    ytgame?: YTGame
  }
}
