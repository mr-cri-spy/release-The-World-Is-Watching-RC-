# Testing Strategy

## Simulation Test Harness
Before large-scale development, create a headless simulation mode.
Run `simulate N days` without rendering graphics to test the stability of the simulation, looking for:
- Economy collapse
- NPC deaths
- Relationship explosions
- Hallucinations

## Layers of QA
1. **Gameplay QA**: Test movement, interactions, etc.
2. **AI QA**: Test memory consistency, hallucinations.
3. **Simulation QA**: Run thousands of simulated days.
4. **Performance QA**: Measure resource usage for 10-500 NPCs.
