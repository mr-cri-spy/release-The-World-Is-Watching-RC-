import { useGameState } from '../../store/useGameState'
import { initialNPCs } from '../../data/npcProfiles'

const CURRENT_SAVE_VERSION = 5
const LOCAL_DEV_KEY = 'local_dev_save'

/** Platform limit is 3 MiB of UTF-16. Refuse to write anything near it. */
const MAX_SAVE_UTF16_BYTES = 3 * 1024 * 1024

interface SavedNPC {
  id: string
  needs: any
  mood: string
  relationships: any
  memories: any[]
  beliefs: any
  rumours: any[]
  playerReputation: any
  // Execution state — without these a loaded NPC has no action or place in the
  // world, and the simulation resumes with undefined behaviour.
  currentAction: string
  actionTargetId?: string
  destination: [number, number, number] | null
  position: [number, number, number]
}

interface SaveDataV5 {
  version: 5
  worldTime: number
  npcs: Record<string, SavedNPC>
  stories: Record<string, any>
  secrets: Record<string, any>
  playerKnowledge: any
  worldTruths: Record<string, any>
  storySeeds: Record<string, any>
  worldClues: any[]
}

const isObject = (v: unknown): v is Record<string, any> =>
  typeof v === 'object' && v !== null

function homeLocationFor(id: string): [number, number, number] {
  const profile = initialNPCs.find(p => p.id === id)
  return profile ? profile.homeLocation : [0, 0, 0]
}

/** Build the serializable snapshot of the world. */
function buildSnapshot(): SaveDataV5 {
  const state = useGameState.getState()

  const snapshot: SaveDataV5 = {
    version: CURRENT_SAVE_VERSION,
    worldTime: state.worldTime,
    npcs: {},
    stories: state.stories,
    secrets: state.secrets,
    playerKnowledge: state.playerKnowledge,
    worldTruths: state.worldTruths,
    storySeeds: state.storySeeds,
    worldClues: state.worldClues
  }

  for (const [id, npc] of Object.entries(state.npcs)) {
    // Only save the 10 most recent rumours; this is the main bound on growth.
    const limitedRumours = npc.rumours ? npc.rumours.slice(-10) : []

    snapshot.npcs[id] = {
      id: npc.id ?? id,
      needs: npc.needs,
      mood: npc.mood,
      relationships: npc.relationships,
      memories: npc.memories,
      beliefs: npc.beliefs,
      rumours: limitedRumours,
      playerReputation: npc.playerReputation,
      currentAction: npc.currentAction,
      actionTargetId: npc.actionTargetId,
      destination: npc.destination ?? null,
      position: npc.position ?? homeLocationFor(id)
    }
  }

  return snapshot
}

/** Bring any older payload up to the current schema. Returns null if unusable. */
function migrate(parsed: any): any | null {
  if (!isObject(parsed)) return null

  if (parsed.version === 1) {
    parsed = {
      version: 3,
      worldTime: parsed.worldTime,
      npcs: Object.fromEntries(
        Object.entries(parsed.npcs || {}).map(([id, npc]: [string, any]) => [
          id,
          { ...npc, relationships: {}, memories: [], beliefs: {}, rumours: [], playerReputation: { kindness: 0, trustworthiness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, danger: 0, honesty: 0 } }
        ])
      )
    }
  }

  if (parsed.version === 2) {
    parsed = {
      version: 3,
      worldTime: parsed.worldTime,
      npcs: Object.fromEntries(
        Object.entries(parsed.npcs || {}).map(([id, npc]: [string, any]) => [
          id,
          { ...npc, beliefs: {}, rumours: [], playerReputation: { kindness: 0, trustworthiness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, danger: 0, honesty: 0 } }
        ])
      )
    }
  }

  if (parsed.version === 3) {
    parsed = {
      version: 4,
      worldTime: parsed.worldTime,
      npcs: parsed.npcs,
      stories: {},
      secrets: {},
      // metNPCs must be present: NPC.tsx spreads it on first meeting.
      playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
    }
  }

  if (parsed.version === 4) {
    // v4 stored no NPC execution state; rebuild it from the profiles so the
    // simulation resumes with a valid action and a place in the world.
    // Absent collections stay absent rather than becoming empty objects — a
    // truncated save must not blank out the live world on apply.
    parsed = {
      ...parsed,
      version: 5,
      npcs: isObject(parsed.npcs)
        ? Object.fromEntries(
            Object.entries(parsed.npcs).map(([id, npc]: [string, any]) => [
              id,
              {
                ...npc,
                id,
                currentAction: npc.currentAction ?? 'Wait',
                destination: npc.destination ?? null,
                position: npc.position ?? homeLocationFor(id)
              }
            ])
          )
        : undefined
    }
  }

  return parsed.version === CURRENT_SAVE_VERSION ? parsed : null
}

/** Apply a migrated payload, ignoring anything missing or malformed. */
function applySnapshot(parsed: any): boolean {
  const next: Record<string, unknown> = {}

  if (typeof parsed.worldTime === 'number') next.worldTime = parsed.worldTime
  if (isObject(parsed.npcs)) next.npcs = parsed.npcs
  if (isObject(parsed.stories)) next.stories = parsed.stories
  if (isObject(parsed.secrets)) next.secrets = parsed.secrets
  if (isObject(parsed.worldTruths)) next.worldTruths = parsed.worldTruths
  if (isObject(parsed.storySeeds)) next.storySeeds = parsed.storySeeds
  if (Array.isArray(parsed.worldClues)) next.worldClues = parsed.worldClues
  if (isObject(parsed.playerKnowledge)) {
    next.playerKnowledge = {
      clues: [],
      discoveredSecrets: [],
      metNPCs: [],
      ...parsed.playerKnowledge
    }
  }

  if (Object.keys(next).length === 0) {
    console.warn('[Playables] Save contained no usable fields; keeping fresh world.')
    return false
  }

  useGameState.setState(next as any)
  return true
}

export const YouTubeSave = {
  /**
   * Persist the world. Never throws and never rejects: a failed save must not
   * take gameplay down with it.
   */
  saveData: async (): Promise<boolean> => {
    let json: string
    try {
      json = JSON.stringify(buildSnapshot())
    } catch (e) {
      console.error('[Playables] Failed to serialize world state', e)
      return false
    }

    const utf16Bytes = json.length * 2
    if (utf16Bytes > MAX_SAVE_UTF16_BYTES) {
      console.error(`[Playables] Save refused: ${utf16Bytes} bytes exceeds the 3 MiB limit.`)
      return false
    }

    try {
      if (window.ytgame?.game?.saveData) {
        await window.ytgame.game.saveData(json)
        console.log(`[Playables] Saved ${utf16Bytes} bytes`)
      } else {
        localStorage.setItem(LOCAL_DEV_KEY, json)
        console.log(`[Local Dev] Saved ${utf16Bytes} bytes`)
      }
      return true
    } catch (e) {
      // SdkError may be undefined per the SDK reference.
      console.error('[Playables] saveData rejected', e)
      return false
    }
  },

  /**
   * Restore the world. Resolves true only when state was actually applied, so
   * the caller can decide whether to seed a fresh world.
   */
  loadData: async (): Promise<boolean> => {
    let rawData: string | null = null

    try {
      if (window.ytgame?.game?.loadData) {
        rawData = await window.ytgame.game.loadData()
      } else {
        rawData = localStorage.getItem(LOCAL_DEV_KEY)
      }
    } catch (e) {
      console.error('[Playables] loadData rejected; starting a fresh world', e)
      return false
    }

    if (typeof rawData !== 'string' || rawData.length === 0) {
      console.log('[Playables] No save found; starting a fresh world.')
      return false
    }

    let parsed: any
    try {
      parsed = JSON.parse(rawData)
    } catch (e) {
      console.error('[Playables] Corrupted save data; starting a fresh world', e)
      return false
    }

    let migrated: any
    try {
      migrated = migrate(parsed)
    } catch (e) {
      console.error('[Playables] Save migration failed; starting a fresh world', e)
      return false
    }

    if (!migrated) {
      console.warn(`[Playables] Unsupported save version ${parsed?.version}; starting a fresh world.`)
      return false
    }

    try {
      return applySnapshot(migrated)
    } catch (e) {
      console.error('[Playables] Failed to apply save; starting a fresh world', e)
      return false
    }
  }
}
