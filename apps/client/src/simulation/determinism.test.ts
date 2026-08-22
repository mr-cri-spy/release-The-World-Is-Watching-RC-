import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useGameState } from '../store/useGameState'
import { SimulationEngine } from './SimulationEngine'
import { ObservationSystem } from './ObservationSystem'
import { RelationshipSystem } from './RelationshipSystem'
import { EventBus } from './EventBus'
import { initialNPCs } from '../data/npcProfiles'
import { _resetLivePositions, publishNpcPosition } from './spatial'

/**
 * Same seed + same inputs must produce the same world. The spatial fix changed
 * *what* the geometry is (the old coordinates were wrong), but the simulation
 * must remain reproducible.
 */
function runSeeded(seed: number, opts: { livePositions?: boolean } = {}) {
  // mulberry32: stays inside 32-bit integer maths. A naive LCG using
  // `s * 1103515245` overflows 2^53 in JS, collapses to a fixed point, and
  // silently stops producing variation.
  let s = seed >>> 0
  const rand = () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const orig = Math.random
  Math.random = rand

  _resetLivePositions()
  useGameState.setState({
    worldTime: 0,
    npcs: {},
    stories: {},
    secrets: {},
    worldTruths: {},
    storySeeds: {},
    worldClues: [],
    isPaused: false,
    playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
  })
  SimulationEngine.initializeNPCs()
  ObservationSystem.initialize()
  RelationshipSystem.initialize()

  for (let minute = 0; minute < 480; minute++) {
    useGameState.setState({ worldTime: minute })

    if (opts.livePositions) {
      // Deterministic pseudo-physics: NPCs drift along fixed paths so the
      // position-sync path is exercised without a real physics engine.
      initialNPCs.forEach((p, i) => {
        publishNpcPosition(p.id, Math.sin((minute + i) / 40) * 12, 0, Math.cos((minute + i) / 40) * 12)
      })
    }

    SimulationEngine.tick()

    if (minute % 60 === 0) {
      const a = initialNPCs[Math.floor(rand() * initialNPCs.length)].id
      const b = initialNPCs[Math.floor(rand() * initialNPCs.length)].id
      if (a !== b) {
        EventBus.emit({
          id: `ev_${minute}`,
          type: 'NPC_TALKED',
          sourceActor: a,
          targetActors: [b],
          location: [0, 0, 0],
          importance: 0.6,
          emotionalWeight: 0.3,
          summary: `Conversation at ${minute}`,
          visibility: 'Nearby',
          visibilityRadius: 10
        })
      }
    }
  }

  Math.random = orig

  const state = useGameState.getState()
  return {
    worldTime: state.worldTime,
    npcs: Object.fromEntries(
      Object.entries(state.npcs).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, n]: [string, any]) => [id, {
        mood: n.mood,
        action: n.currentAction,
        position: n.position,
        memories: n.memories.length,
        rumours: n.rumours.length,
        beliefs: Object.keys(n.beliefs).length,
        relationships: Object.keys(n.relationships).sort()
      }])
    ),
    // Story ids embed Date.now() by design, so compare the stories themselves
    // rather than their wall-clock identifiers.
    stories: Object.values<any>(state.stories || {})
      .map(s => ({
        type: s.type,
        state: s.state,
        participants: [...(s.participants || [])].sort(),
        pressure: s.pressure
      }))
      .sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)
  }
}

describe('deterministic replay', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    _resetLivePositions()
  })

  it('produces identical worlds for the same seed (headless, no physics)', () => {
    const a = runSeeded(2024)
    const b = runSeeded(2024)
    expect(b).toEqual(a)
  })

  it('produces identical worlds for the same seed with position sync active', () => {
    const a = runSeeded(2024, { livePositions: true })
    const b = runSeeded(2024, { livePositions: true })
    expect(b).toEqual(a)
  })

  it('produces different worlds for different seeds', () => {
    const a = runSeeded(1)
    const b = runSeeded(999)
    expect(b).not.toEqual(a)
  })

  it('reflects live positions in the store when physics is publishing', () => {
    const withPhysics = runSeeded(2024, { livePositions: true })
    const headless = runSeeded(2024)

    // Positions must differ: one adopted the moving bodies, one kept seeds.
    const movedIds = Object.keys(withPhysics.npcs).filter(
      id => JSON.stringify(withPhysics.npcs[id].position) !== JSON.stringify(headless.npcs[id].position)
    )
    expect(movedIds.length).toBeGreaterThan(0)
  })
})
