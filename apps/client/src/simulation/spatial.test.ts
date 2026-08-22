import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import {
  clusterByProximity,
  distanceXZ,
  SOCIAL_RADIUS,
  publishNpcPosition,
  getLiveNpcPosition,
  clearNpcPosition,
  _resetLivePositions,
  isInsideWorld,
  NPC_SPAWN_Y,
  clampToWorld,
  WORLD_HALF_EXTENT,
  Vec3
} from './spatial'
import { SocialPropagation } from './SocialPropagation'
import { SimulationEngine } from './SimulationEngine'
import { useGameState } from '../store/useGameState'

describe('spatial helpers', () => {
  beforeEach(() => _resetLivePositions())

  it('treats positions below the world floor as invalid', () => {
    expect(isInsideWorld([0, 1.2, 0])).toBe(true)
    expect(isInsideWorld([0, 0, 0])).toBe(true)
    expect(isInsideWorld([0, -10434, 0])).toBe(false)
    expect(isInsideWorld([0, NaN, 0])).toBe(false)
  })

  it('spawns NPCs clear of the ground surface', () => {
    // Ground top is y = 0 and the capsule half-extent is 1.2, so anything at or
    // below 1.2 starts embedded in the floor.
    expect(NPC_SPAWN_Y).toBeGreaterThan(1.2)
  })

  describe('world boundary', () => {
    it('leaves positions inside the world untouched', () => {
      expect(clampToWorld(0, 0)).toEqual({ x: 0, z: 0 })
      expect(clampToWorld(12.5, -30)).toEqual({ x: 12.5, z: -30 })
    })

    it('clamps positions beyond each edge', () => {
      expect(clampToWorld(999, 0).x).toBe(WORLD_HALF_EXTENT)
      expect(clampToWorld(-999, 0).x).toBe(-WORLD_HALF_EXTENT)
      expect(clampToWorld(0, 999).z).toBe(WORLD_HALF_EXTENT)
      expect(clampToWorld(0, -999).z).toBe(-WORLD_HALF_EXTENT)
    })

    it('clamps both axes at a corner', () => {
      expect(clampToWorld(500, -500)).toEqual({ x: WORLD_HALF_EXTENT, z: -WORLD_HALF_EXTENT })
    })

    it('keeps the player capsule fully on the 100x100 plate', () => {
      // Ground spans -50..50; the player capsule radius is 0.5.
      expect(WORLD_HALF_EXTENT).toBeLessThanOrEqual(50 - 0.5)
    })

    it('is idempotent, so repeated frames cannot drift or jitter', () => {
      const once = clampToWorld(120, -120)
      const twice = clampToWorld(once.x, once.z)
      expect(twice).toEqual(once)
    })

    it('never produces NaN', () => {
      const r = clampToWorld(NaN, NaN)
      expect(Number.isNaN(r.x)).toBe(false)
      expect(Number.isNaN(r.z)).toBe(false)
    })
  })

  it('measures distance on the XZ plane, ignoring height', () => {
    expect(distanceXZ([0, 0, 0], [3, 0, 4])).toBe(5)
    expect(distanceXZ([0, 0, 0], [3, 999, 4])).toBe(5)
  })

  describe('clusterByProximity', () => {
    it('groups NPCs that are near each other', () => {
      const clusters = clusterByProximity([
        { id: 'a', position: [0, 0, 0] },
        { id: 'b', position: [2, 0, 0] }
      ], SOCIAL_RADIUS)

      expect(clusters).toHaveLength(1)
      expect(clusters[0].sort()).toEqual(['a', 'b'])
    })

    it('separates NPCs that are far apart', () => {
      const clusters = clusterByProximity([
        { id: 'a', position: [0, 0, 0] },
        { id: 'b', position: [40, 0, 40] }
      ], SOCIAL_RADIUS)

      expect(clusters).toHaveLength(2)
    })

    it('does NOT require exact coordinate equality', () => {
      // The previous implementation keyed on `${x},${y},${z}`. Physics floats
      // never match exactly, so this case used to produce two lonely groups.
      const clusters = clusterByProximity([
        { id: 'a', position: [10.000001, 0, 10.000001] },
        { id: 'b', position: [10.000002, 0, 10.000002] }
      ], SOCIAL_RADIUS)

      expect(clusters).toHaveLength(1)
      expect(clusters[0]).toHaveLength(2)
    })

    it('respects the radius boundary', () => {
      const inside = clusterByProximity([
        { id: 'a', position: [0, 0, 0] },
        { id: 'b', position: [SOCIAL_RADIUS - 0.01, 0, 0] }
      ], SOCIAL_RADIUS)
      const outside = clusterByProximity([
        { id: 'a', position: [0, 0, 0] },
        { id: 'b', position: [SOCIAL_RADIUS + 0.01, 0, 0] }
      ], SOCIAL_RADIUS)

      expect(inside).toHaveLength(1)
      expect(outside).toHaveLength(2)
    })

    it('is deterministic regardless of input order', () => {
      const entries: Array<{ id: string; position: Vec3 }> = [
        { id: 'c', position: [0, 0, 0] },
        { id: 'a', position: [1, 0, 1] },
        { id: 'd', position: [30, 0, 30] },
        { id: 'b', position: [2, 0, 2] }
      ]
      const forward = clusterByProximity(entries, SOCIAL_RADIUS)
      const reversed = clusterByProximity([...entries].reverse(), SOCIAL_RADIUS)

      expect(forward).toEqual(reversed)
    })

    it('does not put everyone in one group', () => {
      const clusters = clusterByProximity([
        { id: 'a', position: [0, 0, 0] },
        { id: 'b', position: [1, 0, 0] },
        { id: 'c', position: [50, 0, 50] },
        { id: 'd', position: [51, 0, 50] }
      ], SOCIAL_RADIUS)

      expect(clusters).toHaveLength(2)
      expect(clusters.map(c => c.length).sort()).toEqual([2, 2])
    })
  })

  describe('live position registry', () => {
    it('publishes and reads back a position', () => {
      publishNpcPosition('npc_1', 1, 2, 3)
      expect(getLiveNpcPosition('npc_1')).toEqual([1, 2, 3])
    })

    it('clears on unmount', () => {
      publishNpcPosition('npc_1', 1, 2, 3)
      clearNpcPosition('npc_1')
      expect(getLiveNpcPosition('npc_1')).toBeUndefined()
    })

    it('reports nothing when physics is not running', () => {
      expect(getLiveNpcPosition('npc_1')).toBeUndefined()
    })
  })
})

describe('SimulationEngine position sync', () => {
  beforeEach(() => {
    _resetLivePositions()
    useGameState.setState({ worldTime: 0, npcs: {}, isPaused: false })
    SimulationEngine.initializeNPCs()
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => vi.restoreAllMocks())

  it('adopts the live physics position into the store', () => {
    const before = useGameState.getState().npcs['npc_1'].position
    expect(before).toEqual([0, 0, 20]) // seeded home

    publishNpcPosition('npc_1', 12.5, 0, -7.25)
    useGameState.setState({ worldTime: 1 })
    SimulationEngine.tick()

    expect(useGameState.getState().npcs['npc_1'].position).toEqual([12.5, 0, -7.25])
  })

  it('ignores a body that has fallen out of the world', () => {
    const before = useGameState.getState().npcs['npc_1'].position

    // Half the cast used to tunnel through the ground and fall to y ~ -10000.
    publishNpcPosition('npc_1', 5, -10434.14, 5)
    useGameState.setState({ worldTime: 1 })
    SimulationEngine.tick()

    expect(useGameState.getState().npcs['npc_1'].position).toEqual(before)
  })

  it('leaves stored positions alone when physics is not running', () => {
    const before = useGameState.getState().npcs['npc_1'].position
    useGameState.setState({ worldTime: 1 })
    SimulationEngine.tick()

    // Headless runs must stay reproducible.
    expect(useGameState.getState().npcs['npc_1'].position).toEqual(before)
  })
})

describe('SocialPropagation uses proximity, not coordinate equality', () => {
  function seedPair(posA: Vec3, posB: Vec3) {
    const rumour = {
      id: 'rum_1',
      originEventId: 'ev_1',
      subject: 'npc_3',
      claims: 'helped someone',
      confidence: 0.9,
      emotionalIntensity: 0.5,
      currentHolderId: 'npc_1',
      truthProbability: 0.8,
      importance: 0.7,
      spreadCount: 0,
      sourceChain: ['npc_1']
    }

    const base = {
      needs: { hunger: 0, energy: 0, social: 0, fun: 0, comfort: 0 },
      mood: 'calm',
      beliefs: {},
      memories: [],
      playerReputation: {},
      currentAction: 'Socialize',
      destination: null
    }

    useGameState.setState({
      npcs: {
        npc_1: { ...base, id: 'npc_1', position: posA, rumours: [rumour], relationships: {} } as any,
        npc_2: { ...base, id: 'npc_2', position: posB, rumours: [], relationships: { npc_1: { trust: 0.9, friendship: 0.5 } } } as any
      }
    })
  }

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('spreads a rumour between NPCs standing near each other', () => {
    seedPair([10, 0, 10], [11.5, 0, 10.5])
    SocialPropagation.tick()

    expect(useGameState.getState().npcs['npc_2'].rumours.length).toBe(1)
  })

  it('spreads between NPCs at nearly-but-not-exactly identical coordinates', () => {
    // This is the case the old exact-string grouping silently dropped.
    seedPair([10.000001, 0, 10.000001], [10.000002, 0, 10.000002])
    SocialPropagation.tick()

    expect(useGameState.getState().npcs['npc_2'].rumours.length).toBe(1)
  })

  it('does not spread across the whole map', () => {
    seedPair([0, 0, 0], [45, 0, 45])
    SocialPropagation.tick()

    expect(useGameState.getState().npcs['npc_2'].rumours.length).toBe(0)
  })

  it('is deterministic for identical inputs', () => {
    const run = () => {
      seedPair([10, 0, 10], [11, 0, 10])
      SocialPropagation.tick()
      return useGameState.getState().npcs['npc_2'].rumours.length
    }
    expect(run()).toBe(run())
  })
})
