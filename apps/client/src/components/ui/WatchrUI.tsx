import { useState, useEffect } from 'react'
import { WatchrEngine, WatchrStory } from '../../watchr/WatchrEngine'
import { useGameState } from '../../store/useGameState'

export function WatchrUI() {
  const [isOpen, setIsOpen] = useState(false)
  const [feed, setFeed] = useState<WatchrStory[]>([])
  const { worldTime, npcs, stories } = useGameState()

  useEffect(() => {
    if (isOpen) {
      setFeed(WatchrEngine.generateFeed())
    }
  }, [isOpen, worldTime, npcs])

  // Press 'T' or a button to toggle WATCHR
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r') {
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
      <div className="absolute top-4 left-4 z-40">
        <button 
          onClick={() => {
            setIsOpen(true)
            import('../../platform/AudioSystem').then(a => a.AudioSystem.playUIClick())
          }}
          className="bg-black/80 text-[#4cc9f0] border border-[#4cc9f0]/30 px-4 py-2 rounded-full font-mono text-xs tracking-widest backdrop-blur-md shadow-[0_0_15px_rgba(76,201,240,0.2)] hover:bg-[#4cc9f0]/10 transition-colors"
        >
          WATCHR [R]
        </button>
      </div>
    )
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-8 pointer-events-none">
      <div className="bg-black/90 backdrop-blur-xl border border-white/10 w-full max-w-md h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-white/10 bg-gradient-to-r from-black to-[#4cc9f0]/10">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#4cc9f0] animate-pulse"></div>
            <h1 className="text-white font-mono tracking-[0.3em] text-lg font-bold">WATCHR</h1>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white">✕</button>
        </div>

        {/* Categories */}
        <div className="flex gap-4 p-4 border-b border-white/5 text-xs font-mono overflow-x-auto hide-scrollbar">
          <button className="text-[#4cc9f0] border-b border-[#4cc9f0] pb-1 whitespace-nowrap">LOCAL RUMOURS</button>
          <button className="text-gray-500 hover:text-gray-300 pb-1 whitespace-nowrap">PEOPLE</button>
          <button className="text-gray-500 hover:text-gray-300 pb-1 whitespace-nowrap">TRENDING</button>
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Active Stories */}
          {Object.values(stories || {})
            .filter((s: any) => s.state !== 'RESOLVED' && s.state !== 'ABANDONED')
            .map((story: any) => (
              <div key={story.id} className="bg-[#4cc9f0]/10 border border-[#4cc9f0]/30 rounded-xl p-4 flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <h2 className="text-[#4cc9f0] text-sm font-semibold leading-tight tracking-widest">BREAKING: {story.type.toUpperCase().replace('_', ' ')}</h2>
                  <span className="text-[10px] bg-[#4cc9f0]/20 text-[#4cc9f0] px-2 py-0.5 rounded uppercase tracking-wider">
                    {story.state}
                  </span>
                </div>
                <p className="text-gray-300 text-xs mt-1">Involving {story.participants.join(' & ')}</p>
                <div className="w-full bg-black/50 rounded-full h-1 mt-2">
                  <div className="bg-[#4cc9f0] h-1 rounded-full" style={{ width: `${Math.min(100, story.pressure * 100)}%` }}></div>
                </div>
              </div>
            ))}

          {feed.length === 0 ? (
            <div className="text-center text-gray-500 font-mono text-sm mt-10">
              No signal. The city is quiet.
            </div>
          ) : (
            feed.map(story => (
              <div key={story.id} className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <h2 className="text-white text-sm font-semibold leading-tight">{story.headline}</h2>
                  <span className="text-[10px] text-gray-500 whitespace-nowrap ml-2 font-mono">{story.timeAgo}</span>
                </div>
                
                <p className="text-gray-400 text-xs">{story.details}</p>
                
                <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-500 font-mono tracking-wider">CONFIDENCE:</span>
                    <span className={`text-[10px] font-mono font-bold ${
                      story.confidence === 'High' ? 'text-green-400' :
                      story.confidence === 'Medium' ? 'text-yellow-400' : 'text-red-400'
                    }`}>{story.confidence}</span>
                  </div>
                  {story.isRumour && (
                    <span className="text-[10px] bg-red-500/20 text-red-300 px-2 py-0.5 rounded uppercase tracking-wider border border-red-500/30">
                      Unverified
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
