import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { PlayerController } from './components/player/PlayerController'
import { Downtown } from './components/world/Downtown'
import { EnvironmentLighting } from './components/world/EnvironmentLighting'
import { NPCManager } from './components/npc/NPCManager'
import { HUD } from './components/ui/HUD'
import { DebugPanel } from './components/ui/DebugPanel'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { MobileControls } from './components/ui/MobileControls'
import { YouTubePlayables } from './platform/youtube/youtubePlayable'
import { YouTubeSave } from './platform/youtube/youtubeSave'
import { SaveCoordinator } from './platform/youtube/saveCoordinator'
import { useGameState } from './store/useGameState'
import { SimulationEngine } from './simulation/SimulationEngine'
import { WatchrUI } from './components/ui/WatchrUI'
import { PlayerLogUI } from './components/ui/PlayerLogUI'
import { OnboardingOverlay } from './components/ui/OnboardingOverlay'
import { DialogueUI } from './components/ui/DialogueUI'
import { InteractionController } from './components/interaction/InteractionController'
import { useEffect } from 'react'

export function App() {
  const platformPaused = useGameState(state => state.platformPaused)

  useEffect(() => {
    let cancelled = false

    // Report first frame as soon as React mounts the application
    YouTubePlayables.firstFrameReady()
    // Setup Playables pause/resume listeners
    YouTubePlayables.setupLifecycleListeners()

    // Initialize Audio
    import('./platform/AudioSystem').then(({ AudioSystem }) => {
      AudioSystem.init()
    })

    // The save must be restored before the engine starts, because
    // SimulationEngine.initializeNPCs() seeds a fresh world whenever `npcs` is
    // empty. Starting first would race the load and the fresh world would win.
    // loadData never rejects; it resolves false when there is nothing to apply.
    YouTubeSave.loadData().then(restored => {
      if (cancelled) return
      if (restored) console.log('[Playables] Resumed a saved world.')
      SimulationEngine.start()
      // Only arm saving once the load has resolved, so a write can never
      // clobber cloud data that had not been read yet.
      SaveCoordinator.start()
    })

    return () => {
      cancelled = true
      SaveCoordinator.stop()
      SimulationEngine.stop()
    }
  }, [])

  const requestPointerLock = () => {
    document.body.requestPointerLock()
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-black relative" onClick={requestPointerLock}>
      <OnboardingOverlay />
      <LoadingScreen />
      <HUD />
      <DebugPanel />
      <WatchrUI />
      <PlayerLogUI />
      <DialogueUI />
      <MobileControls />
      <InteractionController />

      {/*
        Certification requires pausing *all* execution on onPause, rendering
        included. frameloop="never" stops react-three-fiber's loop outright,
        which also stops every useFrame consumer: physics, NPC steering, camera
        and animation. The Canvas is not unmounted, so scene and physics state
        survive and continue on resume.
      */}
      <Canvas
        shadows
        frameloop={platformPaused ? 'never' : 'always'}
        camera={{ position: [0, 5, 10], fov: 60 }}
      >
        <EnvironmentLighting />
        <Physics>
          <Downtown />
          <NPCManager />
          <PlayerController />
        </Physics>
      </Canvas>
      
      {/* UI Overlays were moved to the top */}
      
      {/* Crosshair */}
      <div className="absolute top-1/2 left-1/2 w-1 h-1 bg-white rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none mix-blend-difference" />
      
    </div>
  )
}

export default App
