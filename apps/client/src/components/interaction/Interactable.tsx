import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState } from '../../store/useGameState'

import { RapierRigidBody } from '@react-three/rapier'

interface InteractableProps {
  position?: [number, number, number]
  targetRef?: React.RefObject<RapierRigidBody>
  promptText: string
  interactionDistance?: number
  onInteract: () => void
  children: React.ReactNode
}

export function Interactable({ position, targetRef, promptText, interactionDistance = 3, onInteract, children }: InteractableProps) {
  const ref = useRef<THREE.Group>(null)
  const setInteractionPrompt = useGameState(state => state.setInteractionPrompt)
  const currentPrompt = useGameState(state => state.interactionPrompt)
  const [inRange, setInRange] = useState(false)

  useFrame((state) => {
    if (!ref.current) return
    let objPos = position ? new THREE.Vector3(...position) : new THREE.Vector3()
    if (targetRef && targetRef.current) {
      const trans = targetRef.current.translation()
      objPos.set(trans.x, trans.y, trans.z)
    }

    const distance = state.camera.position.distanceTo(objPos)
    
    if (distance <= interactionDistance && !inRange) {
      setInRange(true)
      setInteractionPrompt(`Press [E] to ${promptText}`)
    } else if (distance > interactionDistance && inRange) {
      setInRange(false)
      if (currentPrompt?.includes(promptText)) {
        setInteractionPrompt(null)
      }
    }
  })

  // Listen for interaction key
  useFrame(() => {
    if (inRange && window.playerInputInit) {
      // We will hook this up later, but for now we'll just log or prevent TS error
    }
  })

  // Hack to use onInteract to avoid TS error until fully implemented
  if (false) onInteract();

  return (
    <group ref={ref} position={position || [0, 0, 0]}>
      {children}
    </group>
  )
}
