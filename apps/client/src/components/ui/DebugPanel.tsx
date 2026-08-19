import { useState } from 'react'
import { useGameState } from '../../store/useGameState'

export function DebugPanel() {
  const { worldTime, timeSpeed, setTimeSpeed, isPaused, setPaused, debugMode, npcs } = useGameState()
  const [selectedNpcId, setSelectedNpcId] = useState<string>('')

  // Press ~ to toggle debug
  if (typeof window !== 'undefined' && !(window as any).debugInit) {
    window.addEventListener('keydown', (e) => {
      if (e.key === '`' || e.key === '~') {
        useGameState.getState().setDebugMode(!useGameState.getState().debugMode)
      }
    })
    ;(window as any).debugInit = true
  }

  if (!debugMode) return null

  return (
    <div className="absolute bottom-4 right-4 bg-black/80 backdrop-blur-md border border-white/20 p-4 rounded-xl flex flex-col gap-3 text-xs font-mono text-white shadow-2xl z-50">
        <div className="flex justify-between items-center text-[#4cc9f0] mb-2 font-bold border-b border-[#4cc9f0]/30 pb-1">
          <span>DEBUG</span>
          <span className="text-xs">{worldTime} mins | {Math.round(1000/60)}fps</span>
        </div>
        
        {/* Story Debugger Summary */}
        <div className="text-[10px] mb-2 bg-[#f72585]/10 border border-[#f72585]/30 p-2 rounded">
          <div className="text-[#f72585] font-bold mb-1">STORY ENGINE</div>
          <div>Active Stories: {Object.values(useGameState.getState().stories || {}).filter((s:any) => s.state !== 'RESOLVED' && s.state !== 'ABANDONED').length}</div>
          <div>Active Seeds: {Object.keys(useGameState.getState().storySeeds || {}).length}</div>
          <div>World Truths: {Object.keys(useGameState.getState().worldTruths || {}).length}</div>
          <div>Active Secrets: {Object.keys(useGameState.getState().secrets || {}).length}</div>
        </div>

      <div className="flex gap-2 items-center">
        <span>Time:</span>
        <button 
          onClick={() => setPaused(!isPaused)} 
          className={`px-2 py-1 rounded ${isPaused ? 'bg-red-500' : 'bg-gray-700'}`}
        >
          {isPaused ? 'PAUSED' : 'RUNNING'}
        </button>
      </div>
      <div className="flex gap-2 items-center">
        <span>Speed:</span>
        {[1, 5, 20].map(speed => (
          <button
            key={speed}
            onClick={() => setTimeSpeed(speed)}
            className={`px-2 py-1 rounded ${timeSpeed === speed ? 'bg-blue-600' : 'bg-gray-700'}`}
          >
            x{speed}
          </button>
        ))}
      </div>
      
      <div className="mt-2 border-t border-white/10 pt-2">
        <select 
          className="bg-gray-800 border border-white/20 p-1 rounded w-full mb-2"
          value={selectedNpcId}
          onChange={(e) => {
            setSelectedNpcId(e.target.value)
            if (typeof window !== 'undefined') {
              (window as any).DEBUG_NPC = e.target.value
            }
          }}
        >
          <option value="">-- Inspect NPC --</option>
          {Object.values(npcs).map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
        </select>
        
        {selectedNpcId && npcs[selectedNpcId] && (() => {
          const selectedNPCState = npcs[selectedNpcId]
          return (
          <div className="flex flex-col gap-1 bg-black/40 p-2 rounded">
            <div className="mt-2 text-[#4cc9f0]">
              <strong>State:</strong>
              <div className="pl-2">Action: {selectedNPCState.currentAction}</div>
              <div className="pl-2">Mood: {selectedNPCState.mood}</div>
            </div>
            <div className="mt-2 text-[#4cc9f0]">
              <strong>Social:</strong>
              <div className="pl-2">Memories: {selectedNPCState.memories?.length || 0}</div>
              <div className="pl-2">Rumours: {selectedNPCState.rumours?.length || 0}</div>
              <div className="pl-2">Beliefs: {Object.keys(selectedNPCState.beliefs || {}).length}</div>
            </div>
            <div className="mt-2 text-[#f72585]">
              <strong>Player Reputation:</strong>
              <div className="pl-2">Trust: {selectedNPCState.playerReputation?.trustworthiness?.toFixed(2) || '0.00'}</div>
              <div className="pl-2">Danger: {selectedNPCState.playerReputation?.danger?.toFixed(2) || '0.00'}</div>
              <div className="pl-2">Kindness: {selectedNPCState.playerReputation?.kindness?.toFixed(2) || '0.00'}</div>
            </div>
          </div>
          )
        })()}
      </div>

      <div className="mt-2 text-gray-400">Press ESC to unlock mouse</div>
    </div>
  )
}
