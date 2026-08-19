import './youtubeTypes'
import { useGameState } from '../../store/useGameState'

let firstFrameReported = false
let gameReadyReported = false

export const YouTubePlayables = {
  firstFrameReady: () => {
    if (firstFrameReported) return
    firstFrameReported = true
    
    if (window.ytgame) {
      console.log('[Playables] firstFrameReady() reported')
      window.ytgame.game.firstFrameReady()
    } else {
      console.log('[Local Dev] firstFrameReady() simulated')
    }
  },

  gameReady: () => {
    if (gameReadyReported) return
    gameReadyReported = true

    if (window.ytgame) {
      console.log('[Playables] gameReady() reported')
      window.ytgame.game.gameReady()
    } else {
      console.log('[Local Dev] gameReady() simulated')
    }
  },

  setupLifecycleListeners: () => {
    if (window.ytgame) {
      window.ytgame.system.onPause(() => {
        console.log('[Playables] system.onPause triggered')
        useGameState.getState().setPaused(true)
        import('../AudioSystem').then(({ AudioSystem }) => AudioSystem.suspend())
      })

      window.ytgame.system.onResume(() => {
        console.log('[Playables] system.onResume triggered')
        useGameState.getState().setPaused(false)
        import('../AudioSystem').then(({ AudioSystem }) => AudioSystem.resume())
      })
    }
  },

  isLowEndDevice: () => {
    return window.ytgame?.system.isLowEndDevice() ?? false
  }
}
