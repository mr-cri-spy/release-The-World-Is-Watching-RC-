import { useGameState } from '../store/useGameState'
import { Secret } from './types'
export const SecretSystem = {
  createSecret: (subject: string, content: string, truthId: string | undefined, importance: number, sensitivity: number, knownBy: string[]): string => {
    const state = useGameState.getState()
    const secretId = `sec_${Date.now()}_${Math.random()}`
    
    const secret: Secret = {
      id: secretId,
      subject,
      content,
      truthId,
      knownBy,
      importance,
      sensitivity,
      createdAt: state.worldTime
    }

    useGameState.setState(prev => ({
      secrets: {
        ...prev.secrets,
        [secretId]: secret
      }
    }))

    return secretId
  },

  revealSecret: (secretId: string, revealerId: string, listenerId: string) => {
    const state = useGameState.getState()
    const secret = state.secrets[secretId]
    if (!secret || secret.knownBy.includes(listenerId)) return

    // Add to knownBy
    useGameState.setState(prev => ({
      secrets: {
        ...prev.secrets,
        [secretId]: {
          ...secret,
          knownBy: [...secret.knownBy, listenerId]
        }
      }
    }))

    // If player is listener, add to PlayerKnowledge
    if (listenerId === 'player') {
      import('./ClueSystem').then(({ ClueSystem }) => {
        ClueSystem.addClue(revealerId, undefined, `I learned a secret about ${secret.subject}: ${secret.content}`, 'High', [secret.subject])
        ClueSystem.addDiscoveredSecret(secretId)
      })
    } else {
      // It's out in the wild now, might become a rumour!
      const listenerNPC = state.npcs[listenerId]
      if (listenerNPC) {
        // Manually seed a rumour about the secret
        const rumour = {
            id: `rum_${Date.now()}_${Math.random()}`,
            originEventId: `sec_reveal_${secretId}`,
            originatorId: revealerId,
            currentHolderId: listenerId,
            subject: secret.subject,
            claims: secret.content,
            truthProbability: 0.9,
            confidence: 0.9,
            emotionalIntensity: secret.sensitivity,
            importance: secret.importance,
            age: 0,
            spreadCount: 0,
            sourceChain: [revealerId, listenerId]
          }
          
          useGameState.setState(prev => ({
            npcs: {
              ...prev.npcs,
              [listenerId]: {
                ...prev.npcs[listenerId],
                rumours: [...prev.npcs[listenerId].rumours, rumour]
              }
            }
          }))
      }
    }
  }
}
