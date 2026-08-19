import { useGameState } from '../store/useGameState'
import { Rumour } from './types'

export const RumourSystem = {
  // Try to convert new memories into rumours based on personality
  tryCreateRumours: (npcId: string) => {
    const state = useGameState.getState()
    const npc = state.npcs[npcId]
    if (!npc) return

    const newRumours: Rumour[] = []
    let changed = false

    // We scan memories. If they are important enough and haven't been turned into a rumour by this NPC yet.
    // To simplify, we'll just evaluate the last 5 memories
    const recentMemories = npc.memories.slice(-5)

    for (const mem of recentMemories) {
      // Check if we already have a rumour for this originEventId
      if (npc.rumours.some(r => r.originEventId === mem.id)) continue

      // Determine if they want to gossip about it
      // High sociality, high emotional weight, high importance increase chance
      // Let's just use a fixed threshold based on importance
      if (mem.importance > 0.5 && mem.emotionalWeight > 0.3) {
        
        // Subject is the first participant (sourceActor)
        const subject = mem.participants[0]
        
        const rumour: Rumour = {
          id: `rum_${Date.now()}_${Math.random()}`,
          originEventId: mem.id,
          originatorId: npcId,
          currentHolderId: npcId,
          subject,
          claims: mem.summary,
          truthProbability: mem.observationConfidence,
          confidence: mem.observationConfidence,
          emotionalIntensity: mem.emotionalWeight,
          importance: mem.importance,
          age: 0,
          spreadCount: 0,
          sourceChain: [npcId]
        }

        newRumours.push(rumour)
        changed = true
      }
    }

    if (changed) {
      useGameState.setState({
        npcs: {
          ...state.npcs,
          [npcId]: {
            ...npc,
            rumours: [...npc.rumours, ...newRumours]
          }
        }
      })
    }
  }
}
