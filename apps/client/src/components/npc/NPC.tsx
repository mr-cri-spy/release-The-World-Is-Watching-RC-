import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RapierRigidBody, RigidBody, CapsuleCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { NPCProfile } from '../../simulation/types'
import { Interactable } from '../interaction/Interactable'
import { useGameState } from '../../store/useGameState'
import { Humanoid } from './Humanoid'
import { DialogueSystem } from '../../simulation/DialogueSystem'

export function NPC({ profile }: { profile: NPCProfile }) {
  const rigidBody = useRef<RapierRigidBody>(null)
  const npcState = useGameState(state => state.npcs[profile.id])
  const hasMet = useGameState(state => state.playerKnowledge.metNPCs?.includes(profile.id))
  
  if (!npcState) return null

  const targetLocation = npcState.destination || profile.homeLocation
  const action = npcState.currentAction

  useFrame(() => {
    if (!rigidBody.current) return
    const pos = rigidBody.current.translation()
    
    // Simple steering behavior towards target location
    const target = new THREE.Vector3(...targetLocation)
    const current = new THREE.Vector3(pos.x, pos.y, pos.z)
    
    const distance = current.distanceTo(target)
    if (distance > 1) {
      const direction = target.sub(current).normalize()
      // Walk speed
      const speed = 2
      rigidBody.current.setLinvel({
        x: direction.x * speed,
        y: rigidBody.current.linvel().y,
        z: direction.z * speed
      }, true)
    } else {
      // Reached destination
      rigidBody.current.setLinvel({ x: 0, y: rigidBody.current.linvel().y, z: 0 }, true)
    }
  })

  return (
    <Interactable 
      targetRef={rigidBody}
      promptText={`[TALK] ${hasMet ? profile.name : 'STRANGER'}`} 
      interactionDistance={3} 
      onInteract={() => {
        if (!hasMet) {
          useGameState.getState().showIdentityCard(profile.name, profile.occupation)
          useGameState.setState(prev => ({
            playerKnowledge: {
              ...prev.playerKnowledge,
              metNPCs: [...prev.playerKnowledge.metNPCs, profile.id]
            }
          }))
        }
        DialogueSystem.interact(profile.id, npcState.position, profile.name)
      }}
    >
      <RigidBody ref={rigidBody} type="dynamic" position={npcState.position || profile.homeLocation} colliders={false} lockRotations>
        <CapsuleCollider args={[0.8, 0.4]} />
        <Humanoid color={profile.color} action={action} targetRef={rigidBody} />
      </RigidBody>
    </Interactable>
  )
}
