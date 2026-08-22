import { describe, it, expect, beforeEach } from 'vitest'
import { InteractionRegistry } from './interactionRegistry'
import { useGameState } from '../../store/useGameState'

describe('InteractionRegistry', () => {
  beforeEach(() => {
    InteractionRegistry._reset()
    useGameState.setState({ isPaused: false, activeDialogue: null })
  })

  it('returns false when nothing is in range', () => {
    expect(InteractionRegistry.trigger()).toBe(false)
  })

  it('fires the registered interactable exactly once per trigger', () => {
    let calls = 0
    InteractionRegistry.set(Symbol('a'), 2, () => { calls++ })

    expect(InteractionRegistry.trigger()).toBe(true)
    expect(calls).toBe(1)
  })

  it('fires the nearest candidate when several are in range', () => {
    const fired: string[] = []
    InteractionRegistry.set(Symbol('far'), 2.9, () => fired.push('far'))
    InteractionRegistry.set(Symbol('near'), 0.4, () => fired.push('near'))
    InteractionRegistry.set(Symbol('mid'), 1.5, () => fired.push('mid'))

    InteractionRegistry.trigger()
    expect(fired).toEqual(['near'])
  })

  it('updates distance for the same key rather than duplicating it', () => {
    const key = Symbol('npc')
    InteractionRegistry.set(key, 2.5, () => {})
    InteractionRegistry.set(key, 1.0, () => {})

    expect(InteractionRegistry._size()).toBe(1)
    expect(InteractionRegistry.getNearest()?.distance).toBe(1.0)
  })

  it('does not fire once the interactable has left range', () => {
    const key = Symbol('npc')
    let calls = 0
    InteractionRegistry.set(key, 1, () => { calls++ })
    InteractionRegistry.clear(key)

    expect(InteractionRegistry.trigger()).toBe(false)
    expect(calls).toBe(0)
  })

  it('is suppressed while a dialogue is already open, so presses cannot stack', () => {
    let calls = 0
    InteractionRegistry.set(Symbol('npc'), 1, () => { calls++ })

    useGameState.setState({
      activeDialogue: { npcId: 'n1', npcName: 'Test', text: 'hi', options: [] } as any
    })

    expect(InteractionRegistry.trigger()).toBe(false)
    expect(calls).toBe(0)
  })

  it('is suppressed while paused', () => {
    let calls = 0
    InteractionRegistry.set(Symbol('npc'), 1, () => { calls++ })
    useGameState.setState({ isPaused: true })

    expect(InteractionRegistry.trigger()).toBe(false)
    expect(calls).toBe(0)
  })

  it('survives rapid repeated triggers without stacking dialogue', () => {
    let opened = 0
    InteractionRegistry.set(Symbol('npc'), 1, () => {
      opened++
      // Mimic DialogueSystem opening a dialogue.
      useGameState.setState({
        activeDialogue: { npcId: 'n1', npcName: 'Test', text: 'hi', options: [] } as any
      })
    })

    for (let i = 0; i < 10; i++) InteractionRegistry.trigger()

    expect(opened).toBe(1)
  })
})
