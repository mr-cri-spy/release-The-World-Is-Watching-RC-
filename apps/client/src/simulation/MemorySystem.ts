import { useGameState } from '../store/useGameState'
import { Observation, Memory, NPCProfile } from './types'

export const MemorySystem = {
  processObservation: (obs: Observation, _npcState: any, profile: NPCProfile) => {
    const finalImportance = obs.confidence > 0.8 ? obs.importance : obs.importance * 0.5
    
    // Only store important memories (ignore trivial noise to save memory)
    if (finalImportance > 0.3) {
      const memory: Memory = {
        id: `mem_${obs.timestamp}_${Math.random()}`,
        timestamp: obs.timestamp,
        eventType: obs.eventType,
        participants: [obs.sourceActor, ...obs.targetActors],
        location: obs.location,
        importance: finalImportance,
        emotionalWeight: obs.importance, // simplifying
        summary: obs.summary,
        observationConfidence: obs.confidence
      }

      // Push to memory
      const state = useGameState.getState()
      useGameState.setState({
        npcs: {
          ...state.npcs,
          [profile.id]: {
            ...state.npcs[profile.id],
            memories: [...state.npcs[profile.id].memories, memory]
          }
        }
      })
    }
  },

  // Called on simulation tick to decay memory
  tickDecay: () => {
    // We decay importance very slowly.
    // Emotional/highly important memories decay much slower.
    const state = useGameState.getState()
    const npcs = { ...state.npcs }
    let changed = false

    for (const id in npcs) {
      const npcState = npcs[id]
      const newMemories = []
      let npcChanged = false

      for (const mem of npcState.memories) {
        // Example: Base decay 0.01 per day. High emotional weight reduces decay.
        const decayRate = 0.005 * (1.0 - mem.emotionalWeight)
        const newImportance = mem.importance - decayRate
        
        const ageInMinutes = state.worldTime - mem.timestamp
        const ageInDays = ageInMinutes / (24 * 60)
        
        // Prune if importance is too low AND it is older than 7 days
        // Or prune if it has completely decayed regardless of age
        if (newImportance > 0.1 && !(newImportance < 0.2 && ageInDays > 7)) {
          newMemories.push({ ...mem, importance: newImportance })
          if (newImportance !== mem.importance) npcChanged = true
        } else {
          // Memory forgotten (Garbage Collected)
          npcChanged = true
        }
      }

      // Age and prune rumours
      const newRumours = []
      for (const rum of npcState.rumours) {
        const agedRumour = { ...rum, age: rum.age + 1 }
        // Rumours age out after 3 days (3 ticks of midnight)
        if (agedRumour.age < 3) {
          newRumours.push(agedRumour)
          npcChanged = true
        } else {
          npcChanged = true
        }
      }

      if (npcChanged) {
        npcs[id] = { ...npcState, memories: newMemories, rumours: newRumours }
        changed = true
      }
    }

    if (changed) {
      useGameState.setState({ npcs })
    }
  }
}
