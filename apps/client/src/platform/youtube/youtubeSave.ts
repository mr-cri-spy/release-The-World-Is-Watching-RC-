import { useGameState } from '../../store/useGameState'

const CURRENT_SAVE_VERSION = 4

interface SaveDataV4 {
  version: 4
  worldTime: number
  npcs: Record<string, {
    needs: any
    mood: string
    relationships: any
    memories: any[]
    beliefs: any
    rumours: any[]
    playerReputation: any
  }>
  stories: Record<string, any>
  secrets: Record<string, any>
  playerKnowledge: any
}

export const YouTubeSave = {
  saveData: () => {
    const state = useGameState.getState()
    const saveData: SaveDataV4 = {
      version: CURRENT_SAVE_VERSION,
      worldTime: state.worldTime,
      npcs: {},
      stories: state.stories,
      secrets: state.secrets,
      playerKnowledge: state.playerKnowledge
    }

    for (const [id, npc] of Object.entries(state.npcs)) {
      // Only save top 10 most recent rumours to save space
      const limitedRumours = npc.rumours ? npc.rumours.slice(-10) : []

      saveData.npcs[id] = {
        needs: npc.needs,
        mood: npc.mood,
        relationships: npc.relationships,
        memories: npc.memories,
        beliefs: npc.beliefs,
        rumours: limitedRumours,
        playerReputation: npc.playerReputation
      }
    }

    const json = JSON.stringify(saveData)
    console.log(`[Playables] Attempting to save data (${json.length} bytes)`)

    if (window.ytgame && window.ytgame.game.saveData) {
      // @ts-ignore - saveData signature is provided by YouTube SDK
      window.ytgame.game.saveData(json)
    } else {
      console.log('[Local Dev] Save Data:', json)
      localStorage.setItem('local_dev_save', json)
    }
  },

  loadData: () => {
    let rawData: string | null = null

    if (window.ytgame && window.ytgame.game.loadData) {
      // @ts-ignore
      rawData = window.ytgame.game.loadData()
      console.log('[Playables] Load Data executed')
    } else {
      rawData = localStorage.getItem('local_dev_save')
      console.log('[Local Dev] Load Data executed')
    }

    if (!rawData) return

    try {
      let parsed = JSON.parse(rawData)

      if (parsed.version === 1) {
        console.log('[Save] Migrating v1 to v3...')
        parsed = {
          version: 3,
          worldTime: parsed.worldTime,
          npcs: Object.fromEntries(
            Object.entries(parsed.npcs).map(([id, npc]: [string, any]) => [
              id,
              { ...npc, relationships: {}, memories: [], beliefs: {}, rumours: [], playerReputation: { kindness: 0, trustworthiness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, danger: 0, honesty: 0 } }
            ])
          )
        }
      }
      
      if (parsed.version === 2) {
        console.log('[Save] Migrating v2 to v3...')
        parsed = {
          version: 3,
          worldTime: parsed.worldTime,
          npcs: Object.fromEntries(
            Object.entries(parsed.npcs).map(([id, npc]: [string, any]) => [
              id,
              { ...npc, beliefs: {}, rumours: [], playerReputation: { kindness: 0, trustworthiness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, danger: 0, honesty: 0 } }
            ])
          )
        }
      }

      if (parsed.version === 3) {
        console.log('[Save] Migrating v3 to v4...')
        parsed = {
          version: 4,
          worldTime: parsed.worldTime,
          npcs: parsed.npcs,
          stories: {},
          secrets: {},
          // metNPCs must be present: NPC.tsx spreads it on first meeting and
          // would throw on a migrated save without it.
          playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
        }
      }

      if (parsed.version === CURRENT_SAVE_VERSION) {
        useGameState.setState({
          worldTime: parsed.worldTime,
          npcs: parsed.npcs,
          stories: parsed.stories,
          secrets: parsed.secrets,
          playerKnowledge: parsed.playerKnowledge
        })
      } else {
        console.warn(`[Playables] Save version mismatch. Found ${parsed.version}, expected ${CURRENT_SAVE_VERSION}. Migration failed.`)
      }
    } catch (e) {
      console.error('[Playables] Corrupted save data', e)
    }
  }
}
