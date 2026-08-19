import { RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'

export function Tree({ position, scale = 1 }: { position: [number, number, number], scale?: number }) {
  // Randomize rotation slightly for organic feel
  const rotationY = useMemo(() => Math.random() * Math.PI * 2, [])

  return (
    <RigidBody type="fixed" position={position} rotation={[0, rotationY, 0]} colliders="hull">
      <group scale={scale}>
        {/* Trunk */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.3, 3]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} />
        </mesh>
        {/* Leaves (Stylized Low Poly Spheres) */}
        <mesh position={[0, 3.5, 0]} castShadow>
          <icosahedronGeometry args={[1.5, 1]} />
          <meshStandardMaterial color="#3a5a40" roughness={0.8} />
        </mesh>
        <mesh position={[0.8, 2.8, 0.5]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#588157" roughness={0.8} />
        </mesh>
        <mesh position={[-0.6, 3, -0.6]} castShadow>
          <icosahedronGeometry args={[1.2, 1]} />
          <meshStandardMaterial color="#4a7c59" roughness={0.8} />
        </mesh>
      </group>
    </RigidBody>
  )
}
