import { useGameState } from '../../store/useGameState'

/**
 * Central routing point for "interact with whatever I'm standing next to".
 *
 * Every Interactable registers itself here while the player is in range, along
 * with its current distance. Both input sources — the E key and the mobile ACT
 * button — call trigger(), so there is exactly one interaction pathway and no
 * competing listeners.
 */

type Candidate = {
  distance: number
  onInteract: () => void
}

const candidates = new Map<symbol, Candidate>()

export const InteractionRegistry = {
  /** Register or update an in-range interactable. Safe to call every frame. */
  set(key: symbol, distance: number, onInteract: () => void) {
    candidates.set(key, { distance, onInteract })
  },

  /** Drop an interactable that left range or unmounted. */
  clear(key: symbol) {
    candidates.delete(key)
  },

  /** Nearest in-range candidate, or null. */
  getNearest(): Candidate | null {
    let nearest: Candidate | null = null
    for (const candidate of candidates.values()) {
      if (!nearest || candidate.distance < nearest.distance) nearest = candidate
    }
    return nearest
  },

  /**
   * Fire the nearest interaction. Returns true if something was triggered.
   * Ignored while paused or while a dialogue is already open, so repeated
   * presses cannot stack dialogue instances.
   */
  trigger(): boolean {
    const state = useGameState.getState()
    if (state.isPaused) return false
    if (state.activeDialogue) return false

    const nearest = InteractionRegistry.getNearest()
    if (!nearest || typeof nearest.onInteract !== 'function') return false

    nearest.onInteract()
    return true
  },

  /** Test seam. */
  _size() {
    return candidates.size
  },

  /** Test seam. */
  _reset() {
    candidates.clear()
  }
}
