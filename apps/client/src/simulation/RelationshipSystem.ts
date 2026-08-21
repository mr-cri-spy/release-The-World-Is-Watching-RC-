import { EventBus } from './EventBus'
import { useGameState } from '../store/useGameState'

// EventBus has no unsubscribe; see ObservationSystem for the same guard.
let subscribed = false

export const RelationshipSystem = {
  initialize: () => {
    if (subscribed) return
    subscribed = true

    EventBus.subscribe((event, _timestamp) => {
      // Only care about interactions between two people for now
      if (!event.sourceActor || event.targetActors.length === 0) return

      const state = useGameState.getState()
      const npcs = { ...state.npcs }
      let changed = false

      // E.g., if p1 and p2 talk, increase their friendship
      if (event.type === 'NPC_TALKED' || event.type === 'PLAYER_INTERACTED' || event.type === 'NPC_SOCIALIZED') {
        const p1 = event.sourceActor
        const p2 = event.targetActors[0]
        
        // Mutate p1's relationship to p2
        if (npcs[p1]) {
          const rels = { ...npcs[p1].relationships }
          const existing = rels[p2] || { targetId: p2, friendship: 0, trust: 0, respect: 0, familiarity: 0 }
          
          rels[p2] = {
            ...existing,
            friendship: Math.min(1.0, existing.friendship + 0.05),
            familiarity: Math.min(1.0, existing.familiarity + 0.1)
          }
          
          npcs[p1] = { ...npcs[p1], relationships: rels }
          changed = true
        }

        // Mutate p2's relationship to p1
        if (npcs[p2]) {
          const rels = { ...npcs[p2].relationships }
          const existing = rels[p1] || { targetId: p1, friendship: 0, trust: 0, respect: 0, familiarity: 0 }
          
          rels[p1] = {
            ...existing,
            friendship: Math.min(1.0, existing.friendship + 0.05),
            familiarity: Math.min(1.0, existing.familiarity + 0.1)
          }
          
          npcs[p2] = { ...npcs[p2], relationships: rels }
          changed = true
        }
      }

      if (changed) {
        useGameState.setState({ npcs })
      }
    })
  }
}
