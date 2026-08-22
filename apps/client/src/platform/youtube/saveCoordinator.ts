import { useGameState } from '../../store/useGameState'
import { YouTubeSave } from './youtubeSave'

/**
 * Single owner of "when do we persist?".
 *
 * Playables requires saveData to be invoked when the player achieves material
 * progress, not only when the game is paused. This watches the canonical store
 * for progress-bearing changes and coalesces them into a save.
 *
 * Deliberately NOT a polling interval and NOT a per-frame hook: it reacts to
 * state transitions, debounces bursts, and skips writes when the progress
 * signature has not actually moved.
 */

/** How long to coalesce a burst of related changes before writing. */
const DEBOUNCE_MS = 1500

let armed = false
let unsubscribe: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | null = null
let lastSignature: string | null = null
let inFlight = false

let saveCount = 0
let skippedCount = 0
let ignoredCount = 0

/**
 * A compact fingerprint of everything that counts as material progress.
 * If this is unchanged, there is nothing worth persisting.
 */
function progressSignature(): string {
  const s = useGameState.getState()
  const pk = s.playerKnowledge

  // Player-facing knowledge.
  const parts: (string | number)[] = [
    pk.metNPCs?.length ?? 0,
    pk.clues?.length ?? 0,
    pk.discoveredSecrets?.length ?? 0,
    s.worldClues?.length ?? 0,
    Object.keys(s.stories ?? {}).length
  ]

  // Relationship standing with the player, which dialogue choices move.
  const ids = Object.keys(s.npcs).sort()
  for (const id of ids) {
    const rel = s.npcs[id]?.relationships?.['player']
    if (!rel) continue
    // Quantised so ordinary simulation drift does not count as progress.
    parts.push(
      id,
      Math.round((rel.trust ?? 0) * 10),
      Math.round((rel.friendship ?? 0) * 10),
      Math.round((rel.respect ?? 0) * 10)
    )
  }

  return parts.join('|')
}

function flush(reason: string) {
  timer = null
  if (!armed || inFlight) return

  const signature = progressSignature()
  if (signature === lastSignature) {
    skippedCount++
    return
  }

  lastSignature = signature
  inFlight = true
  saveCount++

  // Never block gameplay on the write, and never let a rejection escape.
  console.log(`[Persistence] saveData (${reason})`)

  YouTubeSave.saveData()
    .catch(() => false)
    .finally(() => { inFlight = false })
}

function schedule(reason: string) {
  if (!armed) return

  // Nothing material moved — ignore ordinary simulation churn.
  if (progressSignature() === lastSignature) { ignoredCount++; return }

  // A write is already pending. Do NOT restart the timer: the simulation
  // mutates the store about twice a second, so continually extending the
  // deadline would starve the save and it would never fire.
  if (timer) return

  timer = setTimeout(() => flush(reason), DEBOUNCE_MS)
}

export const SaveCoordinator = {
  /**
   * Called once loadData has resolved. Nothing may be written before this, or a
   * save could overwrite a cloud save that had not been read yet.
   */
  start: () => {
    if (armed) return
    armed = true

    // Baseline: the just-loaded (or freshly seeded) world is not "progress".
    lastSignature = progressSignature()

    unsubscribe = useGameState.subscribe(() => schedule('progress'))
  },

  stop: () => {
    armed = false
    if (timer) { clearTimeout(timer); timer = null }
    if (unsubscribe) { unsubscribe(); unsubscribe = null }
  },

  /**
   * Write immediately, bypassing the debounce. Used by onPause, where the
   * platform gives only a short window before the game may be evicted.
   */
  saveNow: (reason: string) => {
    if (timer) { clearTimeout(timer); timer = null }
    if (!armed) return false
    flush(reason)
    return true
  },

  isArmed: () => armed,

  /** Test seams. */
  _stats: () => ({ saveCount, skippedCount, ignoredCount }),
  _reset: () => {
    SaveCoordinator.stop()
    lastSignature = null
    inFlight = false
    saveCount = 0
    skippedCount = 0
    ignoredCount = 0
  }
}
