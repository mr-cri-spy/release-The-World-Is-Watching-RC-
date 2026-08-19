import { useGameState } from '../../store/useGameState'

export function DialogueUI() {
  const activeDialogue = useGameState(state => state.activeDialogue)

  if (!activeDialogue) return null

  return (
    <div className="absolute inset-0 z-[60] flex items-end justify-center pb-8 sm:pb-16 pointer-events-none px-4">
      <div className="w-full max-w-2xl bg-black/80 backdrop-blur-xl border-t border-[#f72585]/30 p-6 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.8)] pointer-events-auto flex flex-col gap-4 animate-fade-in-up">
        {/* Name Plate */}
        <div className="text-[#f72585] font-mono tracking-widest text-sm font-bold uppercase mb-2">
          {activeDialogue.npcName}
        </div>
        
        {/* Dialogue Text */}
        <div className="text-white text-lg sm:text-xl font-sans leading-relaxed min-h-[60px]">
          "{activeDialogue.text}"
        </div>
        
        {/* Options */}
        <div className="flex flex-col gap-2 mt-4">
          {activeDialogue.options.map((opt, idx) => (
            <button 
              key={idx}
              onClick={opt.action}
              className="text-left bg-white/5 hover:bg-[#f72585]/20 border border-white/10 hover:border-[#f72585]/50 px-4 py-3 rounded-lg text-sm text-gray-300 hover:text-white transition-all font-mono tracking-wide"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
