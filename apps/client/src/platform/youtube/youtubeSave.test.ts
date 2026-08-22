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

  // Reset the whole world, not just part of it: stories/secrets accumulate
  // across tests otherwise, and the save grows until it trips the size guard.
  useGameState.setState({
    worldTime: 0,
    npcs: {},
    stories: {},
    secrets: {},
    worldTruths: {},
    storySeeds: {},
    worldClues: [],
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
    // No test may inherit a previous test's SDK mock.
    delete (globalThis as any).window.ytgame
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

      await YouTubeSave.saveData()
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
      await YouTubeSave.saveData()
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
      await YouTubeSave.saveData()
      const parsed = JSON.parse(store.get('local_dev_save')!)

      expect(parsed.version).toBe(5)
      expect(parsed).toHaveProperty('worldTime')
      expect(parsed).toHaveProperty('playerKnowledge.clues')
      expect(parsed).toHaveProperty('playerKnowledge.discoveredSecrets')
      expect(parsed).toHaveProperty('playerKnowledge.metNPCs')

      const npc = Object.values<any>(parsed.npcs)[0]
      for (const field of ['needs', 'mood', 'relationships', 'memories', 'beliefs', 'rumours', 'playerReputation']) {
        expect(npc).toHaveProperty(field)
      }
    })

    it('persists NPC execution state so a resumed world is not inert', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      await YouTubeSave.saveData()
      const npc = Object.values<any>(JSON.parse(store.get('local_dev_save')!).npcs)[0]

      expect(npc.id).toBeTruthy()
      expect(npc.currentAction).toBeTruthy()
      expect(npc.position).toHaveLength(3)
      expect(npc).toHaveProperty('destination')
    })

    it('persists undiscovered world clues and world facts', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      useGameState.setState({
        worldClues: [{ id: 'wc_1', position: [1, 2, 3], secretId: 's1', description: 'A ledger' }]
      })
      await YouTubeSave.saveData()
      const parsed = JSON.parse(store.get('local_dev_save')!)

      expect(parsed.worldClues).toHaveLength(1)
      expect(parsed.worldClues[0].id).toBe('wc_1')
      expect(parsed).toHaveProperty('worldTruths')
      expect(parsed).toHaveProperty('storySeeds')
    })
  })

  describe('migrations', () => {
    it('migrates v3 to v5 including metNPCs', async () => {
      store.set('local_dev_save', JSON.stringify({
        version: 3,
        worldTime: 500,
        npcs: { npc_1: { needs: {}, mood: 'calm', relationships: {}, memories: [], beliefs: {}, rumours: [], playerReputation: {} } }
      }))

      await YouTubeSave.loadData()
      const pk = useGameState.getState().playerKnowledge

      // NPC.tsx spreads metNPCs on first meeting; a migrated save without it threw.
      expect(pk.metNPCs).toEqual([])
      expect(pk.clues).toEqual([])
      expect(pk.discoveredSecrets).toEqual([])
      expect(useGameState.getState().worldTime).toBe(500)
    })

    it('migrates v1 through to v5', async () => {
      store.set('local_dev_save', JSON.stringify({
        version: 1,
        worldTime: 120,
        npcs: { npc_1: { needs: {}, mood: 'calm', memories: [] } }
      }))

      await YouTubeSave.loadData()
      expect(useGameState.getState().worldTime).toBe(120)
      expect(useGameState.getState().playerKnowledge.metNPCs).toEqual([])
    })

    it('migrates v2 through to v5', async () => {
      store.set('local_dev_save', JSON.stringify({
        version: 2,
        worldTime: 300,
        npcs: { npc_1: { needs: {}, mood: 'calm', relationships: {}, memories: [] } }
      }))

      await YouTubeSave.loadData()
      expect(useGameState.getState().worldTime).toBe(300)
      expect(useGameState.getState().playerKnowledge.metNPCs).toEqual([])
    })
  })

  describe('failure safety', () => {
    const worldTimeBefore = 777

    beforeEach(() => {
      useGameState.setState({ worldTime: worldTimeBefore })
    })

    it('survives a missing save without touching state', async () => {
      store.clear()
      await expect(YouTubeSave.loadData()).resolves.not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives an empty save', async () => {
      store.set('local_dev_save', '')
      await expect(YouTubeSave.loadData()).resolves.not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives corrupt JSON', async () => {
      store.set('local_dev_save', '{not valid json')
      await expect(YouTubeSave.loadData()).resolves.not.toThrow()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives an unknown future schema version', async () => {
      store.set('local_dev_save', JSON.stringify({ version: 99, worldTime: 5 }))
      await expect(YouTubeSave.loadData()).resolves.not.toThrow()
      // Refuses to apply an unrecognised schema.
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('survives partial state without destroying the live world', async () => {
      // A truncated v4 save used to write `npcs: undefined` into the store,
      // which crashed the simulation on its next tick.
      useGameState.setState({ npcs: { npc_1: { id: 'npc_1' } as any } })
      store.set('local_dev_save', JSON.stringify({ version: 4 }))

      await expect(YouTubeSave.loadData()).resolves.not.toThrow()
      expect(useGameState.getState().npcs).toBeDefined()
      expect(useGameState.getState().npcs.npc_1).toBeDefined()
      expect(useGameState.getState().worldTime).toBe(worldTimeBefore)
    })

    it('backfills missing playerKnowledge arrays rather than yielding undefined', async () => {
      store.set('local_dev_save', JSON.stringify({
        version: 4,
        worldTime: 10,
        playerKnowledge: { clues: [{ id: 'c1' }] }
      }))

      await YouTubeSave.loadData()
      const pk = useGameState.getState().playerKnowledge
      expect(pk.clues).toHaveLength(1)
      expect(pk.discoveredSecrets).toEqual([])
      expect(pk.metNPCs).toEqual([])
    })
  })

  describe('against a Promise-based SDK mock (matches the real platform)', () => {
    function installSdk(opts: { stored?: string | null; rejectLoad?: boolean; rejectSave?: boolean } = {}) {
      let stored = opts.stored ?? null
      const g = globalThis as any
      g.window.ytgame = {
        game: {
          firstFrameReady: () => {},
          gameReady: () => {},
          saveData: (data: string) => {
            if (opts.rejectSave) return Promise.reject(new Error('SdkError'))
            stored = data
            return Promise.resolve()
          },
          loadData: () => {
            if (opts.rejectLoad) return Promise.reject(new Error('SdkError'))
            return Promise.resolve(stored as string)
          }
        },
        system: { onPause: () => {}, onResume: () => {}, isLowEndDevice: () => false }
      }
      return { read: () => stored }
    }

    afterEach(() => { delete (globalThis as any).window.ytgame })

    it('saves through the async SDK', async () => {
      const sdk = installSdk()
      buildRealisticWorld()
      await flushPendingSimulation()

      await expect(YouTubeSave.saveData()).resolves.toBe(true)
      expect(sdk.read()).toBeTruthy()
      expect(JSON.parse(sdk.read()!).version).toBe(5)
      // The local fallback must not have been used.
      expect(store.get('local_dev_save')).toBeUndefined()
    })

    it('awaits loadData rather than JSON.parsing a Promise', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      useGameState.setState({ worldTime: 999 })
      installSdk()
      await YouTubeSave.saveData()

      const saved = JSON.stringify({ ...JSON.parse((globalThis as any).window.ytgame.game.loadData ? '{}' : '{}') })
      void saved

      useGameState.setState({ worldTime: 0 })
      await expect(YouTubeSave.loadData()).resolves.toBe(true)
      expect(useGameState.getState().worldTime).toBe(999)
    })

    it('survives a rejected loadData without crashing', async () => {
      installSdk({ rejectLoad: true })
      useGameState.setState({ worldTime: 4242 })

      await expect(YouTubeSave.loadData()).resolves.toBe(false)
      expect(useGameState.getState().worldTime).toBe(4242)
    })

    it('survives a rejected saveData without crashing', async () => {
      installSdk({ rejectSave: true })
      buildRealisticWorld()
      await flushPendingSimulation()

      await expect(YouTubeSave.saveData()).resolves.toBe(false)
    })

    it('treats malformed SDK data as no save', async () => {
      installSdk({ stored: 'not json at all' })
      useGameState.setState({ worldTime: 313 })

      await expect(YouTubeSave.loadData()).resolves.toBe(false)
      expect(useGameState.getState().worldTime).toBe(313)
    })

    it('treats an absent save as a fresh world', async () => {
      installSdk({ stored: null })
      useGameState.setState({ worldTime: 77 })

      await expect(YouTubeSave.loadData()).resolves.toBe(false)
      expect(useGameState.getState().worldTime).toBe(77)
    })
  })

  describe('full round trip: realistic world survives a reload', () => {
    it('restores time, relationships, memories, rumours, beliefs, stories, clues and met NPCs', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()

      // Player-side progress on top of the simulated day.
      useGameState.setState({
        worldTime: 1234,
        playerKnowledge: {
          clues: [{
            id: 'clue_a', source: 'Physical Evidence', reliability: 'High' as const,
            visibility: 'Private' as const, relatedEntities: ['secret_1'],
            timestamp: 600, summary: 'A discarded ledger'
          }],
          discoveredSecrets: ['secret_1'],
          metNPCs: ['npc_1', 'npc_2']
        },
        worldClues: [{ id: 'wc_9', position: [3, 0, 4], secretId: 's9', description: 'Torn note' }]
      })

      const before = useGameState.getState()
      const expected = {
        worldTime: before.worldTime,
        npcIds: Object.keys(before.npcs).sort(),
        relationships: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, Object.keys(n.relationships).length])),
        memories: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, n.memories.length])),
        beliefs: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, Object.keys(n.beliefs).length])),
        moods: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, n.mood])),
        actions: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, n.currentAction])),
        positions: Object.fromEntries(Object.entries(before.npcs).map(([id, n]: [string, any]) => [id, n.position])),
        storyCount: Object.keys(before.stories || {}).length,
        clues: before.playerKnowledge.clues.length,
        secrets: [...before.playerKnowledge.discoveredSecrets],
        met: [...before.playerKnowledge.metNPCs],
        worldClues: before.worldClues.length
      }

      await YouTubeSave.saveData()

      // Simulate a reload: wipe the world entirely.
      useGameState.setState({
        worldTime: 0, npcs: {}, stories: {}, secrets: {},
        playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] },
        worldClues: [], worldTruths: {}, storySeeds: {}
      })

      await expect(YouTubeSave.loadData()).resolves.toBe(true)
      const after = useGameState.getState()

      expect(after.worldTime).toBe(expected.worldTime)
      expect(Object.keys(after.npcs).sort()).toEqual(expected.npcIds)
      expect(after.playerKnowledge.clues).toHaveLength(expected.clues)
      expect(after.playerKnowledge.discoveredSecrets).toEqual(expected.secrets)
      expect(after.playerKnowledge.metNPCs).toEqual(expected.met)
      expect(after.worldClues).toHaveLength(expected.worldClues)
      expect(Object.keys(after.stories || {})).toHaveLength(expected.storyCount)

      for (const [id, npc] of Object.entries<any>(after.npcs)) {
        expect(Object.keys(npc.relationships).length).toBe(expected.relationships[id])
        expect(npc.memories.length).toBe(expected.memories[id])
        expect(Object.keys(npc.beliefs).length).toBe(expected.beliefs[id])
        expect(npc.mood).toBe(expected.moods[id])
        expect(npc.currentAction).toBe(expected.actions[id])
        expect(npc.position).toEqual(expected.positions[id])
      }
    })

    it('caps rumours on the way out, so a reloaded world keeps at most 10 per NPC', async () => {
      buildRealisticWorld()
      await flushPendingSimulation()
      await YouTubeSave.saveData()
      useGameState.setState({ npcs: {} })
      await YouTubeSave.loadData()

      for (const npc of Object.values<any>(useGameState.getState().npcs)) {
        expect(npc.rumours.length).toBeLessThanOrEqual(10)
      }
    })
  })

})
