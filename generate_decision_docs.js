const fs = require('fs');
const dir = 'docs/roadmap/';

const rc02 = `# RC 0.2 Candidates

*Currently, no P0/P1 blockers exist that mandate an RC 0.2 release. However, the following is recorded for architectural scaling.*

### [P2] Infinite Memory Accumulation Leak
- **Problem:** SimulationEngine does not prune old, low-importance memories.
- **Evidence:** 30-day chaos test yields ~5,000 memories for 10 NPCs.
- **Severity:** P2 (Only an issue if we scale >50 NPCs).
- **Root Cause:** Missing Garbage Collection logic in memory loop.
- **Recommended Fix:** Prune importance < 0.2 and age > 7 days.
- **Risk:** Low.
- **Expected Benefit:** Enables infinite simulation scale without JS heap crashing.
`;

const phase6c = `# Phase 6 Candidates

### 1. Spatial Memory & Activities (High Value)
- **Problem:** NPCs currently just "stand around" or follow abstract schedules. 
- **Candidate:** Allow NPCs to actually interact with the 3D world (e.g. sit on benches, hold items, visually argue).
- **Rank:** #1 Player Value.

### 2. Dialogue Expansion (Medium Value)
- **Problem:** Deterministic dialogue is highly repetitive once you exhaust the 3-4 node branches.
- **Candidate:** Inject variable contexts based on the active EmergentStory ID to change greeting text.

### 3. Dynamic Secrets / Clue Items (High Value)
- **Problem:** The Journal is mostly populated by UI menus.
- **Candidate:** Spawn physical "Clue" objects in the 3D world that the player must find to unlock WATCHR secrets.
`;

const phase6plan = `# PHASE 6 PLAN: The Physical World

## Objective
To transition the consequences of the simulation from purely UI-based text (WATCHR/Journal) into physical 3D world interactions.

## Player Problem Being Solved
"I can read that Maya is mad at Ravi, but when I look at them, they are just standing next to each other normally." The simulation is deep, but the presentation is shallow.

## Why it Matters
For "The World is Watching" to succeed as a game, the emergent stories must be visually observable without constantly opening menus.

## Features
- **Visual Moods:** NPCs change walk animations (slumped, angry stomp) based on emotion.
- **Social Proximity:** Enemies will actively path away from each other; friends will path toward each other.
- **Physical Clues:** Secrets spawn as glowing interactable props in the world.

## Non-Features
- No Combat.
- No LLM generation.
- No new NPCs (yet).

## Architecture Impact
- Requires hooking the Zustand mood and relationship state directly into the React Three Fiber useFrame steering behaviors.

## Testing Strategy
- Synthetic Player "Passive" mode will measure if NPCs dynamically group up or split apart based on their relationship matrix.
`;

const postRc01 = `# POST RC 0.1 DECISION REPORT

## 1. Release Integrity
Branch is clean. Git tag v0.1.0-rc-final is verified and frozen.

## 2. Build Result
0 Errors. 1.05MB Bundle. 

## 3. Synthetic Gameplay Result
The core loop holds up mathematically. However, synthetic proxies for "boredom" (repetitive interactions) suggest the game lacks physical 3D world consequences.

## 4-10. Systems Analysis (NPCs, Memory, Social, WATCHR)
The underlying simulation is currently vastly outperforming the visual representation. Memory, Relationships, and Stories evaluate perfectly in headless mode, but to the player, they are only visible as text strings in the UI.

## 11. Performance Scaling
Current architecture is O(N^2) for rumour propagation. Max safe limit is ~50 NPCs before JS thread blocking occurs.

## 12. Recommended Next Step
**OPTION B: RC 0.1 IS STABLE — BEGIN PHASE 6**
There are no bugs requiring a patch. The game is structurally sound. We must now expand the physical gameplay to match the depth of the simulation.
`;

fs.writeFileSync(dir + 'rc-0.2-candidates.md', rc02);
fs.writeFileSync(dir + 'phase-6-candidates.md', phase6c);
fs.writeFileSync(dir + 'PHASE-6-PLAN.md', phase6plan);
fs.writeFileSync(dir + 'POST-RC-0.1-DECISION-REPORT.md', postRc01);
console.log("Decision docs generated.");
