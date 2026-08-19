import { useGameState } from '../store/useGameState'
import { StorySeed, Story } from './types'
import { initialNPCs } from '../data/npcProfiles'

export const EmergentStoryEngine = {
  tick: () => {
    const state = useGameState.getState()
    const currentStories = Object.values(state.stories)

    // Bound active stories (e.g. max 5)
    if (currentStories.filter(s => s.state !== 'RESOLVED' && s.state !== 'ABANDONED').length < 5) {
      // 1. Generate Story Seeds
      EmergentStoryEngine.generateSeeds(state)

      // 2. Evaluate and Activate Seeds
      EmergentStoryEngine.activateSeeds(state)
    }

    // 3. Update Active Stories
    EmergentStoryEngine.updateStories(state)
  },

  generateSeeds: (state: any) => {
    let newSeeds: Record<string, StorySeed> = {}
    let changed = false

    // Example Pattern A: Relationship Conflict
    // Scan for two NPCs with very low trust who often interact
    for (const p1 of initialNPCs) {
      const state1 = state.npcs[p1.id]
      if (!state1) continue

      for (const p2 of initialNPCs) {
        if (p1.id === p2.id) continue
        
        const rel = state1.relationships[p2.id]
        if (rel && rel.trust < 0.2) {
          // Check if they already have an active seed or story
          const existing = Object.values(state.storySeeds).some((s: any) => s.participants.includes(p1.id) && s.participants.includes(p2.id))
          const existingStory = Object.values(state.stories).some((s: any) => s.participants.includes(p1.id) && s.participants.includes(p2.id) && s.state !== 'RESOLVED')
          
          if (!existing && !existingStory) {
            const seedId = `seed_${Date.now()}_${Math.random()}`
            newSeeds[seedId] = {
              id: seedId,
              type: 'relationship_conflict',
              participants: [p1.id, p2.id],
              priority: 0.8,
              potentialConsequences: ['argument', 'rumour_spread', 'relationship_break'],
              expiryTime: state.worldTime + 1440 * 3 // 3 days
            }
            changed = true
          }
        }
      }
    }

    // Example Pattern B: Needs Crisis (Jealousy/Opportunity)
    // Someone is very hungry/tired, another person is very happy
    for (const p1 of initialNPCs) {
      const state1 = state.npcs[p1.id]
      if (!state1) continue
      
      if (state1.needs.hunger > 0.8 || state1.needs.energy > 0.8) {
        for (const p2 of initialNPCs) {
          if (p1.id === p2.id) continue
          const state2 = state.npcs[p2.id]
          if (!state2) continue
          
          if (state2.needs.fun < 0.2 && state2.needs.social < 0.2) {
             const existing = Object.values(state.storySeeds).some((s: any) => s.type === 'jealousy' && s.participants.includes(p1.id))
             const existingStory = Object.values(state.stories).some((s: any) => s.type === 'jealousy' && s.participants.includes(p1.id) && s.state !== 'RESOLVED')
             
             if (!existing && !existingStory) {
                const seedId = `seed_${Date.now()}_${Math.random()}`
                newSeeds[seedId] = {
                  id: seedId,
                  type: 'jealousy',
                  participants: [p1.id, p2.id],
                  priority: 0.6,
                  potentialConsequences: ['rumour_spread', 'argument'],
                  expiryTime: state.worldTime + 1440 * 1 // 1 day
                }
                changed = true
             }
          }
        }
      }
    }

    if (changed) {
      useGameState.setState(prev => ({
        storySeeds: { ...prev.storySeeds, ...newSeeds }
      }))
    }
  },

  activateSeeds: (state: any) => {
    let newStories: Record<string, Story> = {}
    let changed = false

    Object.values(state.storySeeds).forEach((seed: any) => {
      // Very simple pressure: random chance based on priority
      if (Math.random() < seed.priority * 0.5) {
        const storyId = `story_${Date.now()}_${Math.random()}`
        newStories[storyId] = {
          id: storyId,
          seedId: seed.id,
          type: seed.type,
          state: 'ACTIVATED',
          participants: seed.participants,
          pressure: 0.1,
          knownFacts: [],
          relatedSecrets: [],
          activatedAt: state.worldTime
        }
        changed = true
      }
    })

    if (changed) {
      // Remove activated seeds
      const remainingSeeds = { ...state.storySeeds }
      Object.values(newStories).forEach((s: any) => delete remainingSeeds[s.seedId])

      useGameState.setState(prev => ({
        storySeeds: remainingSeeds,
        stories: { ...prev.stories, ...newStories }
      }))
    }
  },

  updateStories: (state: any) => {
    let updatedStories: Record<string, Story> = { ...state.stories }
    let changed = false

    Object.values(updatedStories).forEach((story: any) => {
      if (story.state === 'RESOLVED' || story.state === 'ABANDONED') return

      // Increase pressure over time
      story.pressure += 0.05
      changed = true

      if (story.state === 'ACTIVATED' && story.pressure > 0.3) {
        story.state = 'ESCALATING'
        
        // At escalation, maybe generate a Secret or a Clue
        import('./SecretSystem').then(({ SecretSystem }) => {
          if (story.type === 'relationship_conflict' && story.relatedSecrets.length === 0) {
             const secretId = SecretSystem.createSecret(
               story.participants[0],
               `Planning to confront ${story.participants[1]}`,
               undefined,
               0.8,
               0.6,
               [story.participants[0]]
             )
             story.relatedSecrets.push(secretId)
          }
        })
      }

      if (story.state === 'ESCALATING' && story.pressure > 0.7) {
        story.state = 'TURNING_POINT'
        // Force a confrontation! Handled in DecisionEngine
      }

      if (story.state === 'TURNING_POINT' && story.pressure >= 1.0) {
        story.state = 'RESOLVING'
      }

      if (story.state === 'RESOLVING') {
        import('./ConsequenceSystem').then(({ ConsequenceSystem }) => {
          ConsequenceSystem.resolveStory(story)
        })
      }
    })

    if (changed) {
      useGameState.setState({ stories: updatedStories })
    }
  }
}
