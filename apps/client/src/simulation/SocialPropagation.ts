import { useGameState } from '../store/useGameState'
import { EventBus } from './EventBus'
import { Rumour } from './types'
import { BeliefSystem } from './BeliefSystem'
import { clusterByProximity, SOCIAL_RADIUS } from './spatial'

export const SocialPropagation = {
  tick: () => {
    const state = useGameState.getState()
    const npcs = state.npcs

    // Group socializing NPCs by actual proximity. This used to key on an exact
    // position string, which only matched because stored positions were frozen
    // constants shared by NPCs with the same home; with live physics positions
    // no two floats would ever be equal and gossip would stop entirely.
    const socializing = Object.values(npcs)
      .filter(npc => npc.currentAction === 'Socialize' || npc.currentAction === 'Talk')
      .map(npc => ({ id: npc.id, position: npc.position }))

    const socialGroups = clusterByProximity(socializing, SOCIAL_RADIUS)

    // Exchange rumours within groups
    socialGroups.forEach(group => {
      if (group.length < 2) return

      // Everyone tells 1 random rumour to the group
      group.forEach(speakerId => {
        const speaker = npcs[speakerId]
        if (speaker.rumours.length === 0) return

        // Pick an active rumour
        const rumour = speaker.rumours[Math.floor(Math.random() * speaker.rumours.length)]
        
        // Prevent infinite loops or extreme depth
        if (rumour.spreadCount > 5) return

        group.forEach(listenerId => {
          if (speakerId === listenerId) return
          const listener = npcs[listenerId]

          // Has listener already heard this exact rumour chain?
          if (rumour.sourceChain.includes(listenerId)) return
          if (listener.rumours.some(r => r.originEventId === rumour.originEventId)) return

          // Listener evaluates the source
          const rel = listener.relationships[speakerId]
          const trust = rel ? rel.trust : 0.2 // Strangers have low trust
          
          // Information trust affects accepted confidence
          const acceptedConfidence = rumour.confidence * trust

          if (acceptedConfidence > 0.2) {
            // Listener accepts the rumour!
            const newRumour: Rumour = {
              ...rumour,
              id: `rum_${Date.now()}_${Math.random()}`,
              currentHolderId: listenerId,
              confidence: acceptedConfidence,
              spreadCount: rumour.spreadCount + 1,
              sourceChain: [...rumour.sourceChain, listenerId]
            }

            // Push to listener's rumours
            useGameState.setState(prev => ({
              npcs: {
                ...prev.npcs,
                [listenerId]: {
                  ...prev.npcs[listenerId],
                  rumours: [...prev.npcs[listenerId].rumours, newRumour]
                }
              }
            }))

            // Distill to a Belief
            let claim = 'did something'
            let isSupporting = false
            
            // Extremely basic text extraction for prototyping (we'd use templates in prod)
            if (rumour.claims.includes('helped') || rumour.claims.includes('kind')) {
              claim = 'kind'
              isSupporting = true
            } else if (rumour.claims.includes('hurt') || rumour.claims.includes('argued')) {
              claim = 'mean'
              isSupporting = true
            }

            BeliefSystem.processEvidence(listenerId, rumour.subject, claim, acceptedConfidence, isSupporting)

            EventBus.emit({
              id: `ev_gossip_${Math.random()}`,
              type: 'NPC_GOSSIP',
              sourceActor: speakerId,
              targetActors: [listenerId],
              location: speaker.position,
              visibility: 'Nearby',
              visibilityRadius: 5,
              importance: 0.1,
              emotionalWeight: rumour.emotionalIntensity,
              summary: `${speakerId} gossiped about ${rumour.subject}`
            })
          }
        })
      })
    })
  }
}
