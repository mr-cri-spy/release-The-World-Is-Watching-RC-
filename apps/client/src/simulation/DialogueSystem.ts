import { useGameState } from '../store/useGameState'
import { EventBus } from './EventBus'

export const DialogueSystem = {
  interact: (npcId: string, npcPosition: [number, number, number], npcName: string) => {
    const state = useGameState.getState()
    const npc = state.npcs[npcId]
    if (!npc) return

    // Emit interaction event
    EventBus.emit({
      id: `ev_interact_${Math.random()}`,
      type: 'PLAYER_INTERACTED',
      sourceActor: 'player',
      targetActors: [npcId],
      location: npcPosition,
      importance: 0.5,
      emotionalWeight: 0.2,
      summary: `Player spoke with ${npcName}`,
      visibility: 'Nearby',
      visibilityRadius: 15
    })

    const playerRel = npc.relationships['player']
    const friendship = playerRel ? playerRel.friendship : 0

    const closeDialogue = () => useGameState.getState().setActiveDialogue(null)

    // Base dialogue generation
    let text = "Hello there. Nice weather today."
    
    if (npc.currentAction === 'Sleep') {
      text = "(They are sleeping. Best not to disturb them.)"
      useGameState.getState().setActiveDialogue({
        npcId, npcName, text, options: [{ label: "Leave", action: closeDialogue }]
      })
      return
    }

    if (npc.mood === 'angry') {
      text = friendship > 0.5 
        ? "I'm really frustrated right now, can we talk later?" 
        : "Leave me alone!"
    } else if (npc.mood === 'stressed') {
      text = "I'm so exhausted, I just need to rest."
    } else if (npc.mood === 'lonely') {
      text = "Oh! It's so good to see someone. I've been feeling quite isolated."
    } else if (npc.currentAction === 'Work') {
      text = friendship > 0.5
        ? "Hey! I'm busy right now but let's catch up after work!"
        : "I'm working right now, sorry."
    } else if (friendship > 0.6) {
      text = "Always great to see you! How have you been?"
    }

    const options = [
      {
        label: "Be Kind",
        action: () => {
          EventBus.emit({
            id: `ev_interact_${Math.random()}`,
            type: 'SOCIAL',
            sourceActor: 'player',
            targetActors: [npcId],
            location: npcPosition,
            importance: 0.6,
            emotionalWeight: 0.8,
            summary: `Player was very kind to ${npcName}`,
            visibility: 'Nearby',
            visibilityRadius: 15
          })
          useGameState.getState().updateNPC(npcId, { mood: 'happy' })
          useGameState.getState().setActiveDialogue({
            npcId, npcName, 
            text: `Thank you... that's really nice of you to say. I appreciate it.`,
            options: [{ label: "Goodbye", action: () => closeDialogue() }]
          })
        }
      },
      {
        label: "Be Neutral",
        action: () => {
          EventBus.emit({
            id: `ev_interact_${Math.random()}`,
            type: 'SOCIAL',
            sourceActor: 'player',
            targetActors: [npcId],
            location: npcPosition,
            importance: 0.3,
            emotionalWeight: 0.1,
            summary: `Player spoke with ${npcName}`,
            visibility: 'Nearby',
            visibilityRadius: 15
          })
          useGameState.getState().setActiveDialogue({
            npcId, npcName, 
            text: `Yeah, standard day. Catch you around.`,
            options: [{ label: "Leave", action: () => closeDialogue() }]
          })
        }
      },
      {
        label: "Be Dismissive",
        action: () => {
          // Immediately impact relationship
          const currentRel = useGameState.getState().npcs[npcId].relationships['player'] || { targetId: 'player', trust: 0, friendship: 0, respect: 0, familiarity: 0, informationTrust: 0 }
          const newRel = { ...currentRel, friendship: Math.max(-1, currentRel.friendship - 0.3), respect: Math.max(-1, currentRel.respect - 0.2) }
          
          useGameState.getState().updateNPC(npcId, { 
            mood: 'angry', 
            relationships: { ...useGameState.getState().npcs[npcId].relationships, ['player']: newRel } 
          })

          EventBus.emit({
            id: `ev_interact_${Math.random()}`,
            type: 'SOCIAL',
            sourceActor: 'player',
            targetActors: [npcId],
            location: npcPosition,
            importance: 0.8,
            emotionalWeight: 0.9,
            summary: `Player was incredibly rude and dismissive to ${npcName}`,
            visibility: 'Nearby',
            visibilityRadius: 20
          })

          useGameState.getState().setActiveDialogue({
            npcId, npcName, 
            text: `Excuse me? You don't have to be a jerk about it. Walk away.`,
            options: [{ label: "Leave", action: () => closeDialogue() }]
          })
        }
      }
    ]

    useGameState.getState().setActiveDialogue({
      npcId, npcName, text, options
    })
  }
}
