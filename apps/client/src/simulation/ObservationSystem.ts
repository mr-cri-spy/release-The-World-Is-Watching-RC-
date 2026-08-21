import { useGameState } from '../store/useGameState'
import { EventBus, GameEvent } from './EventBus'
import { initialNPCs } from '../data/npcProfiles'
import { Observation } from './types'

// EventBus has no unsubscribe, so subscribing twice would process every event
// twice. Guard so initialize() is safe to call on every engine start.
let subscribed = false

export const ObservationSystem = {
  initialize: () => {
    if (subscribed) return
    subscribed = true

    EventBus.subscribe((event: GameEvent, timestamp: number) => {
      const state = useGameState.getState()
      const npcs = { ...state.npcs }
      let changed = false

      for (const profile of initialNPCs) {
        const npcState = npcs[profile.id]
        if (!npcState) continue

        const isParticipant = event.sourceActor === profile.id || event.targetActors.includes(profile.id)
        
        let canObserve = isParticipant
        let distance = 0
        let confidence = isParticipant ? 1.0 : 0.0

        if (!canObserve && event.visibility !== 'Private') {
          // Check distance
          const dx = npcState.position[0] - event.location[0]
          const dz = npcState.position[2] - event.location[2]
          distance = Math.sqrt(dx * dx + dz * dz)
          
          const maxRadius = event.visibilityRadius || (event.visibility === 'Global' ? Infinity : event.visibility === 'Public' ? 50 : 20)

          if (distance < maxRadius) {
            canObserve = true
            // Confidence drops with distance
            confidence = Math.max(0.1, 1.0 - (distance / maxRadius))
          }
        }

        if (canObserve) {
          // Emotional interpretation based on NPC's relationship with sourceActor
          let interpretation: 'positive' | 'negative' | 'neutral' | 'uncertain' = 'neutral'
          
          if (!isParticipant && confidence < 0.4) {
            interpretation = 'uncertain'
          } else if (event.emotionalWeight > 0.4) {
            // Very rough deterministic interpretation
            const rel = npcState.relationships[event.sourceActor]
            if (rel && rel.trust < 0.4) {
              interpretation = 'negative'
            } else if (rel && rel.trust > 0.7) {
              interpretation = 'positive'
            }
          }

          const observation: Observation = {
            id: `obs_${timestamp}_${Math.random()}`,
            observerId: profile.id,
            eventId: event.id,
            sourceActor: event.sourceActor,
            targetActors: event.targetActors,
            location: event.location,
            timestamp,
            visibility: event.visibility,
            confidence,
            emotionalInterpretation: interpretation,
            eventType: event.type,
            summary: event.summary,
            importance: event.importance
          }

          // In our architecture, the MemorySystem will listen to Observations
          import('./MemorySystem').then(({ MemorySystem }) => {
            MemorySystem.processObservation(observation, npcState, profile)
          })
        }
      }

      if (changed) {
        // useGameState.setState({ npcs }) // MemorySystem will handle the setState
      }
    })
  }
}
