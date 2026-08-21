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
import { SimulationEngine } from './simulation/SimulationEngine'
import { WatchrUI } from './components/ui/WatchrUI'
import { PlayerLogUI } from './components/ui/PlayerLogUI'
import { OnboardingOverlay } from './components/ui/OnboardingOverlay'
import { DialogueUI } from './components/ui/DialogueUI'
import { InteractionController } from './components/interaction/InteractionController'
import './simulation/HeadlessTest'
import { useEffect, useState } from 'react'

function PerformanceMonitor() {
  const [fps, setFps] = useState(0)
  const [memory, setMemory] = useState(0)

  useEffect(() => {
    let frameCount = 0
    let lastTime = performance.now()
    
    const loop = () => {
      frameCount++
      const now = performance.now()
      if (now - lastTime >= 1000) {
        setFps(frameCount)
        frameCount = 0
        lastTime = now
        
        // Only works in Chrome/Edge, which the subagent uses
        if ((performance as any).memory) {
          setMemory(Math.round((performance as any).memory.usedJSHeapSize / 1024 / 1024))
        }
      }
      requestAnimationFrame(loop)
    }
    const r = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(r)
  }, [])

  return (
    <div className="absolute bottom-4 right-4 bg-black/80 text-green-400 font-mono text-xs p-2 rounded z-[100] border border-green-400/30">
      <div>FPS: <span id="perf-fps">{fps}</span></div>
      <div>HEAP: <span id="perf-heap">{memory}</span> MB</div>
    </div>
  )
}

export function App() {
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
    })

    return () => {
      cancelled = true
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

      <Canvas shadows camera={{ position: [0, 5, 10], fov: 60 }}>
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
      
      <PerformanceMonitor />
    </div>
  )
}

export default App
