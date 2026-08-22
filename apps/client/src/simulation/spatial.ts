/**
 * Spatial semantics for the simulation.
 *
 * There are two notions of "where an NPC is":
 *
 *  - PHYSICAL POSITION — continuous world coordinates. Owned by the Rapier
 *    bodies in NPC.tsx, published here every frame, and copied into
 *    `npcState.position` once per simulation tick. This is what proximity
 *    questions ("who could see that?", "who is close enough to gossip?") must
 *    use.
 *
 *  - SEMANTIC LOCATION — the named place an NPC is heading for, already carried
 *    by `npcState.destination` and the schedule in npcProfiles. No separate
 *    representation is introduced: every consumer below needs real proximity,
 *    and adding a parallel location enum would be a second source of truth.
 *
 * Proximity is always a radius test. Exact coordinate equality must never be
 * used — floats from physics never compare equal, and the previous
 * exact-string grouping only appeared to work because positions were frozen
 * constants shared by NPCs with the same home.
 */

export type Vec3 = [number, number, number]

/**
 * How close two socializing NPCs must be to exchange rumours. Matches the
 * visibilityRadius already used for gossip events, so a conversation and the
 * event it emits cover the same ground.
 */
export const SOCIAL_RADIUS = 5

/**
 * The ground's top surface is y = 0 and an NPC capsule has a half-extent of
 * 1.2, so a body must be spawned at least this high or it starts embedded in
 * the ground — Rapier then ejects some bodies upward and tunnels the rest
 * straight through, and they fall forever.
 */
export const NPC_SPAWN_Y = 2

/** Anything below this has fallen out of the world and must not be trusted. */
export const WORLD_FLOOR_Y = -5

/**
 * The ground plate in Downtown.tsx is a 100 x 100 box centred on the origin, so
 * the world runs from -50 to +50 on both axes. The player capsule has a radius
 * of 0.5; clamping to 49 keeps it fully on the plate with a small margin
 * instead of letting it walk off the edge into an unrecoverable black void.
 */
export const WORLD_HALF_EXTENT = 49

/**
 * Clamp a horizontal coordinate pair to the playable area.
 *
 * Math.min/max propagate NaN, so a non-finite coordinate is recovered to the
 * world centre rather than allowed to spread into the camera, the proximity
 * checks and the save file.
 */
export function clampToWorld(x: number, z: number): { x: number; z: number } {
  const safeX = Number.isFinite(x) ? x : 0
  const safeZ = Number.isFinite(z) ? z : 0
  return {
    x: Math.min(WORLD_HALF_EXTENT, Math.max(-WORLD_HALF_EXTENT, safeX)),
    z: Math.min(WORLD_HALF_EXTENT, Math.max(-WORLD_HALF_EXTENT, safeZ))
  }
}

export function isInsideWorld(position: Vec3): boolean {
  return Number.isFinite(position[1]) && position[1] > WORLD_FLOOR_Y
}

/** Horizontal distance. Y is ignored: the city is effectively flat. */
export function distanceXZ(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0]
  const dz = a[2] - b[2]
  return Math.sqrt(dx * dx + dz * dz)
}

// --- Live physical positions -------------------------------------------------

const livePositions = new Map<string, Vec3>()

/** Called by NPC.tsx each frame with the body's world translation. */
export function publishNpcPosition(id: string, x: number, y: number, z: number) {
  livePositions.set(id, [x, y, z])
}

export function getLiveNpcPosition(id: string): Vec3 | undefined {
  return livePositions.get(id)
}

export function clearNpcPosition(id: string) {
  livePositions.delete(id)
}

/**
 * Snapshot of every live position. Empty when physics is not running (headless
 * tests, before first frame), in which case callers must leave the stored
 * positions untouched so deterministic seeded runs stay reproducible.
 */
export function getLivePositions(): Map<string, Vec3> {
  return livePositions
}

/** Test seam. */
export function _resetLivePositions() {
  livePositions.clear()
}

/**
 * Group NPCs into clusters where every member is within `radius` of the
 * cluster's anchor. Greedy and order-stable: ids are sorted first, so the same
 * inputs always produce the same clusters.
 */
export function clusterByProximity(
  entries: Array<{ id: string; position: Vec3 }>,
  radius: number
): string[][] {
  const sorted = [...entries].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const clusters: Array<{ anchor: Vec3; members: string[] }> = []

  for (const entry of sorted) {
    const existing = clusters.find(c => distanceXZ(c.anchor, entry.position) <= radius)
    if (existing) {
      existing.members.push(entry.id)
    } else {
      clusters.push({ anchor: entry.position, members: [entry.id] })
    }
  }

  return clusters.map(c => c.members)
}
