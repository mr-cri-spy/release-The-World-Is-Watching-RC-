import { useGameState } from '../store/useGameState'

export interface WatchrStory {
  id: string
  headline: string
  timeAgo: string
  location: string
  confidence: 'High' | 'Medium' | 'Low'
  isRumour: boolean
  emotionalTone: 'positive' | 'negative' | 'neutral'
  details: string
}

export const WatchrEngine = {
  generateFeed: (): WatchrStory[] => {
    const state = useGameState.getState()
    const feed: WatchrStory[] = []
    
    // We scan rumours and beliefs across all NPCs to generate the "social ether"
    const knownRumours = new Set<string>()

    Object.values(state.npcs).forEach(npc => {
      npc.rumours.forEach(rumour => {
        if (!knownRumours.has(rumour.originEventId)) {
          knownRumours.add(rumour.originEventId)
          
          let confidenceLabel: 'High' | 'Medium' | 'Low' = 'Low'
          if (rumour.confidence > 0.7) confidenceLabel = 'High'
          else if (rumour.confidence > 0.4) confidenceLabel = 'Medium'

          let headline = `Unverified: ${rumour.subject}`
          let details = `Rumours are circulating about ${rumour.subject}. ${rumour.claims}. Is there any truth to this?`
          
          if (rumour.subject === 'player') {
            headline = `SPOTTED: The Newcomer`
            details = `Word on the street is you were involved in something. ${rumour.claims}. People are definitely watching.`
          } else {
            headline = `Rumour: ${rumour.subject.replace('_', ' ').toUpperCase()}`
          }

          if (rumour.confidence > 0.8) {
            headline = `🚨 BREAKING: ${rumour.subject.replace('_', ' ').toUpperCase()}`
            details = `Multiple sources confirm: ${rumour.claims}.`
          }

          // Use world time difference for 'timeAgo'
          const ageMinutes = state.worldTime - rumour.age // Simplified
          let timeStr = 'Just now'
          if (ageMinutes > 60) timeStr = `${Math.floor(ageMinutes / 60)} hours ago`
          else if (ageMinutes > 0) timeStr = `${ageMinutes} mins ago`

          feed.push({
            id: rumour.id,
            headline,
            timeAgo: timeStr,
            location: 'Downtown Area', // Can extract from origin event if tracked
            confidence: confidenceLabel,
            isRumour: true,
            emotionalTone: rumour.emotionalIntensity > 0.6 ? 'negative' : 'neutral', // Extremely simplified
            details
          })
        }
      })
    })

    // Sort by most recent / highest importance
    return feed.reverse().slice(0, 50)
  }
}
