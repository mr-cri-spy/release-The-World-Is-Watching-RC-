import { useGameState } from '../store/useGameState'
import { Belief } from './types'

export const BeliefSystem = {
  // Processes new evidence to update an NPC's belief
  processEvidence: (npcId: string, subject: string, claim: string, sourceConfidence: number, isSupporting: boolean) => {
    const state = useGameState.getState()
    const npc = state.npcs[npcId]
    if (!npc) return

    const beliefKey = `${subject}_${claim}`
    const existingBelief = npc.beliefs?.[beliefKey] || {
      id: `bel_${beliefKey}`,
      subject,
      claim,
      confidence: 0.0,
      sourceCount: 0,
      supportingEvidence: [],
      contradictingEvidence: [],
      lastUpdated: state.worldTime
    }

    // Accumulate evidence
    let newConfidence = existingBelief.confidence
    if (isSupporting) {
      newConfidence = Math.min(1.0, existingBelief.confidence + (sourceConfidence * 0.2))
    } else {
      newConfidence = Math.max(0.0, existingBelief.confidence - (sourceConfidence * 0.2))
    }

    const updatedBelief: Belief = {
      ...existingBelief,
      confidence: newConfidence,
      sourceCount: existingBelief.sourceCount + 1,
      lastUpdated: state.worldTime
    }

    useGameState.setState({
      npcs: {
        ...state.npcs,
        [npcId]: {
          ...npc,
          beliefs: {
            ...npc.beliefs,
            [beliefKey]: updatedBelief
          }
        }
      }
    })

    // Immediately derive reputation if subject is player
    if (subject === 'player') {
      import('./ReputationSystem').then(({ ReputationSystem }) => {
        ReputationSystem.derivePlayerReputation(npcId)
      })
    }
  }
}
