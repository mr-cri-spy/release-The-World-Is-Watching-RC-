import { useGameState } from '../store/useGameState'
import { initialNPCs } from '../data/npcProfiles'
import { NPCRuntimeState, Emotion, Needs } from './types'
import { DecisionEngine } from './DecisionEngine'
import { ObservationSystem } from './ObservationSystem'
import { MemorySystem } from './MemorySystem'
import { RelationshipSystem } from './RelationshipSystem'
import { RumourSystem } from './RumourSystem'
import { SocialPropagation } from './SocialPropagation'
import { EmergentStoryEngine } from './EmergentStoryEngine'

const TICKS_PER_SECOND = 2 // 2Hz simulation
let intervalId: number | null = null
let lastWorldTime = -1

export const SimulationEngine = {
  start: () => {
    if (intervalId !== null) return
    console.log('[Simulation] Starting engine...')
    
    // Initialize NPCs if not present
    const state = useGameState.getState()
    if (Object.keys(state.npcs).length === 0) {
      SimulationEngine.initializeNPCs()
      ObservationSystem.initialize()
      RelationshipSystem.initialize()
    }

    intervalId = window.setInterval(SimulationEngine.tick, 1000 / TICKS_PER_SECOND)
  },

  stop: () => {
    if (intervalId !== null) {
      window.clearInterval(intervalId)
      intervalId = null
    }
  },

  initializeNPCs: () => {
    const initialState: Record<string, NPCRuntimeState> = {}
    
    for (const profile of initialNPCs) {
      initialState[profile.id] = {
        id: profile.id,
        needs: { hunger: 0, energy: 0, social: 0, fun: 0, comfort: 0 },
        mood: 'calm',
        relationships: {},
        memories: [],
        beliefs: {},
        rumours: [],
        playerReputation: { kindness: 0, trustworthiness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, danger: 0, honesty: 0 },
        currentAction: 'Wait',
        destination: profile.homeLocation,
        position: profile.homeLocation
      }
    }
    
    useGameState.setState({ npcs: initialState })
  },

  tick: () => {
    const state = useGameState.getState()
    if (state.isPaused) return

    // Has world minute changed?
    const currentMinute = Math.floor(state.worldTime)
    const minuteChanged = currentMinute !== lastWorldTime
    lastWorldTime = currentMinute
    
    // We update need decay and decisions every few ticks or when time changes
    const npcs = { ...state.npcs }
    let changed = false

    for (const profile of initialNPCs) {
      const npcState = npcs[profile.id]
      if (!npcState) continue

      let nextState = { ...npcState }
      
      // 1. Need Decay (apply roughly every in-game minute)
      if (minuteChanged) {
        SimulationEngine.applyNeedDecay(profile, nextState)
      }

      // 2. Decision Engine (Utility Scorer)
      const decision = DecisionEngine.evaluateUtility(profile, nextState, currentMinute)
      
      if (decision.action !== npcState.currentAction || 
          (decision.destination && npcState.destination && (decision.destination[0] !== npcState.destination[0] || decision.destination[2] !== npcState.destination[2])) ||
          decision.targetId !== npcState.actionTargetId) {
        nextState.currentAction = decision.action
        nextState.destination = decision.destination
        nextState.actionTargetId = decision.targetId
        changed = true
      }

      if (changed || minuteChanged) {
        npcs[profile.id] = nextState
      }
      // Try to create rumours occasionally
      if (currentMinute % 60 === 0) {
        RumourSystem.tryCreateRumours(profile.id)
      }
    }

    if (changed || minuteChanged) {
      useGameState.setState({ npcs })
    }

    // Decay memories at midnight
    if (currentMinute === 0 && lastWorldTime !== 0) {
      MemorySystem.tickDecay()
    }

    // Gossip and propagate info every 15 minutes
    if (currentMinute % 15 === 0 && lastWorldTime !== 0) {
      SocialPropagation.tick()
    }

    // Story Engine tick every hour
    if (currentMinute % 60 === 0 && lastWorldTime !== 0) {
      EmergentStoryEngine.tick()
    }
  },

  applyNeedDecay: (_profile: any, state: NPCRuntimeState) => {
    const { needs, currentAction } = state
    
    // Base decay rates per in-game minute
    const decayRates = {
      hunger: currentAction === 'Eat' ? -0.02 : 0.002, // gets hungry over time, eating recovers
      energy: currentAction === 'Sleep' ? -0.01 : 0.003, // regains energy sleeping, loses it otherwise
      social: currentAction === 'Socialize' ? -0.02 : (currentAction === 'Talk' ? -0.01 : 0.001),
      fun: currentAction === 'Relax' || currentAction === 'Explore' ? -0.015 : 0.001,
      comfort: currentAction === 'Sit' || currentAction === 'Sleep' ? -0.01 : 0.001,
    }

    needs.hunger = Math.max(0, Math.min(1, needs.hunger + decayRates.hunger))
    needs.energy = Math.max(0, Math.min(1, needs.energy + decayRates.energy))
    needs.social = Math.max(0, Math.min(1, needs.social + decayRates.social))
    needs.fun = Math.max(0, Math.min(1, needs.fun + decayRates.fun))
    needs.comfort = Math.max(0, Math.min(1, needs.comfort + decayRates.comfort))

    // Update Mood based on dominant needs
    state.mood = SimulationEngine.evaluateMood(needs)
  },

  evaluateMood: (needs: Needs): Emotion => {
    if (needs.energy > 0.8) return 'stressed'
    if (needs.hunger > 0.8) return 'angry'
    if (needs.social > 0.8) return 'lonely'
    if (needs.fun > 0.8) return 'sad'
    if (needs.hunger < 0.2 && needs.energy < 0.2 && needs.social < 0.2) return 'happy'
    return 'calm'
  }
}
