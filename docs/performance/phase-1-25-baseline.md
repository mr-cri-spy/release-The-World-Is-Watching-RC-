# Phase 1.25 Performance Baseline

## Metrics Overview
- **JavaScript Heap**: Expected to stay well beneath the 512MB YouTube Playables limit due to total avoidance of large texture maps and heavy JSON models.
- **Geometry**: Extremely low-poly. Almost exclusively Box, Sphere (Icosahedron), and Cylinder primitives.
- **Materials**: Reusable `meshStandardMaterial` instances mapped by standard hex colors. No large albedo/normal/roughness texture maps.
- **Draw Calls**: Minimized via simple object trees. InstancedMesh could further reduce calls in the future if building density increases.
- **FPS**: Targeting native 60fps on mobile by delegating logic to Zustand (bypassing React component tree reconciliations) and applying procedural physics/animation inside `useFrame`.
