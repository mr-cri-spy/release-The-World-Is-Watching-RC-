# Synthetic Player Validation Plan

## Objective
To simulate real human gameplay across multiple behavioral profiles using browser automation (Puppeteer). The goal is to detect blocking UX issues, performance degradation, and memory leaks before placing the game in front of real humans.

## Methodology
- **Mode A (Black Box):** Puppeteer bot interacts purely via DOM (`#perf-fps`, `.dialogue-option`, `.watchr-entry`).
- **Mode B (White Box):** Vitest headless harnesses interact with `useGameState` directly to test state math and determinism.

## Profiles
1. **Explorer:** Continuous WASD movement, ignores UI.
2. **Social:** Spams `E` interaction prompts.
3. **Investigator:** Reads Journal and WATCHR heavily.
4. **Chaotic:** Actively selects negative choices.
5. **Passive:** Stands completely still to test idle state stability.
6. **Mobile:** Emulated iOS viewport with Touch Events.
