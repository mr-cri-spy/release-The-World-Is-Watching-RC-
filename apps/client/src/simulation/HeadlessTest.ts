import { useGameState } from '../store/useGameState'
import { SimulationEngine } from './SimulationEngine'
import { ObservationSystem } from './ObservationSystem'
import { RelationshipSystem } from './RelationshipSystem'
import { initialNPCs } from '../data/npcProfiles'
import { EventBus } from './EventBus'

export const HeadlessTest = {
  runOneDay: () => {
    console.log('[HeadlessTest] Starting 1-day simulation (1440 minutes)...')
    
    // Reset state
    useGameState.setState({
      worldTime: 0,
      npcs: {}
    })
    
    SimulationEngine.initializeNPCs()
    ObservationSystem.initialize()
    RelationshipSystem.initialize()

    const startTime = performance.now()

    // Simulate 1440 ticks (1 tick per minute for headless speed)
    for (let minute = 0; minute < 1440; minute++) {
      useGameState.setState({ worldTime: minute })
      SimulationEngine.tick()
      
      // Randomly simulate an interaction event every few hours to test relationships
      if (minute % 180 === 0) {
        const p1 = initialNPCs[Math.floor(Math.random() * initialNPCs.length)].id
        const p2 = initialNPCs[Math.floor(Math.random() * initialNPCs.length)].id
        if (p1 !== p2) {
          EventBus.emit({
            id: `ev_${minute}_${Math.random()}`,
            type: 'NPC_TALKED',
            sourceActor: p1,
            targetActors: [p2],
            location: [0, 0, 0], // origin
            importance: 0.6,
            emotionalWeight: 0.2,
            summary: 'Random headless conversation',
            visibility: 'Nearby',
            visibilityRadius: 10
          })
        }
      }
    }

    const endTime = performance.now()
    const state = useGameState.getState()
    
    console.log(`[HeadlessTest] Simulation complete in ${(endTime - startTime).toFixed(2)}ms`)
    
    // Generate Report
    console.log('--- HEADLESS SIMULATION REPORT ---')
    let totalMemories = 0
    let totalRumours = 0
    let totalBeliefs = 0
    let activeStories = Object.values(state.stories || {}).filter((s:any) => s.state !== 'RESOLVED' && s.state !== 'ABANDONED').length
    let resolvedStories = Object.values(state.stories || {}).filter((s:any) => s.state === 'RESOLVED').length
    let totalSecrets = Object.keys(state.secrets || {}).length
    Object.values(state.npcs).forEach(npc => {
      totalMemories += npc.memories.length
      totalRumours += npc.rumours.length
      totalBeliefs += Object.keys(npc.beliefs).length
      
      console.log(`\nNPC: ${npc.id} (${npc.currentAction})`)
      console.log(`  Needs: H:${npc.needs.hunger.toFixed(2)} E:${npc.needs.energy.toFixed(2)} S:${npc.needs.social.toFixed(2)}`)
      console.log(`  Mood: ${npc.mood}`)
      console.log(`  Memories: ${npc.memories.length}`)
      console.log(`  Rumours: ${npc.rumours.length}`)
      console.log(`  Beliefs: ${Object.keys(npc.beliefs).length}`)
      console.log(`  Relationships: ${Object.keys(npc.relationships).length}`)
    })
    console.log(`\n- Total Memories: ${totalMemories}`)
    console.log(`- Total Rumours: ${totalRumours}`)
    console.log(`- Total Beliefs: ${totalBeliefs}`)
    console.log(`- Active Stories: ${activeStories}`)
    console.log(`- Resolved Stories: ${resolvedStories}`)
    console.log(`- Total Secrets: ${totalSecrets}`)
    console.log('----------------------------------')
  }
}

// Attach to window for easy execution in console
if (typeof window !== 'undefined') {
  ;(window as any).runHeadlessDay = HeadlessTest.runOneDay
} else {
  // Run directly in Node
  HeadlessTest.runOneDay()
}
