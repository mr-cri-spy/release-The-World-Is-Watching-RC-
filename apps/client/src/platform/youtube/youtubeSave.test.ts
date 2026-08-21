import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { YouTubeSave } from './youtubeSave'
import { useGameState } from '../../store/useGameState'
import { SimulationEngine } from '../../simulation/SimulationEngine'
import { ObservationSystem } from '../../simulation/ObservationSystem'
import { RelationshipSystem } from '../../simulation/RelationshipSystem'
import { EventBus } from '../../simulation/EventBus'
import { initialNPCs } from '../../data/npcProfiles'

// vitest runs in node, so the module's window/localStorage access must be stubbed.
const store = new Map<string, string>()

function installBrowserStubs() {
  const g = globalThis as any
  g.window = g.window || {}
  g.localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, v) },
    removeItem: (k: string) => { store.delete(k) }
  }
  g.window.localStorage = g.localStorage
}

/**
 * Deterministic, non-empty world: a full simulated day with interactions.
 *
 * EmergentStoryEngine resolves stories through a floating
 * `import('./ConsequenceSystem').then(...)` with no catch, so those
 * continuations can outlive the test that queued them. Callers must await
 * `flushPendingSimulation()` while the world is still populated.
 */
function buildRealisticWorld(seed = 12345) {
  let s = seed
  const rand = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
  const orig = Math.random
  Math.random = rand

  useGameState.setState({
    worldTime: 0,
    npcs: {},
    playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
  })
  SimulationEngine.initializeNPCs()
  ObservationSystem.initialize()
  RelationshipSystem.initialize()

  for (let minute = 0; minute < 1440; minute++) {
    useGameState.setState({ worldTime: minute })
    SimulationEngine.tick()
    if (minute % 60 === 0) {
      const a = initialNPCs[Math.floor(rand() * initialNPCs.length)].id
      const b = initialNPCs[Math.floor(rand() * initialNPCs.length)].id
      if (a !== b) {
        EventBus.emit({
          id: `ev_${minute}_${rand()}`,
          type: 'NPC_TALKED',
          sourceActor: a,
          targetActors: [b],
          location: [0, 0, 0],
          importance: 0.6,
          emotionalWeight: 0.3,
          summary: `Conversation at minute ${minute}`,
          visibility: 'Nearby',
          visibilityRadius: 10
        })
      }
    }
  }

  Math.random = orig
}

/** Let EmergentStoryEngine's floating dynamic-import continuations settle. */
async function flushPendingSimulation() {
  for (let i = 0; i < 5; i++) await new Promise(r => setTimeout(r, 0))
}

describe('YouTubeSave', () => {
  beforeEach(() => {
    store.clear()
    installBrowserStubs()
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('save size against the 3 MiB platform limit', () => {
    it('serializes a full simulated day well inside the limit', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()

      // Populate player knowledge too, so the measurement is not optimistic.
      useGameState.setState({
        playerKnowledge: {
          clues: Array.from({ length: 20 }, (_, i) => ({
            id: `clue_${i}`,
            source: 'Physical Evidence',
            reliability: 'High' as const,
            visibility: 'Private' as const,
            relatedEntities: [`secret_${i}`],
            timestamp: i * 60,
            summary: `A discarded ledger detailing unusual municipal expenses (${i})`
          })),
          discoveredSecrets: Array.from({ length: 10 }, (_, i) => `secret_${i}`),
          metNPCs: initialNPCs.map(n => n.id)
        }
      })

      YouTubeSave.saveData()
      const json = store.get('local_dev_save')!
      expect(json).toBeTruthy()

      const utf16Bytes = json.length * 2 // saveData receives a UTF-16 string
      const LIMIT = 3 * 1024 * 1024

      // Surface the real number in the test output.
      console.info?.(`save size: ${json.length} chars / ${utf16Bytes} UTF-16 bytes`)

      expect(utf16Bytes).toBeLessThan(LIMIT)
      // Not an empty world.
      const parsed = JSON.parse(json)
      expect(Object.keys(parsed.npcs).length).toBe(initialNPCs.length)
    })

    it('caps rumours per NPC so save size cannot grow without bound', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      YouTubeSave.saveData()
      const parsed = JSON.parse(store.get('local_dev_save')!)

      for (const npc of Object.values<any>(parsed.npcs)) {
        expect(npc.rumours.length).toBeLessThanOrEqual(10)
      }
    })
  })

  describe('schema coverage', () => {
    it('persists the fields the Journal and social simulation depend on', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      YouTubeSave.saveData()
      const parsed = JSON.parse(store.get('local_dev_save')!)

      expect(parsed.version).toBe(4)
      expect(parsed).toHaveProperty('worldTime')
      expect(parsed).toHaveProperty('playerKnowledge.clues')
      expect(parsed).toHaveProperty('playerKnowledge.discoveredSecrets')
      expect(parsed).toHaveProperty('playerKnowledge.metNPCs')

      const npc = Object.values<any>(parsed.npcs)[0]
      for (const field of ['needs', 'mood', 'relationships', 'memories', 'beliefs', 'rumours', 'playerReputation']) {
        expect(npc).toHaveProperty(field)
      }
    })

    it('DOCUMENTS a known gap: NPC execution state is not persisted', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      YouTubeSave.saveData()
      const npc = Object.values<any>(JSON.parse(store.get('local_dev_save')!).npcs)[0]

      // These are absent by design of the current schema. Loading therefore
      // replaces npcs with objects lacking action/position state.
      expect(npc.currentAction).toBeUndefined()
      expect(npc.position).toBeUndefined()
      expect(npc.destination).toBeUndefined()
      expect(npc.id).toBeUndefined()
    })

    it('DOCUMENTS a known gap: undiscovered world clues are not persisted', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      useGameState.setState({
        worldClues: [{ id: 'wc_1', position: [1, 2, 3], secretId: 's1', description: 'A ledger' }]
      })
      YouTubeSave.saveData()
      const parsed = JSON.parse(store.get('local_dev_save')!)

      expect(parsed.worldClues).toBeUndefined()
      expect(parsed.worldTruths).toBeUndefined()
      expect(parsed.storySeeds).toBeUndefined()
    })
  })

  describe('migrations', () => {
    it('migrates v3 to v4 including metNPCs', () => {
      store.set('local_dev_save', JSON.stringify({
        version: 3,
        worldTime: 500,
        npcs: { npc_1: { needs: {}, mood: 'calm', relationships: {}, memories: [], beliefs: {}, rumours: [], playerReputation: {} } }
      }))

      YouTubeSave.loadData()
      const pk = useGameState.getState().playerKnowledge

      // NPC.tsx spreads metNPCs on first meeting; a migrated save without it threw.
      expect(pk.metNPCs).toEqual([])
      expect(pk.clues).toEqual([])
      expect(pk.discoveredSecrets).toEqual([])
      expect(useGameState.getState().worldTime).toBe(500)
    })

    it('migrates v1 through to v4', () => {
      store.set('local_dev_save', JSON.stringify({
        version: 1,
        worldTime: 120,
        npcs: { npc_1: { needs: {}, mood: 'calm', memories: [] } }
      }))

      YouTubeSave.loadData()
      expect(useGameState.getState().worldTime).toBe(120)
      expect(useGameState.getState().playerKnowledge.metNPCs).toEqual([])
    })

    it('migrates v2 through to v4', () => {
      store.set('local_dev_save', JSON.stringify({
        version: 2,
        worldTime: 300,
        npcs: { npc_1: { needs: {}, mood: 'calm', relationships: {}, memories: [] } }
      }))

      YouTubeSave.loadData()
      expect(useGameState.getState().worldTime).toBe(300)
      expect(useGameState.getState().playerKnowledge.metNPCs).toEqual([])
    })
  })

  describe('failure safety', () => {
    const worldTimeBefore = 777

    beforeEach(() => {
      useGameState.setState({ worldTime: worldTimeBefore })
    })

    it('survives a missing save without touching state', () => {
      store.clear()
      expect(() => YouTubeSave.loadData()).not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives an empty save', () => {
      store.set('local_dev_save', '')
      expect(() => YouTubeSave.loadData()).not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives corrupt JSON', () => {
      store.set('local_dev_save', '{not valid json')
      expect(() => YouTubeSave.loadData()).not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives an unknown future schema version', () => {
      store.set('local_dev_save', JSON.stringify({ version: 99, worldTime: 5 }))
      expect(() => YouTubeSave.loadData()).not.toThrow()
      // Refuses to apply an unrecognised schema.
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives partial state without destroying the live world', () => {
      // A truncated v4 save used to write `npcs: undefined` into the store,
      // which crashed the simulation on its next tick.
      useGameState.setState({ npcs: { npc_1: { id: 'npc_1' } as any } })
      store.set('local_dev_save', JSON.stringify({ version: 4 }))

      expect(() => YouTubeSave.loadData()).not.toThrow()
      expect(useGameState.getState().npcs).toBeDefined()
      expect(useGameState.getState().npcs.npc_1).toBeDefined()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('backfills missing playerKnowledge arrays rather than yielding undefined', () => {
      store.set('local_dev_save', JSON.stringify({
        version: 4,
        worldTime: 10,
        playerKnowledge: { clues: [{ id: 'c1' }] }
      }))

      YouTubeSave.loadData()
      const pk = useGameState.getState().playerKnowledge
      expect(pk.clues).toHaveLength(1)
      expect(pk.discoveredSecrets).toEqual([])
      expect(pk.metNPCs).toEqual([])
    })
  })
})
