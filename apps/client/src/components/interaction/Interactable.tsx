import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameState } from '../../store/useGameState'

import { RapierRigidBody } from '@react-three/rapier'
import { InteractionRegistry } from './interactionRegistry'
import { playerPosition } from '../player/playerPosition'

// Reused across frames to avoid allocating a vector per interactable per frame.
const originVec = new THREE.Vector3()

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

  // Stable identity for this interactable in the shared registry.
  const keyRef = useRef<symbol>(Symbol('interactable'))

  // onInteract is an inline arrow in NPC/ClueItem, so it changes every render.
  // Read it through a ref so the registry never holds a stale closure.
  const onInteractRef = useRef(onInteract)
  onInteractRef.current = onInteract

  // Always release our registry slot when this interactable goes away.
  useEffect(() => {
    const key = keyRef.current
    return () => {
      InteractionRegistry.clear(key)
      // An interactable can disappear while the player is still standing in
      // range (a clue being collected or despawning). Without this the HUD keeps
      // offering "Press [E]" for something that no longer exists.
      const state = useGameState.getState()
      if (state.interactionPrompt?.includes(promptText)) {
        state.setInteractionPrompt(null)
      }
    }
  }, [promptText])

  useFrame((state) => {
    if (!ref.current) return
    let objPos = position ? new THREE.Vector3(...position) : new THREE.Vector3()
    if (targetRef && targetRef.current) {
      const trans = targetRef.current.translation()
      objPos.set(trans.x, trans.y, trans.z)
    }

    // Measure from the player, not the camera. The third-person camera trails
    // ~6.3 units behind, so a camera-origin check could never match an NPC the
    // player was walking towards. Fall back to the camera before the player
    // has published a position.
    const origin = playerPosition.valid
      ? originVec.set(playerPosition.x, playerPosition.y, playerPosition.z)
      : state.camera.position

    const distance = origin.distanceTo(objPos)

    if (distance <= interactionDistance) {
      // Register every frame so the nearest candidate stays accurate when
      // several interactables overlap.
      InteractionRegistry.set(keyRef.current, distance, () => onInteractRef.current())
    } else {
      InteractionRegistry.clear(keyRef.current)
    }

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

  return (
    <group ref={ref} position={position || [0, 0, 0]}>
      {children}
    </group>
  )
}
