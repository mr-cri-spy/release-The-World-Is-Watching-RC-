import { useGameState } from '../store/useGameState'
import { Clue } from './types'

export const ClueSystem = {
  addClue: (source: string, eventId: string | undefined, summary: string, reliability: 'High' | 'Medium' | 'Low', relatedEntities: string[]) => {
    const state = useGameState.getState()
    
    // Simple deduplication
    const existing = state.playerKnowledge.clues.find((c: Clue) => c.summary === summary)
    if (existing) return

    const clue: Clue = {
      id: `clue_${Date.now()}_${Math.random()}`,
      source,
      eventId,
      reliability,
      visibility: 'Private', // Clues are player's internal thoughts
      relatedEntities,
      timestamp: state.worldTime,
      summary
    }

    useGameState.setState(prev => ({
      playerKnowledge: {
        ...prev.playerKnowledge,
        clues: [...prev.playerKnowledge.clues, clue]
      }
    }))
  },

  addDiscoveredSecret: (secretId: string) => {
    useGameState.setState(prev => {
      if (prev.playerKnowledge.discoveredSecrets.includes(secretId)) return prev
      return {
        playerKnowledge: {
          ...prev.playerKnowledge,
          discoveredSecrets: [...prev.playerKnowledge.discoveredSecrets, secretId]
        }
      }
    })
  }
}
