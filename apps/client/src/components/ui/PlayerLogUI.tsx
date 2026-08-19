import { useState, useEffect } from 'react'
import { useGameState } from '../../store/useGameState'
import { Clue } from '../../simulation/types'

export function PlayerLogUI() {
  const [isOpen, setIsOpen] = useState(false)
  const { playerKnowledge, worldTime } = useGameState()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'j') {
        setIsOpen(prev => {
          if (!prev) import('../../platform/AudioSystem').then(a => a.AudioSystem.playUIClick())
          return !prev
        })
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (!isOpen) {
    return (
      <div className="absolute top-4 right-32 z-40">
        <button 
          onClick={() => {
            setIsOpen(true)
            import('../../platform/AudioSystem').then(a => a.AudioSystem.playUIClick())
          }}
          className="bg-black/80 text-[#f72585] border border-[#f72585]/30 px-4 py-2 rounded-full font-mono text-xs tracking-widest backdrop-blur-md shadow-[0_0_15px_rgba(247,37,133,0.2)] hover:bg-[#f72585]/10 transition-colors"
        >
          JOURNAL [J]
        </button>
      </div>
    )
  }

  const clues = playerKnowledge?.clues || []

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-8 pointer-events-none">
      <div className="bg-black/90 backdrop-blur-xl border border-[#f72585]/20 w-full max-w-md h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-white/10 bg-gradient-to-r from-black to-[#f72585]/10">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#f72585] animate-pulse"></div>
            <h1 className="text-white font-mono tracking-[0.3em] text-lg font-bold">PLAYER JOURNAL</h1>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">✕</button>
        </div>

        {/* Categories */}
        <div className="flex gap-4 p-4 border-b border-white/5 text-xs font-mono overflow-x-auto hide-scrollbar">
          <button className="text-[#f72585] border-b border-[#f72585] pb-1 whitespace-nowrap">CLUES</button>
          <button className="text-gray-500 hover:text-gray-300 pb-1 whitespace-nowrap">SECRETS DISCOVERED</button>
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {clues.length === 0 ? (
            <div className="text-center text-gray-500 font-mono text-sm mt-10">
              Your journal is empty. Start exploring.
            </div>
          ) : (
            clues.slice().reverse().map((clue: Clue) => (
              <div key={clue.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <h2 className="text-white text-sm font-semibold leading-tight">{clue.summary}</h2>
                  <span className="text-[10px] text-gray-500 whitespace-nowrap ml-2 font-mono">
                    {Math.max(0, Math.floor((worldTime - clue.timestamp) / 60))}h ago
                  </span>
                </div>
                
                <p className="text-gray-400 text-xs">Source: {clue.source}</p>
                
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-500 font-mono tracking-wider">RELIABILITY:</span>
                    <span className={`text-[10px] font-mono font-bold ${
                      clue.reliability === 'High' ? 'text-green-400' :
                      clue.reliability === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                    }`}>{clue.reliability}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
