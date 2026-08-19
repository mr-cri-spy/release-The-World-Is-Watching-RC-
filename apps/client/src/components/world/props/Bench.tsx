import { RigidBody } from '@react-three/rapier'

export function Bench({ position, rotation = [0,0,0] }: { position: [number, number, number], rotation?: [number, number, number] }) {
  return (
    <RigidBody type="fixed" position={position} rotation={rotation} colliders="cuboid">
      <group>
        {/* Seat */}
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[2, 0.1, 0.6]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.7} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, 0.8, -0.25]} rotation={[-0.1, 0, 0]} castShadow>
          <boxGeometry args={[2, 0.4, 0.1]} />
          <meshStandardMaterial color="#8b5a2b" roughness={0.7} />
        </mesh>
        {/* Legs */}
        <mesh position={[-0.8, 0.25, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.6]} />
          <meshStandardMaterial color="#2b2b2b" roughness={0.5} metalness={0.5} />
        </mesh>
        <mesh position={[0.8, 0.25, 0]} castShadow>
          <boxGeometry args={[0.1, 0.5, 0.6]} />
          <meshStandardMaterial color="#2b2b2b" roughness={0.5} metalness={0.5} />
        </mesh>
      </group>
    </RigidBody>
  )
}
