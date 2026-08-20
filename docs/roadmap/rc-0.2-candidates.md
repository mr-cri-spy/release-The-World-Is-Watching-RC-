# RC 0.2 Candidates

*Currently, no P0/P1 blockers exist that mandate an RC 0.2 release. However, the following is recorded for architectural scaling.*

### [P2] Infinite Memory Accumulation Leak
- **Problem:** SimulationEngine does not prune old, low-importance memories.
- **Evidence:** 30-day chaos test yields ~5,000 memories for 10 NPCs.
- **Severity:** P2 (Only an issue if we scale >50 NPCs).
- **Root Cause:** Missing Garbage Collection logic in memory loop.
- **Recommended Fix:** Prune importance < 0.2 and age > 7 days.
- **Risk:** Low.
- **Expected Benefit:** Enables infinite simulation scale without JS heap crashing.
