/**
 * Live player world position, published by PlayerController each frame.
 *
 * Interaction range must be measured from the player, not the camera: the
 * third-person camera sits ~6.3 units behind the player, so a camera-origin
 * check with a 3-unit radius could only ever match NPCs standing behind the
 * player, never one being walked towards.
 */
export const playerPosition = {
  x: 0,
  y: 0,
  z: 0,
  /** False until PlayerController has published a frame. */
  valid: false
}
