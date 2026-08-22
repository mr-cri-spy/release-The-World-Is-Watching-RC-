import { create } from 'zustand'
import { NPCRuntimeState, PlayerKnowledge } from '../simulation/types'

export interface DialogueOption {
  label: string
  action: () => void
}

export interface ActiveDialogue {
  npcId: string
  npcName: string
  text: string
  options: DialogueOption[]
}

export interface WorldClue {
  id: string
  position: [number, number, number]
  secretId: string
  description: string
}

interface GameState {
  worldTime: number // Minutes since start of the day (0 - 1439)
  timeSpeed: number // Multiplier (1, 5, 20)
  isPaused: boolean
  /**
   * Pause driven exclusively by the Playables SDK onPause/onResume callbacks.
   * Kept separate from `isPaused` (which the debug panel also toggles) because
   * this one halts the render loop, and that must answer only to the platform.
   */
  platformPaused: boolean
  debugMode: boolean
  interactionPrompt: string | null
  activeIdentityCard: { name: string, occupation: string } | null
  activeDialogue: ActiveDialogue | null
  npcs: Record<string, NPCRuntimeState>
  worldTruths: Record<string, any>
  // Typed rather than `any`: the Journal reads playerKnowledge.clues while clue
  // discovery used to write only discoveredSecrets, and `any` hid the mismatch.
  playerKnowledge: PlayerKnowledge
  secrets: Record<string, any>
  stories: Record<string, any>
  storySeeds: Record<string, any>
  worldClues: WorldClue[]
  
  // Actions
  advanceTime: (deltaMinutes: number) => void
  setTimeSpeed: (speed: number) => void
  setPaused: (paused: boolean) => void
  setPlatformPaused: (paused: boolean) => void
  setDebugMode: (debug: boolean) => void
  setInteractionPrompt: (prompt: string | null) => void
  setActiveDialogue: (dialogue: ActiveDialogue | null) => void
  showIdentityCard: (name: string, occupation: string) => void
  setWorldTime: (time: number) => void
  updateNPC: (id: string, state: Partial<NPCRuntimeState>) => void
  spawnClue: (clue: WorldClue) => void
  removeClue: (id: string) => void
  discoverSecret: (id: string) => void
}

export const useGameState = create<GameState>((set) => ({
  worldTime: 8 * 60, // Start at 08:00 AM
  timeSpeed: 1,
  isPaused: false,
  platformPaused: false,
  debugMode: false,
  interactionPrompt: null,
  activeIdentityCard: null,
  activeDialogue: null,
  npcs: {},
  worldTruths: {},
  playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] },
  secrets: {},
  stories: {},
  storySeeds: {},
  worldClues: [],

  advanceTime: (deltaMinutes) => set((state) => {
    if (state.isPaused) return state
    const newTime = (state.worldTime + deltaMinutes * state.timeSpeed) % 1440
    return { worldTime: newTime }
  }),
  
  setTimeSpeed: (speed) => set({ timeSpeed: speed }),
  setPaused: (paused) => set({ isPaused: paused }),
  setPlatformPaused: (paused) => set({ platformPaused: paused }),
  setDebugMode: (debug) => set({ debugMode: debug }),
  setInteractionPrompt: (prompt) => set({ interactionPrompt: prompt }),
  setActiveDialogue: (dialogue) => set({ activeDialogue: dialogue }),
  showIdentityCard: (name, occupation) => {
    set({ activeIdentityCard: { name, occupation } })
    setTimeout(() => set({ activeIdentityCard: null }), 5000)
  },
  setWorldTime: (time) => set({ worldTime: time }),
  updateNPC: (id, stateUpdate) => set((state) => ({
    npcs: {
      ...state.npcs,
      [id]: { ...state.npcs[id], ...stateUpdate }
    }
  })),
  spawnClue: (clue) => set((state) => ({ worldClues: [...state.worldClues, clue] })),
  removeClue: (id) => set((state) => ({ worldClues: state.worldClues.filter(c => c.id !== id) })),
  discoverSecret: (id) => set((state) => {
    // Basic implementation since we just have playerKnowledge as 'any'
    const current = state.playerKnowledge.discoveredSecrets || []
    if (!current.includes(id)) {
      return { playerKnowledge: { ...state.playerKnowledge, discoveredSecrets: [...current, id] } }
    }
    return state
  })
}))
