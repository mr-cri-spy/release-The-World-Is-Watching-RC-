import { useGameState } from '../store/useGameState'
import { Story } from './types'
import { EventBus } from './EventBus'

export const ConsequenceSystem = {
  resolveStory: (story: Story) => {
    const state = useGameState.getState()
    
    // Default outcome for prototype
    if (story.type === 'relationship_conflict') {
      const p1 = story.participants[0]
      const p2 = story.participants[1]

      const p1State = state.npcs[p1]

      // Emit public argument event
      EventBus.emit({
        id: `ev_resolve_${Date.now()}_${Math.random()}`,
        type: 'NPC_ARGUMENT',
        sourceActor: p1,
        targetActors: [p2],
        location: p1State ? p1State.position : [0,0,0],
        importance: 0.9,
        emotionalWeight: 0.8,
        summary: `${p1} and ${p2} had a massive public fallout.`,
        visibility: 'Public',
        visibilityRadius: 40
      })

      // Mutate relationships further down
      useGameState.setState(prev => ({
        npcs: {
          ...prev.npcs,
          [p1]: {
            ...prev.npcs[p1],
            relationships: {
              ...prev.npcs[p1].relationships,
              [p2]: {
                ...prev.npcs[p1].relationships[p2],
                trust: Math.max(0, (prev.npcs[p1].relationships[p2]?.trust || 0.5) - 0.3),
                friendship: Math.max(-1.0, (prev.npcs[p1].relationships[p2]?.friendship || 0) - 0.4)
              }
            }
          },
          [p2]: {
            ...prev.npcs[p2],
            relationships: {
              ...prev.npcs[p2].relationships,
              [p1]: {
                ...prev.npcs[p2].relationships[p1],
                trust: Math.max(0, (prev.npcs[p2].relationships[p1]?.trust || 0.5) - 0.3),
                friendship: Math.max(-1.0, (prev.npcs[p2].relationships[p1]?.friendship || 0) - 0.4)
              }
            }
          }
        },
        stories: {
          ...prev.stories,
          [story.id]: {
            ...story,
            state: 'RESOLVED'
          }
        }
      }))
    } else {
      // Generic resolve
      useGameState.setState(prev => ({
        stories: {
          ...prev.stories,
          [story.id]: {
            ...story,
            state: 'RESOLVED'
          }
        }
      }))
    }
  }
}
