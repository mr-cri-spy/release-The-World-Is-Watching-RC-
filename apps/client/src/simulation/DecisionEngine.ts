import { NPCRuntimeState, ActionType, NPCProfile } from './types'
import { locations } from '../data/npcProfiles'
import { useGameState } from '../store/useGameState'

interface ActionCandidate {
  action: ActionType
  destination: [number, number, number] | null
  score: number
  reason: string
  targetId?: string
}

export const DecisionEngine = {
  evaluateUtility: (profile: NPCProfile, state: NPCRuntimeState, currentMinute: number): ActionCandidate => {
    const hour = currentMinute / 60
    
    const candidates: ActionCandidate[] = []

    const globalState = useGameState.getState()

    // Check if involved in an active turning point story
    const activeStory = Object.values(globalState.stories || {}).find((s: any) => 
      s.participants.includes(profile.id) && s.state === 'TURNING_POINT'
    )
    if (activeStory) {
      // Find the other participant
      const targetId = activeStory.participants.find((id: string) => id !== profile.id)
      const targetState = globalState.npcs[targetId || '']
      if (targetState) {
        // Nudge to confront them
        candidates.push({
          action: 'Talk',
          targetId: targetId,
          destination: targetState.position,
          score: 1.5, // High score to override schedules
          reason: `Story Event: ${activeStory.type}`
        })
      }
    }

    // Find active schedule entry
    let activeEntry = profile.baseSchedule[0]
    for (const entry of profile.baseSchedule) {
      if (hour >= entry.startHour) {
        activeEntry = entry
      } else {
        break
      }
    }

    // 1. Evaluate Schedule Action
    const scheduledLoc = activeEntry.locationId ? locations[activeEntry.locationId as keyof typeof locations] : profile.homeLocation
    candidates.push({
      action: activeEntry.action,
      destination: scheduledLoc || profile.homeLocation,
      score: 0.5 + (profile.personalityProfile.discipline * 0.3), // Highly disciplined NPCs prefer schedule
      reason: `Scheduled activity (${activeEntry.action})`
    })

    // 2. Evaluate Eating
    if (state.needs.hunger > 0.4) {
      // The hungrier they are, the higher the score.
      // E.g., hunger 0.8 -> score 0.8 * 1.5 = 1.2 (Overrides schedule)
      const eatScore = state.needs.hunger * 1.5
      candidates.push({
        action: 'Eat',
        destination: locations.cafe,
        score: eatScore,
        reason: `Hunger is at ${Math.round(state.needs.hunger * 100)}%`
      })
    }

    // 3. Evaluate Sleeping
    if (state.needs.energy > 0.5) {
      // Risk tolerance: high risk tolerance might ignore tiredness
      const sleepScore = state.needs.energy * 1.6 - (profile.personalityProfile.riskTolerance * 0.2)
      candidates.push({
        action: 'Sleep',
        destination: profile.homeLocation,
        score: sleepScore,
        reason: `Energy is low (${Math.round(state.needs.energy * 100)}%)`
      })
    }

    // 4. Evaluate Socializing
    if (state.needs.social > 0.6) {
      // Social NPCs get a huge boost to social actions
      const socialScore = state.needs.social * 1.2 + (profile.personalityProfile.sociality * 0.4)
      candidates.push({
        action: 'Socialize',
        destination: locations.park,
        score: socialScore,
        reason: `Lonely (${Math.round(state.needs.social * 100)}%) and sociality is ${profile.personalityProfile.sociality}`
      })
    }

    // 5. Evaluate Relaxing/Exploring for Fun
    if (state.needs.fun > 0.7) {
      const funScore = state.needs.fun * 1.1 + (profile.personalityProfile.sociality ?? 0.5) * 0.3
      candidates.push({
        action: 'Relax',
        destination: locations.park,
        score: funScore,
        reason: `Bored (${Math.round(state.needs.fun * 100)}%)`
      })
    }

    // 6. Evaluate Fleeing/Avoiding based on Danger Reputation
    if (state.playerReputation && state.playerReputation.danger > 0.7) {
      // Very high danger: prefer to stay home or avoid public areas
      candidates.push({
        action: 'GoHome',
        destination: profile.homeLocation,
        score: state.playerReputation.danger * 1.5,
        reason: `Feels unsafe (Danger Rep: ${state.playerReputation.danger.toFixed(2)})`
      })
    }

    // Sort by highest score
    candidates.sort((a, b) => b.score - a.score)

    // Store the reasoning in the state for the debugger
    if (typeof window !== 'undefined' && (window as any).DEBUG_NPC === profile.id) {
      console.log(`[Decision Engine] ${profile.name} evaluation:`, candidates)
    }

    return candidates[0]
  }
}


