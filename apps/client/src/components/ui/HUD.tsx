import { useGameState } from '../../store/useGameState'
import { useEffect, useState } from 'react'

export function HUD() {
  const worldTime = useGameState((state: any) => state.worldTime)
  const [showTutorial, setShowTutorial] = useState(true)
  const interactionPrompt = useGameState((state: any) => state.interactionPrompt)
  const activeIdentityCard = useGameState((state: any) => state.activeIdentityCard)
  
  const hours = Math.floor(worldTime / 60).toString().padStart(2, '0')
  const minutes = Math.floor(worldTime % 60).toString().padStart(2, '0')

  // Simple clock tick if not handled elsewhere
  const advanceTime = useGameState((state: any) => state.advanceTime)
  const isPaused = useGameState((state: any) => state.isPaused)
  
  useEffect(() => {
    if (isPaused) return
    const timer = setInterval(() => {
      advanceTime(1) // Advance 1 in-game minute every real second
    }, 1000)

    const t = setTimeout(() => setShowTutorial(false), 8000)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['w','a','s','d','W','A','S','D'].includes(e.key)) setShowTutorial(false)
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      clearInterval(timer)
      clearTimeout(t)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isPaused, advanceTime])

  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none p-6 flex flex-col justify-between font-sans">
      <div className="flex justify-between items-start">
        <div className="text-white drop-shadow-lg">
          <h1 className="text-2xl font-bold tracking-[0.2em] text-white/90">THE WORLD IS WATCHING</h1>
          <p className="text-sm tracking-widest uppercase text-white/60 mt-1">Downtown</p>
        </div>
        <div className="bg-black/30 backdrop-blur-md border border-white/10 px-6 py-3 rounded-2xl shadow-xl">
          <p className="text-3xl font-light tracking-widest text-white/90">{hours}:{minutes}</p>
        </div>
      </div>
      
      {/* Interaction Prompt Area */}
      <div className="w-full flex flex-col items-center justify-end mb-16 gap-4">
        {activeIdentityCard && (
          <div className="bg-black/90 backdrop-blur-md border border-[#4cc9f0]/30 px-6 py-3 rounded-lg shadow-[0_0_20px_rgba(76,201,240,0.2)] text-center animate-fade-in">
            <div className="text-[#4cc9f0] font-mono tracking-widest text-sm font-bold uppercase">{activeIdentityCard.name}</div>
            <div className="text-gray-400 font-mono tracking-widest text-[10px] uppercase mt-1">{activeIdentityCard.occupation}</div>
          </div>
        )}
        {interactionPrompt && (
          <div className="bg-white/90 backdrop-blur-sm text-black px-8 py-4 rounded-full font-bold shadow-2xl tracking-wide uppercase text-sm animate-pulse">
            {interactionPrompt}
          </div>
        )}
        
        {/* Subtle Onboarding Hint */}
        <div 
          className={`pointer-events-none transition-opacity duration-1000 ${
            showTutorial ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="bg-black/60 backdrop-blur text-white/90 text-sm md:text-base px-6 py-3 rounded-full border border-white/10 font-mono tracking-widest text-center">
            USE [WASD] OR [JOYSTICK] TO MOVE<br/>
            <span className="text-xs text-gray-400 mt-1 block">APPROACH PEOPLE TO INTERACT</span>
          </div>
        </div>
      </div>
    </div>
  )
}
