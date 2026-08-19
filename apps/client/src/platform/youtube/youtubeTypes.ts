export interface YTGame {
  game: {
    firstFrameReady: () => void
    gameReady: () => void
    saveData?: (data: string) => void
    loadData?: () => string
  }
  system: {
    onPause: (callback: () => void) => void
    onResume: (callback: () => void) => void
    isLowEndDevice: () => boolean
  }
}

declare global {
  interface Window {
    ytgame?: YTGame
  }
}
