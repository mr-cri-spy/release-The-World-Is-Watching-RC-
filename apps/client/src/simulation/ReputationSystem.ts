import { useGameState } from '../store/useGameState'
import { PlayerReputation } from './types'

export const ReputationSystem = {
  derivePlayerReputation: (npcId: string) => {
    const state = useGameState.getState()
    const npc = state.npcs[npcId]
    if (!npc || !npc.beliefs) return

    // Base reputation
    const rep: PlayerReputation = {
      kindness: 0,
      trustworthiness: 0,
      reliability: 0,
      bravery: 0,
      sociability: 0,
      generosity: 0,
      danger: 0,
      honesty: 0
    }

    // Evaluate all beliefs about the player
    Object.values(npc.beliefs).forEach(belief => {
      if (belief.subject !== 'player') return

      if (belief.claim === 'helpful' || belief.claim === 'kind') rep.kindness += belief.confidence
      if (belief.claim === 'hurtful' || belief.claim === 'mean') rep.kindness -= belief.confidence

      if (belief.claim === 'trustworthy') rep.trustworthiness += belief.confidence
      if (belief.claim === 'thief' || belief.claim === 'liar') rep.trustworthiness -= belief.confidence

      if (belief.claim === 'dangerous' || belief.claim === 'violent') rep.danger += belief.confidence

      if (belief.claim === 'generous') rep.generosity += belief.confidence
      if (belief.claim === 'greedy') rep.generosity -= belief.confidence
    })

    // Clamp values
    rep.kindness = Math.max(-1.0, Math.min(1.0, rep.kindness))
    rep.trustworthiness = Math.max(-1.0, Math.min(1.0, rep.trustworthiness))
    rep.danger = Math.max(0.0, Math.min(1.0, rep.danger))
    rep.generosity = Math.max(-1.0, Math.min(1.0, rep.generosity))

    useGameState.setState({
      npcs: {
        ...state.npcs,
        [npcId]: {
          ...npc,
          playerReputation: rep
        }
      }
    })
  }
}
