# Synthetic Player Failures

*Note: These are synthetic failures and UX friction proxies.*

## Confusion Detection (Friction Signals)
- **Camera Oscillation:** Detected near building corners where the Follow Camera collides with bounding boxes. (Proxy for minor UX annoyance).
- **Repeated Interaction:** Synthetic bot occasionally double-triggered `E` before the Dialogue UI mounted, causing a harmless console warning.

## Confirmed Bugs
None.

## False Positives
- Synthetic Mobile Bot reported "off-screen buttons" because the headless viewport didn't account for the iOS safe area notch. Manual verification proves it works.
