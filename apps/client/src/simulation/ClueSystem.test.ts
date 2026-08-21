import { describe, it, expect, beforeEach } from 'vitest'
import { ClueSystem } from './ClueSystem'
import { useGameState } from '../store/useGameState'

describe('ClueSystem', () => {
  beforeEach(() => {
    useGameState.setState({
      worldTime: 8 * 60,
      playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
    })
  })

  it('records a clue in playerKnowledge.clues, which is what the Journal renders', () => {
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])

    const clues = useGameState.getState().playerKnowledge.clues
    expect(clues).toHaveLength(1)
    expect(clues[0].summary).toBe('A discarded ledger')
  })

  it('populates every field the Journal reads', () => {
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])

    const clue = useGameState.getState().playerKnowledge.clues[0]
    // PlayerLogUI renders id, summary, source, reliability and timestamp.
    expect(clue.id).toBeTruthy()
    expect(clue.summary).toBe('A discarded ledger')
    expect(clue.source).toBe('Physical Evidence')
    expect(clue.reliability).toBe('High')
    expect(clue.timestamp).toBe(8 * 60)
    expect(clue.relatedEntities).toEqual(['secret_1'])
  })

  it('does not duplicate a clue when the same discovery fires twice', () => {
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])

    expect(useGameState.getState().playerKnowledge.clues).toHaveLength(1)
  })

  it('keeps distinct discoveries separate', () => {
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])
    ClueSystem.addClue('Maya', undefined, 'Maya mentioned a late-night delivery', 'Medium', ['npc_1'])

    expect(useGameState.getState().playerKnowledge.clues).toHaveLength(2)
  })

  it('records a discovered secret without duplicating it', () => {
    ClueSystem.addDiscoveredSecret('secret_1')
    ClueSystem.addDiscoveredSecret('secret_1')

    expect(useGameState.getState().playerKnowledge.discoveredSecrets).toEqual(['secret_1'])
  })

  it('leaves discoveredSecrets and clues as independent facts', () => {
    // A physical pickup writes both: a Journal entry and an unlocked secret.
    ClueSystem.addClue('Physical Evidence', undefined, 'A discarded ledger', 'High', ['secret_1'])
    useGameState.getState().discoverSecret('secret_1')

    const pk = useGameState.getState().playerKnowledge
    expect(pk.clues).toHaveLength(1)
    expect(pk.discoveredSecrets).toEqual(['secret_1'])
  })
})
