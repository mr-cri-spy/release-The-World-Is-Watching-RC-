import { useEffect } from 'react'
import { InteractionRegistry } from './interactionRegistry'

const INTERACT_KEY = 'e'

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
}

/**
 * Mounted exactly once. Owns the only E-key listener in the app; the mobile ACT
 * button routes into the same InteractionRegistry.trigger() command.
 */
export function InteractionController() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== INTERACT_KEY) return
      // Holding E must not re-fire, and typing must never trigger the world.
      if (e.repeat) return
      if (isTypingTarget(e.target)) return

      InteractionRegistry.trigger()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return null
}
