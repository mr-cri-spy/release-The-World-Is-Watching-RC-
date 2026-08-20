# PHASE 6 PLAN: The Physical World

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
