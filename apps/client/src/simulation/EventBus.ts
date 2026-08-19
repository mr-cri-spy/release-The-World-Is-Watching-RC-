
import { useGameState } from '../store/useGameState'

import { VisibilityType } from './types'

// Central deterministic event bus
export type GameEvent = {
  id: string
  type: string
  sourceActor: string
  targetActors: string[]
  location: [number, number, number]
  importance: number
  summary: string
  emotionalWeight: number
  visibility: VisibilityType
  visibilityRadius?: number
}

type EventListener = (event: GameEvent, timestamp: number) => void

const listeners: EventListener[] = []

export const EventBus = {
  subscribe: (listener: EventListener) => {
    listeners.push(listener)
  },

  emit: (event: GameEvent) => {
    const timestamp = useGameState.getState().worldTime
    // Synchronous deterministic dispatch
    for (const listener of listeners) {
      listener(event, timestamp)
    }
    
    if (typeof window !== 'undefined' && (window as any).DEBUG_NPC) {
      console.log('[EventBus] Emitted:', event)
    }
  }
}
