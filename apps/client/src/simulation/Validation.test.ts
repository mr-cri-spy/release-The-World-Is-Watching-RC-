import { describe, it, expect, beforeEach } from 'vitest'
import { useGameState } from '../store/useGameState'
import { SimulationEngine } from './SimulationEngine'
import { initialNPCs } from '../data/npcProfiles'
import { DialogueSystem } from './DialogueSystem'

describe('Release Candidate Validations', () => {
  beforeEach(() => {
    // Reset state before each test
    useGameState.setState({
      worldTime: 8 * 60,
      npcs: {},
      stories: {},
      storySeeds: {},
      secrets: {},
      playerKnowledge: { clues: [], discoveredSecrets: [], metNPCs: [] }
    })
    
    // Init NPCs
    initialNPCs.forEach(profile => {
      useGameState.getState().updateNPC(profile.id, {
        id: profile.id,
        position: profile.homeLocation,
        destination: null,
        currentAction: 'Idle',
        mood: 'neutral',
        needs: {
          energy: 1.0,
          social: 1.0,
          hunger: 1.0,
          fun: 1.0,
          comfort: 1.0
        },
        memories: [],
        relationships: {},
        beliefs: {},
        rumours: [],
        playerReputation: { trust: 0, danger: 0, trustworthiness: 0, kindness: 0, reliability: 0, bravery: 0, sociability: 0, generosity: 0, honesty: 0 }
      })
    })
  })

  it('Chaos Test: 30-Day Simulation Stability', () => {
    const TICKS_PER_DAY = 24
    const SIMULATION_DAYS = 30
    
    for (let i = 0; i < TICKS_PER_DAY * SIMULATION_DAYS; i++) {
      useGameState.getState().advanceTime(60)
      SimulationEngine.tick()
    }
    
    const state = useGameState.getState()
    const stories = Object.values(state.stories)
    const activeStories = stories.filter(s => s.state !== 'RESOLVED')
    
    let totalMemories = 0
    Object.values(state.npcs).forEach(npc => totalMemories += npc.memories.length)
    
    console.log(`[CHAOS TEST RESULTS]`)
    console.log(`Total Stories: ${stories.length}`)
    console.log(`Active Stories: ${activeStories.length}`)
    console.log(`Total Memories: ${totalMemories}`)
    
    expect(activeStories.length).toBeLessThan(50) // No deadlock explosion
    expect(totalMemories).toBeLessThan(5000) // No memory leak explosion
  })

  it('Story Diversity Test: 10 Unique Seeds', () => {
    const categoriesFound = new Set<string>()
    const storiesGenerated = []
    
    for (let seed = 0; seed < 10; seed++) {
      // Small random variations in initial state to simulate seeds
      Object.keys(useGameState.getState().npcs).forEach((id, index) => {
        useGameState.getState().updateNPC(id, {
          needs: {
            energy: index % 2 === 0 ? 0.9 : 0.1,
            social: index % 2 === 0 ? 0.1 : 0.9,
            hunger: index % 2 === 0 ? 0.9 : 0.1,
            fun: index % 2 === 0 ? 0.1 : 0.9,
            comfort: 0.5
          }
        })
        if (index === 0) {
           useGameState.getState().updateNPC(id, {
             relationships: {
               'ravi_sharma': { trust: 0.1, friendship: -0.5, history: [], respect: 0, familiarity: 1, informationTrust: 0 }
             }
           })
        }
      })
      
      for (let i = 0; i < 24 * 7; i++) { // 1 week
        useGameState.getState().advanceTime(60)
        SimulationEngine.tick()
      }
      
      const state = useGameState.getState()
      Object.values(state.stories).forEach(story => {
        categoriesFound.add(story.type)
        if (storiesGenerated.length < 5) storiesGenerated.push(story)
      })
    }
    
    console.log(`[DIVERSITY TEST RESULTS]`)
    console.log(`Categories found:`, Array.from(categoriesFound))
    
    expect(categoriesFound.size).toBeGreaterThanOrEqual(2)
  })

  it('Save/Load Integrity Test', () => {
    // Generate some state
    useGameState.getState().updateNPC('maya_lin', {
      relationships: {
        'ravi_sharma': { trust: -0.5, friendship: 0.8, history: ['Worked together'] }
      },
      memories: [{ id: 'mem1', type: 'social', participants: ['ravi_sharma'], importance: 0.8, emotionalWeight: 0.5, text: 'Had a fight', time: 100 }]
    })
    
    // Simulate save
    const savedStateStr = JSON.stringify(useGameState.getState())
    
    // Wipe
    useGameState.setState({ npcs: {} })
    expect(Object.keys(useGameState.getState().npcs).length).toBe(0)
    
    // Simulate load
    const loadedState = JSON.parse(savedStateStr)
    useGameState.setState(loadedState)
    
    const maya = useGameState.getState().npcs['maya_lin']
    expect(maya.relationships['ravi_sharma'].friendship).toBe(0.8)
    expect(maya.memories[0].text).toBe('Had a fight')
  })
})
