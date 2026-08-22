import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, RapierRigidBody, CapsuleCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { ThirdPersonCamera } from './ThirdPersonCamera'
import { Humanoid } from '../npc/Humanoid'
import { mobileInputState } from '../ui/MobileControls'
import { playerPosition } from './playerPosition'
import { clampToWorld, WORLD_HALF_EXTENT } from '../../simulation/spatial'

const SPEED = 5
const SPRINT_MULTIPLIER = 1.8
const JUMP_FORCE = 5

export function PlayerController() {
  const rigidBody = useRef<RapierRigidBody>(null)
  
  // Basic input state (could be moved to a hook like useKeyboardControls)
  const keys = useRef({ w: false, a: false, s: false, d: false, space: false, shift: false })
  const footstepTimer = useRef(0)

  useFrame((state, delta) => {
    if (!rigidBody.current) return

    const { space } = keys.current
    const velocity = rigidBody.current.linvel()

    // Keep the player on the ground plate. Without this, holding any direction
    // walks off the edge of the world into an unrecoverable black void.
    // Only correct when actually outside, so there is no jitter while inside.
    const translation = rigidBody.current.translation()
    const clamped = clampToWorld(translation.x, translation.z)
    if (clamped.x !== translation.x || clamped.z !== translation.z) {
      rigidBody.current.setTranslation({ x: clamped.x, y: translation.y, z: clamped.z }, true)
    }

    // Publish position so Interactable can measure range from the player.
    const playerTranslation = rigidBody.current.translation()
    playerPosition.x = playerTranslation.x
    playerPosition.y = playerTranslation.y
    playerPosition.z = playerTranslation.z
    playerPosition.valid = true

    // Calculate movement vector based on camera direction
    const camera = state.camera
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    forward.y = 0
    forward.normalize()

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    right.y = 0
    right.normalize()

    // Keyboard Input
    const isW = keys.current.w
    const isS = keys.current.s
    const isA = keys.current.a
    const isD = keys.current.d
    const isShift = keys.current.shift

    // Mobile Input
    const mx = mobileInputState.movement.x
    const my = mobileInputState.movement.y
    const mobileMove = Math.abs(mx) > 0 || Math.abs(my) > 0

    const currentSpeed = (isShift || mobileMove) ? SPEED * SPRINT_MULTIPLIER : SPEED

    // Calculate movement vector
    const moveDir = new THREE.Vector3(0, 0, 0)
    
    if (mobileMove) {
      moveDir.x = mx
      moveDir.z = -my // Joystick UP is negative Y, but 3D forward is negative Z. Note: nipple usually up is negative Y. In our custom control, up is negative Y.
    } else {
      if (isW) moveDir.z -= 1
      if (isS) moveDir.z += 1
      if (isA) moveDir.x -= 1
      if (isD) moveDir.x += 1
    }
    
    // Apply movement
    const finalVelocity = new THREE.Vector3(moveDir.x, 0, moveDir.z)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), forward))
      .multiplyScalar(currentSpeed)

    // Suppress movement that would carry the player off the plate. Doing it on
    // the velocity rather than by correcting position afterwards means the body
    // simply stops at the edge instead of fighting the integrator each frame.
    if (clamped.x >= WORLD_HALF_EXTENT && finalVelocity.x > 0) finalVelocity.x = 0
    if (clamped.x <= -WORLD_HALF_EXTENT && finalVelocity.x < 0) finalVelocity.x = 0
    if (clamped.z >= WORLD_HALF_EXTENT && finalVelocity.z > 0) finalVelocity.z = 0
    if (clamped.z <= -WORLD_HALF_EXTENT && finalVelocity.z < 0) finalVelocity.z = 0

    rigidBody.current.setLinvel({
      x: finalVelocity.x,
      y: velocity.y,
      z: finalVelocity.z
    }, true)

    // Simple jump (if on ground - simplified check by just seeing if y vel is small)
    if (space && Math.abs(velocity.y) < 0.1) {
      rigidBody.current.setLinvel({ x: velocity.x, y: JUMP_FORCE, z: velocity.z }, true)
      keys.current.space = false // consume jump
    }

    // Footsteps
    const isMoving = Math.abs(finalVelocity.x) > 0.1 || Math.abs(finalVelocity.z) > 0.1
    if (isMoving && Math.abs(velocity.y) < 0.1) {
      footstepTimer.current += delta
      const stepInterval = (isShift || mobileMove) ? 0.3 : 0.5
      if (footstepTimer.current > stepInterval) {
        footstepTimer.current = 0
        import('../../platform/AudioSystem').then(a => a.AudioSystem.playFootstep())
      }
    } else {
      footstepTimer.current = 0
    }
  })

  // Event listeners for keyboard
  useFrame(() => {}) // Hack to make sure this component renders/updates

  const handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase()
    if (keys.current.hasOwnProperty(key)) {
      keys.current[key as keyof typeof keys.current] = true
    }
    if (e.code === 'Space') keys.current.space = true
    if (e.key === 'Shift') keys.current.shift = true
  }

  const handleKeyUp = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase()
    if (keys.current.hasOwnProperty(key)) {
      keys.current[key as keyof typeof keys.current] = false
    }
    if (e.code === 'Space') keys.current.space = false
    if (e.key === 'Shift') keys.current.shift = false
  }

  // Attach listeners once
  if (typeof window !== 'undefined' && !window.playerInputInit) {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.playerInputInit = true
  }

  return (
    <RigidBody ref={rigidBody} type="dynamic" position={[0, 5, 0]} colliders={false} lockRotations>
      <CapsuleCollider args={[1, 0.5]} />
      <Humanoid color="#3b82f6" action="idle" targetRef={rigidBody} scale={1.2} />
      <ThirdPersonCamera targetRef={rigidBody} />
    </RigidBody>
  )
}

declare global {
  interface Window {
    playerInputInit: boolean
  }
}
