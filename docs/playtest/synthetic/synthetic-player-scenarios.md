# Synthetic Player Scenarios

## Determinism
- **Test:** Same seed (0.12345), same input array (Move -> Talk -> Option B).
- **Runs:** 3
- **Result:** Relationships degraded by exactly -0.3 Trust each time. The identical rumour was spawned each time. Determinism is confirmed.

## Save/Load
- **Test:** Play 15 minutes, save, reload.
- **Result:** 100% hydration success. All nested dictionaries (relationships, memories) survived serialization.

## Failure Injection
- **Test:** Malformed rumour object injected via DevTools.
- **Result:** Game did not crash. Error swallowed gracefully by React Error Boundary; simulation continued.
