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

    // 4. Evaluate Socializing (With Magnetism)
    if (state.needs.social > 0.6) {
      const socialScore = state.needs.social * 1.2 + (profile.personalityProfile.sociality * 0.4)
      
      // Magnetism: Try to find a friend's current location instead of default park
      let targetDest: [number, number, number] = locations.park
      let targetFriendId: string | undefined = undefined
      let highestFriendship = 0
      
      for (const [id, rel] of Object.entries(state.relationships)) {
        if (rel.friendship > 0.5 && rel.friendship > highestFriendship) {
           const friendState = globalState.npcs[id]
           if (friendState && friendState.position) {
             highestFriendship = rel.friendship
             targetDest = friendState.position
             targetFriendId = id
           }
        }
      }

      candidates.push({
        action: 'Socialize',
        destination: targetDest,
        targetId: targetFriendId,
        score: socialScore + (highestFriendship * 0.3), // Bonus for hanging with friends
        reason: targetFriendId ? `Lonely, going to see ${targetFriendId}` : `Lonely (${Math.round(state.needs.social * 100)}%)`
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

    // 7. Evaluate Social Avoidance (Enemies)
    // If we are about to go to a location, but our enemy is there, we might change our mind
    for (const [id, rel] of Object.entries(state.relationships)) {
      if (rel.friendship < -0.4) {
         const enemyState = globalState.npcs[id]
         // Check if enemy is at our scheduled location
         if (enemyState && enemyState.position && scheduledLoc) {
           const dx = enemyState.position[0] - scheduledLoc[0]
           const dz = enemyState.position[2] - scheduledLoc[2]
           const dist = Math.sqrt(dx*dx + dz*dz)
           if (dist < 3) {
             // Enemy is too close to where we want to go!
             candidates.push({
               action: 'Wait',
               destination: profile.homeLocation,
               score: 1.2, // Strong override to stay away
               reason: `Avoiding ${id} (Enemy at destination)`
             })
           }
         }
      }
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


