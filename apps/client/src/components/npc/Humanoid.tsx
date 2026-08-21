import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import { RapierRigidBody } from '@react-three/rapier'

interface HumanoidProps {
  color: string
  action: string
  mood?: string
  targetRef?: React.RefObject<RapierRigidBody>
  scale?: number
}

export function Humanoid({ color, action, mood = 'calm', targetRef, scale = 1 }: HumanoidProps) {
  const rightArm = useRef<THREE.Group>(null)
  const leftArm = useRef<THREE.Group>(null)
  const rightLeg = useRef<THREE.Group>(null)
  const leftLeg = useRef<THREE.Group>(null)
  const head = useRef<THREE.Mesh>(null)
  const torso = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const time = state.clock.getElapsedTime()
    let speed = 0
    
    if (targetRef?.current) {
      const v = targetRef.current.linvel()
      speed = Math.sqrt(v.x ** 2 + v.z ** 2)
    }
    
    const isWalking = speed > 0.1

    if (isWalking) {
      // Walk animation speed based on mood
      let strideFreq = 10
      let postureOffset = 0
      
      if (mood === 'angry') { strideFreq = 15; postureOffset = 0.2 } // fast, aggressive
      else if (mood === 'sad') { strideFreq = 5; postureOffset = -0.2 } // slow, slumped
      else if (mood === 'stressed') { strideFreq = 12 }
      
      const strideAngle = Math.sin(time * strideFreq) * 0.5
      if (rightArm.current) rightArm.current.rotation.x = strideAngle
      if (leftArm.current) leftArm.current.rotation.x = -strideAngle
      if (rightLeg.current) rightLeg.current.rotation.x = -strideAngle
      if (leftLeg.current) leftLeg.current.rotation.x = strideAngle
      
      // Slight torso bob and posture
      if (torso.current) {
        torso.current.position.y = 1 + Math.abs(Math.sin(time * strideFreq)) * 0.05
        torso.current.rotation.x = THREE.MathUtils.lerp(torso.current.rotation.x, postureOffset, 0.1)
      }
      if (head.current) {
        head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, postureOffset, 0.1)
      }
    } else {
      // Idle animation
      const idleFreq = 2
      const breathScale = 1 + Math.sin(time * idleFreq) * 0.02
      
      // Reset limbs
      if (rightArm.current) rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, 0, 0.1)
      if (leftArm.current) leftArm.current.rotation.x = THREE.MathUtils.lerp(leftArm.current.rotation.x, 0, 0.1)
      if (rightLeg.current) rightLeg.current.rotation.x = THREE.MathUtils.lerp(rightLeg.current.rotation.x, 0, 0.1)
      if (leftLeg.current) leftLeg.current.rotation.x = THREE.MathUtils.lerp(leftLeg.current.rotation.x, 0, 0.1)
      
      if (torso.current) {
        torso.current.scale.set(1, breathScale, 1)
        torso.current.position.y = 1
      }
      
      if (head.current && action.includes('talk')) {
        head.current.rotation.y = Math.sin(time * 5) * 0.2
        head.current.rotation.x = Math.sin(time * 3) * 0.1
      } else if (head.current) {
        head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, 0, 0.1)
        let postureOffset = 0
        if (mood === 'sad') postureOffset = -0.2
        head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, postureOffset, 0.1)
      }
    }
  })

  // Derive some palette from base color
  const skinTone = '#fbcba9'
  const pantsColor = '#2b2d42'

  return (
    <group scale={scale} position={[0, -0.4, 0]}>
      {/* Head */}
      <mesh ref={head} position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color={skinTone} roughness={0.6} />
      </mesh>
      
      {/* Torso */}
      <mesh ref={torso} position={[0, 1, 0]} castShadow>
        <boxGeometry args={[0.5, 0.7, 0.3]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>

      {/* Right Arm */}
      <group ref={rightArm} position={[0.35, 1.3, 0]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <boxGeometry args={[0.15, 0.6, 0.15]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group ref={leftArm} position={[-0.35, 1.3, 0]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <boxGeometry args={[0.15, 0.6, 0.15]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLeg} position={[0.15, 0.6, 0]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <boxGeometry args={[0.2, 0.6, 0.2]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group ref={leftLeg} position={[-0.15, 0.6, 0]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <boxGeometry args={[0.2, 0.6, 0.2]} />
          <meshStandardMaterial color={pantsColor} roughness={0.9} />
        </mesh>
      </group>
    </group>
  )
}
