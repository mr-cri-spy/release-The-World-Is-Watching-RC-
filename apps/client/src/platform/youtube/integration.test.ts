import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { SaveCoordinator } from './saveCoordinator'
import { AudioSystem } from '../AudioSystem'
import { useGameState } from '../../store/useGameState'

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

function freshWorld() {
  useGameState.setState({
    worldTime: 480,
    npcs: {},
    stories: {},
    secrets: {},
    worldTruths: {},
    storySeeds: {},
    worldClues: [],
    isPaused: false,
    platformPaused: false,
    playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
  })
}

const settle = async (ms = 2000) => { await vi.advanceTimersByTimeAsync(ms) }

describe('T1 — save on material progress', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    store.clear()
    installBrowserStubs()
    delete (globalThis as any).window.ytgame
    vi.spyOn(console, 'log').mockImplementation(() => {})
    SaveCoordinator._reset()
    freshWorld()
  })

  afterEach(() => {
    SaveCoordinator._reset()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('does not save before loadData has resolved', async () => {
    // Coordinator not started == load not finished.
    useGameState.setState(s => ({
      playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] }
    }))
    await settle()

    expect(SaveCoordinator.isArmed()).toBe(false)
    expect(SaveCoordinator._stats().saveCount).toBe(0)
    expect(store.get('local_dev_save')).toBeUndefined()
  })

  it('saves when the player meets an NPC', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({
      playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] }
    }))
    await settle()

    expect(SaveCoordinator._stats().saveCount).toBe(1)
    expect(store.get('local_dev_save')).toBeTruthy()
  })

  it('saves when a clue is discovered', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({
      playerKnowledge: {
        ...s.playerKnowledge,
        clues: [{ id: 'c1', summary: 'A ledger', source: 'Physical Evidence' } as any]
      }
    }))
    await settle()

    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('saves when a secret is discovered', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({
      playerKnowledge: { ...s.playerKnowledge, discoveredSecrets: ['secret_1'] }
    }))
    await settle()

    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('saves when a dialogue choice moves the player relationship', async () => {
    useGameState.setState({
      npcs: { npc_1: { id: 'npc_1', relationships: {}, memories: [], rumours: [], beliefs: {} } as any }
    })
    SaveCoordinator.start()

    useGameState.setState(s => ({
      npcs: {
        ...s.npcs,
        npc_1: {
          ...s.npcs.npc_1,
          relationships: { player: { targetId: 'player', trust: 0.5, friendship: 0.5, respect: 0 } }
        } as any
      }
    }))
    await settle()

    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('does not save for no-op state changes', async () => {
    SaveCoordinator.start()
    // World time ticking is not material progress.
    for (let i = 0; i < 20; i++) useGameState.setState({ worldTime: 480 + i })
    await settle()

    expect(SaveCoordinator._stats().saveCount).toBe(0)
    // Rejected at scheduling time, before any timer is armed.
    expect(SaveCoordinator._stats().ignoredCount).toBeGreaterThan(0)
  })

  it('coalesces a burst of related changes into one save', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] } }))
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1', 'npc_2'] } }))
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, discoveredSecrets: ['s1'] } }))
    await settle()

    // One debounced write, not three.
    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('does not write again when progress has not moved', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] } }))
    await settle()
    expect(SaveCoordinator._stats().saveCount).toBe(1)

    // Re-setting identical progress must not produce a second write.
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] } }))
    await settle()
    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('saveNow bypasses the debounce for the pause window', async () => {
    SaveCoordinator.start()
    useGameState.setState(s => ({ playerKnowledge: { ...s.playerKnowledge, metNPCs: ['npc_1'] } }))

    SaveCoordinator.saveNow('pause')
    expect(SaveCoordinator._stats().saveCount).toBe(1)
  })

  it('saveNow is refused before load completes', () => {
    expect(SaveCoordinator.saveNow('pause')).toBe(false)
    expect(SaveCoordinator._stats().saveCount).toBe(0)
  })

  it('does not install a periodic write loop', async () => {
    SaveCoordinator.start()
    await settle(60_000)
    expect(SaveCoordinator._stats().saveCount).toBe(0)
  })
})

describe('T2 — YouTube audio settings', () => {
  let resumed = 0
  let suspended = 0

  beforeEach(() => {
    resumed = 0
    suspended = 0
    AudioSystem.youtubeAudioEnabled = true
    AudioSystem.paused = false
    AudioSystem.masterGain = { gain: { value: 0.3 } } as any
    AudioSystem.ctx = {
      state: 'running',
      resume: () => { resumed++; (AudioSystem.ctx as any).state = 'running'; return Promise.resolve() },
      suspend: () => { suspended++; (AudioSystem.ctx as any).state = 'suspended'; return Promise.resolve() }
    } as any
  })

  afterEach(() => {
    AudioSystem.ctx = null
    AudioSystem.masterGain = null
  })

  it('plays when YouTube audio is enabled and not paused', () => {
    AudioSystem.setYouTubeAudioEnabled(true)
    expect(AudioSystem.shouldPlay()).toBe(true)
    expect(AudioSystem.masterGain!.gain.value).toBe(0.3)
  })

  it('silences everything when YouTube audio is disabled', () => {
    AudioSystem.setYouTubeAudioEnabled(false)

    expect(AudioSystem.shouldPlay()).toBe(false)
    expect(AudioSystem.masterGain!.gain.value).toBe(0)
    expect(suspended).toBe(1)
  })

  it('suppresses one-shot sounds while muted', () => {
    AudioSystem.setYouTubeAudioEnabled(false)
    const before = suspended

    // These must return early rather than build an oscillator.
    AudioSystem.playFootstep()
    AudioSystem.playUIClick()

    expect(suspended).toBe(before)
  })

  it('resumes when YouTube audio is re-enabled', () => {
    AudioSystem.setYouTubeAudioEnabled(false)
    AudioSystem.setYouTubeAudioEnabled(true)

    expect(AudioSystem.shouldPlay()).toBe(true)
    expect(AudioSystem.masterGain!.gain.value).toBe(0.3)
    expect(resumed).toBe(1)
  })

  it('survives repeated toggling and stays consistent', () => {
    for (let i = 0; i < 5; i++) {
      AudioSystem.setYouTubeAudioEnabled(false)
      expect(AudioSystem.shouldPlay()).toBe(false)
      AudioSystem.setYouTubeAudioEnabled(true)
      expect(AudioSystem.shouldPlay()).toBe(true)
    }
    expect(suspended).toBe(5)
    expect(resumed).toBe(5)
  })

  it('stays muted on resume if YouTube audio is still disabled', () => {
    AudioSystem.setYouTubeAudioEnabled(false)
    AudioSystem.setPaused(true)
    AudioSystem.setPaused(false)

    // Un-pausing must not override YouTube's mute.
    expect(AudioSystem.shouldPlay()).toBe(false)
    expect(AudioSystem.masterGain!.gain.value).toBe(0)
  })

  it('is idempotent — re-applying the same state does not thrash the context', () => {
    AudioSystem.setYouTubeAudioEnabled(false)
    const s1 = suspended
    AudioSystem.setYouTubeAudioEnabled(false)
    expect(suspended).toBe(s1)
  })

  it('does not throw when the audio context is absent', () => {
    AudioSystem.ctx = null
    AudioSystem.masterGain = null
    expect(() => AudioSystem.setYouTubeAudioEnabled(false)).not.toThrow()
    expect(() => AudioSystem.setPaused(true)).not.toThrow()
  })
})

describe('T3 — platform pause state', () => {
  beforeEach(() => freshWorld())

  it('platformPaused is separate from the debug isPaused toggle', () => {
    useGameState.getState().setPaused(true)
    expect(useGameState.getState().platformPaused).toBe(false)

    useGameState.getState().setPlatformPaused(true)
    expect(useGameState.getState().platformPaused).toBe(true)
  })

  it('resumes only when explicitly cleared', () => {
    useGameState.getState().setPlatformPaused(true)
    expect(useGameState.getState().platformPaused).toBe(true)

    useGameState.getState().setPlatformPaused(false)
    expect(useGameState.getState().platformPaused).toBe(false)
  })
})
