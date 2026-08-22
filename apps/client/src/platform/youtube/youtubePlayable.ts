import './youtubeTypes'
import { useGameState } from '../../store/useGameState'
import { SaveCoordinator } from './saveCoordinator'
import { AudioSystem } from '../AudioSystem'

// Module-level so repeated setup calls (StrictMode, remounts) cannot register
// duplicate SDK listeners — the SDK offers no way to unsubscribe.
let lifecycleBound = false
let audioBound = false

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
    // Registering twice would double every pause/resume and audio callback.
    if (lifecycleBound) return
    lifecycleBound = true

    if (window.ytgame) {
      window.ytgame.system.onPause(() => {
        console.log('[Playables] system.onPause triggered')
        // platformPaused halts the render loop; isPaused halts the simulation.
        useGameState.getState().setPlatformPaused(true)
        useGameState.getState().setPaused(true)
        AudioSystem.setPaused(true)

        // Short window before the game may be evicted, so bypass the debounce.
        SaveCoordinator.saveNow('pause')
      })

      window.ytgame.system.onResume(() => {
        console.log('[Playables] system.onResume triggered')
        useGameState.getState().setPlatformPaused(false)
        useGameState.getState().setPaused(false)
        // Audio comes back only if YouTube still permits it.
        AudioSystem.setPaused(false)
      })
    }

    YouTubePlayables.setupAudioListeners()
  },

  /**
   * Respect YouTube's own audio state. Without this the game would keep playing
   * sound after a viewer mutes YouTube.
   */
  setupAudioListeners: () => {
    if (audioBound) return
    audioBound = true

    const system = window.ytgame?.system
    if (!system) return

    try {
      if (typeof system.isAudioEnabled === 'function') {
        AudioSystem.setYouTubeAudioEnabled(system.isAudioEnabled())
      }
      if (typeof system.onAudioEnabledChange === 'function') {
        system.onAudioEnabledChange((enabled: boolean) => {
          console.log(`[Playables] onAudioEnabledChange -> ${enabled}`)
          AudioSystem.setYouTubeAudioEnabled(enabled)
        })
      }
    } catch (e) {
      // An older SDK without these APIs must not take the game down.
      console.warn('[Playables] audio settings unavailable', e)
    }
  },

  isLowEndDevice: () => {
    return window.ytgame?.system.isLowEndDevice() ?? false
  }
}
