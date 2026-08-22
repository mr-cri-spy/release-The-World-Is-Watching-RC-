import { useProgress } from '@react-three/drei'
import { useEffect, useState } from 'react'
import { YouTubePlayables } from '../../platform/youtube/youtubePlayable'

export function LoadingScreen() {
  const { active, progress } = useProgress()
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    // The scene is entirely procedural — nothing goes through the loading
    // manager — so `progress` never leaves 0 and never reaches 100. Gate on
    // "nothing is loading" instead, one frame later so the first render has
    // painted. Requiring progress === 100 here left this overlay mounted
    // forever, swallowing every pointer event, and gameReady() was never sent.
    if (active) return

    const raf = requestAnimationFrame(() => {
      // Signal to Playables that the game is now interactive
      YouTubePlayables.gameReady()

      // Fade out loading screen smoothly
      setTimeout(() => setIsVisible(false), 500)
    })
    return () => cancelAnimationFrame(raf)
  }, [active])

  if (!isVisible) return null

  return (
    <div 
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0B0B1A] text-white transition-opacity duration-500 ${
        active ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="flex flex-col items-center gap-6">
        <h1 className="text-3xl font-bold tracking-[0.3em] text-blue-400">THE WORLD IS WATCHING</h1>
        <p className="text-sm tracking-widest text-white/60">Downtown is waking up...</p>
        
        {/* Loading Bar */}
        <div className="w-64 h-1 mt-8 bg-white/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-500 transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  )
}
