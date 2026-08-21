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
import { getLiveNpcPosition, isInsideWorld } from './spatial'

const TICKS_PER_SECOND = 2 // 2Hz simulation
let intervalId: number | null = null
let lastWorldTime = -1

export const SimulationEngine = {
  start: () => {
    if (intervalId !== null) return
    console.log('[Simulation] Starting engine...')
    
    // Seed a fresh world only when nothing was restored from a save.
    const state = useGameState.getState()
    if (Object.keys(state.npcs).length === 0) {
      SimulationEngine.initializeNPCs()
    }

    // Event subscriptions must happen either way. These used to live inside the
    // branch above, so a world restored from a save got no listeners at all:
    // NPCs would never observe events, form memories, or update relationships.
    // Both calls are idempotent.
    ObservationSystem.initialize()
    RelationshipSystem.initialize()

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

    // --- PHASE 7: FIRST DISCOVERY SEED ---
    // Inject one deterministic "early event" to ensure the world is immediately active
    // rather than waiting hours for the simulation to naturally bubble up a conflict.
    const seeds = ['conflict', 'secret', 'rumour']
    // Pick based on a naive hash of the current minute to keep it deterministic but varied per run
    const seed = seeds[new Date().getMinutes() % 3]

    if (seed === 'conflict') {
      // Force extreme distrust between Maya and Ravi so they immediately start arguing/avoiding
      if (initialState['maya_lin'] && initialState['ravi_sharma']) {
        initialState['maya_lin'].relationships['ravi_sharma'] = { targetId: 'ravi_sharma', trust: -0.8, friendship: -0.9, respect: -0.5, familiarity: 1.0, informationTrust: -0.5 }
        initialState['ravi_sharma'].relationships['maya_lin'] = { targetId: 'maya_lin', trust: -0.8, friendship: -0.9, respect: -0.5, familiarity: 1.0, informationTrust: -0.5 }
        initialState['maya_lin'].mood = 'angry'
      }
    } else if (seed === 'secret') {
      // Spawn an immediate physical clue in a central location (the park)
      setTimeout(() => {
        useGameState.getState().spawnClue({
          id: `clue_seed`,
          position: [12, 0.5, 12],
          secretId: 'mayor_corruption',
          description: "A discarded ledger detailing unusual municipal expenses."
        })
      }, 1000)
    } else if (seed === 'rumour') {
      // Force a rumour into someone's head so WATCHR instantly picks it up
      if (initialState['sam_smith']) {
        initialState['sam_smith'].rumours.push({
          id: 'rumour_seed',
          subject: 'maya_lin',
          claims: 'was seen acting extremely suspiciously at the Cafe last night',
          confidence: 0.9,
          originEventId: 'ev_seed_1',
          age: 0,
          spreadCount: 1,
          emotionalIntensity: 0.8,
          originatorId: 'sam_smith',
          currentHolderId: 'sam_smith',
          truthProbability: 0.5,
          importance: 0.9,
          sourceChain: ['sam_smith']
        })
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

      // 0. Adopt the live physics position. Proximity checks downstream
      //    (ObservationSystem, SocialPropagation, DecisionEngine) read
      //    npcState.position, which was previously frozen at the seeded home
      //    location. When physics is not running the map is empty and the
      //    stored value is left alone, so headless seeded runs stay reproducible.
      const livePos = getLiveNpcPosition(profile.id)
      // Ignore a body that has fallen out of the world: adopting it would put
      // the NPC kilometres from every proximity check and persist that into
      // the save. Keep the last good position instead.
      if (livePos && isInsideWorld(livePos)) {
        const moved =
          nextState.position[0] !== livePos[0] ||
          nextState.position[1] !== livePos[1] ||
          nextState.position[2] !== livePos[2]
        if (moved) {
          nextState.position = livePos
          changed = true
        }
      }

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
