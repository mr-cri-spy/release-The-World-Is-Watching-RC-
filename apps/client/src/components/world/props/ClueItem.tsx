import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RigidBody, RapierRigidBody } from '@react-three/rapier'
import { Interactable } from '../../interaction/Interactable'
import { useGameState, WorldClue } from '../../../store/useGameState'
import { ClueSystem } from '../../../simulation/ClueSystem'

export function ClueItem({ clue }: { clue: WorldClue }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const bodyRef = useRef<RapierRigidBody>(null)

  useFrame((state) => {
    if (!meshRef.current) return
    const time = state.clock.getElapsedTime()
    // Hover and spin
    meshRef.current.position.y = clue.position[1] + Math.sin(time * 2) * 0.2 + 0.3
    meshRef.current.rotation.y += 0.02
    meshRef.current.rotation.x += 0.01
  })

  return (
    <group position={clue.position}>
      <Interactable
        targetRef={bodyRef}
        promptText="[INVESTIGATE] Unusual item..."
        interactionDistance={3}
        onInteract={() => {
          // Route through ClueSystem so the Journal's playerKnowledge.clues stays
          // the single record of what the player knows. It generates the id and
          // timestamp and de-duplicates by summary.
          ClueSystem.addClue(
            'Physical Evidence',
            undefined,
            clue.description,
            'High',
            [clue.secretId]
          )
          useGameState.getState().discoverSecret(clue.secretId)
          useGameState.getState().removeClue(clue.id)
          // Also show a generic alert/prompt using the identity card system temporarily to provide UI feedback
          useGameState.getState().showIdentityCard("Clue Discovered", clue.description)
        }}
      >
        <RigidBody type="fixed" ref={bodyRef} colliders="cuboid" sensor>
          <mesh ref={meshRef} castShadow>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial 
              color="#9d4edd" 
              emissive="#9d4edd" 
              emissiveIntensity={0.8}
              roughness={0.2} 
            />
          </mesh>
        </RigidBody>
      </Interactable>
    </group>
  )
}
