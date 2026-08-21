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
  const mood = npcState.mood
  const actionTargetId = npcState.actionTargetId

  // If there's an active target NPC for this action (e.g. going to talk to an enemy/friend), fetch their location directly from state.
  const targetNpcState = actionTargetId ? useGameState(state => state.npcs[actionTargetId]) : null
  const finalTargetLocation = (targetNpcState && targetNpcState.position) ? targetNpcState.position : targetLocation

  useFrame(() => {
    if (!rigidBody.current) return
    const pos = rigidBody.current.translation()
    
    // Simple steering behavior towards target location
    const target = new THREE.Vector3(...finalTargetLocation)
    const current = new THREE.Vector3(pos.x, pos.y, pos.z)
    
    const distance = current.distanceTo(target)
    // If pursuing a target NPC, get closer (distance 1.5) instead of just stopping far away
    const stopDistance = actionTargetId ? 1.5 : 1.0

    if (distance > stopDistance) {
      const direction = target.sub(current).normalize()
      
      // Speed scales with mood
      let speed = 2
      if (mood === 'angry') speed = 3
      if (mood === 'sad') speed = 1
      if (mood === 'stressed') speed = 2.5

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
        <Humanoid color={profile.color} action={action} mood={mood} targetRef={rigidBody} />
      </RigidBody>
    </Interactable>
  )
}
