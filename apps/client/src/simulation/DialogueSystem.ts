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
        label: "Ask how they're doing",
        action: () => {
          useGameState.getState().setActiveDialogue({
            npcId, npcName, 
            text: `I've been feeling a bit ${npc.mood} lately. But I'll manage.`,
            options: [{ label: "Goodbye", action: closeDialogue }]
          })
        }
      },
      {
        label: "Observe closely",
        action: () => {
          import('./ClueSystem').then(({ ClueSystem }) => {
            ClueSystem.addClue('Observation', undefined, `${npcName} is currently ${npc.currentAction.toLowerCase()} and appears ${npc.mood}.`, 'High', [npcId])
            useGameState.getState().setActiveDialogue({
              npcId, npcName, 
              text: "(You carefully note their behavior in your journal.)",
              options: [{ label: "Leave", action: closeDialogue }]
            })
          })
        }
      },
      { label: "Leave", action: closeDialogue }
    ]

    useGameState.getState().setActiveDialogue({
      npcId, npcName, text, options
    })
  }
}
