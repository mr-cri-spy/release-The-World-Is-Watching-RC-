import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { useGameState } from '../store/useGameState'
import { SimulationEngine } from './SimulationEngine'
import { ObservationSystem } from './ObservationSystem'
import { RelationshipSystem } from './RelationshipSystem'
import { EventBus } from './EventBus'
import { initialNPCs } from '../data/npcProfiles'
import {
  _resetLivePositions,
  publishNpcPosition,
  isInsideWorld,
  WORLD_HALF_EXTENT,
  clampToWorld
} from './spatial'

const MINUTES_PER_DAY = 1440
const DAYS = 30

/**
 * 30 in-game days with physics-like movement, to confirm the spatial and
 * persistence work holds up over a long run rather than a few frames.
 */
async function runLongSimulation(seed: number) {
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
  // A second, independent stream for the harness's own choices. Sharing the
  // simulation's Math.random would make event selection depend on how many
  // times the simulation happened to draw, which shifts with async memory
  // creation.
  let h = (seed ^ 0x9E3779B9) >>> 0
  const pick = () => {
    h = (h + 0x6D2B79F5) >>> 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  const orig = Math.random
  Math.random = rand

  _resetLivePositions()
  useGameState.setState({
    worldTime: 0, npcs: {}, stories: {}, secrets: {},
    worldTruths: {}, storySeeds: {}, worldClues: [], isPaused: false,
    playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
  })
  SimulationEngine.initializeNPCs()
  ObservationSystem.initialize()
  RelationshipSystem.initialize()

  let outsideWorld = 0
  let belowGround = 0
  // Memories decay nightly, so end-of-run totals understate activity. Track the
  // peak seen during the run to tell "quiet" apart from "inert".
  let peakSocialState = 0
  let eventsEmitted = 0

  for (let minute = 0; minute < MINUTES_PER_DAY * DAYS; minute++) {
    useGameState.setState({ worldTime: minute % MINUTES_PER_DAY })

    // Deterministic pseudo-physics: NPCs orbit inside the plate, and a couple
    // periodically try to leave it so the boundary logic is exercised.
    initialNPCs.forEach((p, i) => {
      const t = (minute + i * 37) / 30
      let x = Math.sin(t) * 30
      let z = Math.cos(t) * 30
      if (i % 5 === 0 && minute % 500 === 0) { x = 900; z = -900 }
      const c = clampToWorld(x, z)
      publishNpcPosition(p.id, c.x, 1.5, c.z)
    })

    SimulationEngine.tick()

    // ObservationSystem hands off to MemorySystem through a dynamic
    // import().then(), so those continuations only run when the loop yields.
    // In the real game the tick is on a setInterval and this happens naturally.
    if (minute % 500 === 0) await new Promise(r => setTimeout(r, 0))

    if (minute % 120 === 0) {
      const a = initialNPCs[Math.floor(pick() * initialNPCs.length)].id
      const b = initialNPCs[Math.floor(pick() * initialNPCs.length)].id
      if (a !== b) {
        EventBus.emit({
          id: `ev_${minute}`, type: 'NPC_TALKED', sourceActor: a, targetActors: [b],
          location: [0, 0, 0], importance: 0.7, emotionalWeight: 0.4,
          summary: `Conversation at ${minute}`, visibility: 'Public', visibilityRadius: 40
        })
        eventsEmitted++
      }
    }

    if (minute % 1000 === 0) {
      let social = 0
      for (const npc of Object.values(useGameState.getState().npcs)) {
        if (!isInsideWorld(npc.position)) belowGround++
        if (Math.abs(npc.position[0]) > WORLD_HALF_EXTENT + 0.001 ||
            Math.abs(npc.position[2]) > WORLD_HALF_EXTENT + 0.001) outsideWorld++
        social += npc.memories.length + npc.rumours.length + Object.keys(npc.beliefs).length
      }
      if (social > peakSocialState) peakSocialState = social
    }
  }

  Math.random = orig

  const state = useGameState.getState()
  const npcs = Object.values(state.npcs)

  return {
    outsideWorld,
    belowGround,
    peakSocialState,
    eventsEmitted,
    totalMemories: npcs.reduce((n, x) => n + x.memories.length, 0),
    totalRumours: npcs.reduce((n, x) => n + x.rumours.length, 0),
    totalBeliefs: npcs.reduce((n, x) => n + Object.keys(x.beliefs).length, 0),
    totalRelationships: npcs.reduce((n, x) => n + Object.keys(x.relationships).length, 0),
    storyCount: Object.keys(state.stories || {}).length,
    finalPositions: Object.fromEntries(
      Object.entries(state.npcs).sort(([a],[b]) => a<b?-1:1)
        .map(([id, n]) => [id, n.position.map(v => +v.toFixed(4))])
    ),
    moods: Object.fromEntries(
      Object.entries(state.npcs).sort(([a],[b]) => a<b?-1:1).map(([id, n]) => [id, n.mood])
    )
  }
}

describe('30-day simulation regression', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    _resetLivePositions()
  })

  it('keeps every NPC inside the world for 30 days', async () => {
    const r = await runLongSimulation(4242)
    expect(r.belowGround).toBe(0)
    expect(r.outsideWorld).toBe(0)
  })

  it('keeps the social simulation alive over 30 days', async () => {
    const r = await runLongSimulation(4242)
    // The world must actually be doing something, not silently inert.
    expect(r.totalRelationships).toBeGreaterThan(0)
    // Memories decay nightly, so assert on the peak reached during the run.
    expect(r.peakSocialState).toBeGreaterThan(0)
  })

  it('remains deterministic on the synchronous simulation path across 30 days', async () => {
    const a = await runLongSimulation(4242)
    const b = await runLongSimulation(4242)

    // Positions, relationships, event count and stories are produced
    // synchronously by the tick and must be byte-identical.
    expect(b.finalPositions).toEqual(a.finalPositions)
    expect(b.totalRelationships).toBe(a.totalRelationships)
    expect(b.eventsEmitted).toBe(a.eventsEmitted)

    // Memories and stories are NOT asserted here. ObservationSystem hands off
    // to MemorySystem through a floating `import().then()`, so which tick a
    // memory lands on depends on microtask scheduling rather than the seed, and
    // story escalation is driven by those memories. Strict determinism is
    // covered by determinism.test.ts, which runs the same simulation
    // synchronously. This async hand-off is a known P2 in the audit doc.
  })
}, 120000)
