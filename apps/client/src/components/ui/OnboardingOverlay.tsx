import { useState, useEffect } from 'react'

export function OnboardingOverlay() {
  const [stage, setStage] = useState(0) // 0: hidden, 1: showing title, 2: fading out

  useEffect(() => {
    const hasSeen = localStorage.getItem('hasSeenOnboarding')
    if (!hasSeen) {
      setStage(1)
      localStorage.setItem('hasSeenOnboarding', 'true')
      
      const t1 = setTimeout(() => {
        setStage(2)
      }, 4000)

      const t2 = setTimeout(() => {
        setStage(0)
      }, 6000)

      return () => {
        clearTimeout(t1)
        clearTimeout(t2)
      }
    }
  }, [])

  if (stage === 0) return null

  return (
    <div 
      className={`absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black transition-opacity duration-[2000ms] pointer-events-none ${
        stage === 1 ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <h1 className="text-white text-3xl sm:text-5xl font-mono tracking-[0.5em] font-bold text-center mb-6 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
        THE WORLD IS WATCHING
      </h1>
      <p className="text-gray-400 text-sm sm:text-base tracking-[0.2em] font-mono animate-pulse">
        Everyone remembers something.
      </p>
    </div>
  )
}
