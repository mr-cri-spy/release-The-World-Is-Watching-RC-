import { useFrame } from '@react-three/fiber'
import { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { RapierRigidBody } from '@react-three/rapier'
import { mobileInputState } from '../ui/MobileControls'

export function ThirdPersonCamera({ targetRef }: { targetRef: React.RefObject<RapierRigidBody> }) {
  const currentPosition = useRef(new THREE.Vector3())
  const currentLookAt = useRef(new THREE.Vector3())
  
  // Mouse movement state
  const mouseSensitivity = 0.005
  const rotation = useRef({ x: 0, y: Math.PI / 4 })

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        rotation.current.y -= e.movementX * mouseSensitivity
        rotation.current.x -= e.movementY * mouseSensitivity
        
        // Clamp vertical rotation to avoid flipping
        rotation.current.x = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, rotation.current.x))
      }
    }
    
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  useFrame((state, delta) => {
    if (!targetRef.current) return

    // Apply mobile touch look
    if (Math.abs(mobileInputState.look.x) > 0 || Math.abs(mobileInputState.look.y) > 0) {
      rotation.current.y -= mobileInputState.look.x
      rotation.current.x -= mobileInputState.look.y
      rotation.current.x = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, rotation.current.x))
      // Consume the mobile look delta
      mobileInputState.look.x = 0
      mobileInputState.look.y = 0
    }

    const playerPos = targetRef.current.translation()
    const targetVector = new THREE.Vector3(playerPos.x, playerPos.y, playerPos.z)
    
    // Cinematic over-the-shoulder offset
    const distance = 6
    const idealOffset = new THREE.Vector3(1.2, 1.5, distance)
    
    // Apply rotation
    idealOffset.applyAxisAngle(new THREE.Vector3(1, 0, 0), rotation.current.x)
    idealOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation.current.y)
    
    idealOffset.add(targetVector)
    
    const idealLookAt = new THREE.Vector3(targetVector.x, targetVector.y + 1, targetVector.z)

    // Smooth interpolation with damping
    const damping = 5
    const dt = delta
    currentPosition.current.lerp(idealOffset, 1 - Math.exp(-damping * dt))
    currentLookAt.current.lerp(idealLookAt, 1 - Math.exp(-damping * dt))

    state.camera.position.copy(currentPosition.current)
    state.camera.lookAt(currentLookAt.current)
  })

  return null
}
