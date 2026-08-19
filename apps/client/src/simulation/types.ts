export interface Personality {
  kindness: number      // 0.0 to 1.0
  ambition: number
  riskTolerance: number
  sociality: number
  patience: number
  empathy: number
  discipline: number
}

// 0.0 = completely satisfied, 1.0 = critically unsatisfied
export interface Needs {
  hunger: number
  energy: number
  social: number
  fun: number
  comfort: number
}

export type Emotion = 'happy' | 'sad' | 'angry' | 'afraid' | 'excited' | 'stressed' | 'calm' | 'lonely'

export type VisibilityType = 'Private' | 'Nearby' | 'Public' | 'Global'

export interface Observation {
  id: string
  observerId: string
  eventId: string
  sourceActor: string
  targetActors: string[]
  location: [number, number, number]
  timestamp: number
  visibility: VisibilityType
  confidence: number // 0.0 to 1.0 (How certain they are of what they saw)
  emotionalInterpretation: 'positive' | 'negative' | 'neutral' | 'uncertain'
  eventType: string
  summary: string
  importance: number
}

export interface Memory {
  id: string
  timestamp: number     // World time
  eventType: string
  participants: string[]
  location: [number, number, number]
  importance: number    // 0.0 to 1.0
  emotionalWeight: number // 0.0 to 1.0
  summary: string
  observationConfidence: number // Propagated from Observation
}

export interface Rumour {
  id: string
  originEventId: string
  originatorId: string
  currentHolderId: string
  subject: string
  claims: string
  truthProbability: number // 0.0 to 1.0
  confidence: number       // 0.0 to 1.0
  emotionalIntensity: number // 0.0 to 1.0
  importance: number       // 0.0 to 1.0
  age: number
  spreadCount: number
  sourceChain: string[]
}

export interface Belief {
  id: string
  subject: string
  claim: string
  confidence: number // 0.0 to 1.0
  sourceCount: number
  supportingEvidence: string[]
  contradictingEvidence: string[]
  lastUpdated: number
}

export interface PlayerReputation {
  kindness: number // -1.0 to 1.0
  trustworthiness: number // -1.0 to 1.0
  reliability: number // -1.0 to 1.0
  bravery: number // -1.0 to 1.0
  sociability: number // -1.0 to 1.0
  generosity: number // -1.0 to 1.0
  danger: number // 0.0 to 1.0
  honesty: number // -1.0 to 1.0
}

export interface Relationship {
  targetId: string
  friendship: number    // -1.0 to 1.0
  trust: number         // 0.0 to 1.0
  respect: number       // 0.0 to 1.0
  familiarity: number   // 0.0 to 1.0
  informationTrust: number // 0.0 to 1.0
}

export type ActionType = 'Eat' | 'Sleep' | 'Work' | 'Talk' | 'Sit' | 'Shop' | 'Exercise' | 'Relax' | 'Explore' | 'GoHome' | 'Wait' | 'Observe' | 'Walk' | 'Socialize'

export interface BaseScheduleEntry {
  startHour: number // 0 - 24
  action: ActionType
  locationId?: string
}

export interface NPCProfile {
  id: string
  name: string
  ageBand: 'Young' | 'Adult' | 'Elder'
  occupation: string
  color: string
  homeLocation: [number, number, number]
  workLocation: [number, number, number]
  personalityProfile: Personality
  baseSchedule: BaseScheduleEntry[]
}

export interface WorldTruth {
  id: string
  factType: string
  subject: string
  details: string
  timestamp: number
}

export interface Clue {
  id: string
  source: string // Who or what provided the clue
  eventId?: string // Related event, if any
  reliability: 'High' | 'Medium' | 'Low'
  visibility: VisibilityType
  relatedEntities: string[] // NPC IDs or locations
  timestamp: number
  summary: string
}

export interface PlayerKnowledge {
  clues: Clue[]
  discoveredSecrets: string[] // Secret IDs
  metNPCs: string[] // NPC IDs
}

export interface Secret {
  id: string
  subject: string // What the secret is about
  content: string
  truthId?: string // If tied to a specific world truth
  knownBy: string[] // Array of NPC IDs that know it
  importance: number // 0.0 to 1.0
  sensitivity: number // 0.0 to 1.0 (How damaging if exposed)
  createdAt: number
}

export interface StorySeed {
  id: string
  type: 'business_conflict' | 'relationship_conflict' | 'secret_meeting' | 'jealousy' | 'opportunity' | 'missing_item'
  participants: string[]
  locationId?: string
  priority: number
  potentialConsequences: string[]
  expiryTime: number
}

export type StoryState = 'DISCOVERED' | 'ACTIVATED' | 'ESCALATING' | 'TURNING_POINT' | 'RESOLVING' | 'RESOLVED' | 'ABANDONED' | 'UNRESOLVED'

export interface Story {
  id: string
  seedId: string
  type: StorySeed['type']
  state: StoryState
  participants: string[]
  pressure: number // 0.0 to 1.0
  knownFacts: string[] // Truth IDs
  relatedSecrets: string[] // Secret IDs
  activatedAt: number
}

// Immutable profile configuration
export type NPCProfileConfig = Record<string, NPCProfile>

export interface NPCRuntimeState {
  id: string
  // Dynamic state
  needs: Needs
  mood: Emotion
  relationships: Record<string, Relationship>
  memories: Memory[]
  beliefs: Record<string, Belief> // Keyed by subject+claim
  rumours: Rumour[]
  playerReputation: PlayerReputation
  
  // Execution state
  currentAction: ActionType
  actionTargetId?: string
  destination: [number, number, number] | null
  position: [number, number, number]
}
