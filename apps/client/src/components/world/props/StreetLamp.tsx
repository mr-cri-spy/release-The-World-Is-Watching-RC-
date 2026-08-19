import { RigidBody } from '@react-three/rapier'
import { useGameState } from '../../../store/useGameState'

export function StreetLamp({ position }: { position: [number, number, number] }) {
  const worldTime = useGameState(state => state.worldTime)
  const isNight = worldTime < 6 * 60 || worldTime > 18 * 60

  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <group>
        {/* Base */}
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.3, 0.5]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Pole */}
        <mesh position={[0, 2.5, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.1, 4.5]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Head */}
        <mesh position={[0.5, 4.8, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05, 0.1, 1]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Light Bulb Enclosure */}
        <mesh position={[0.8, 4.7, 0]}>
          <boxGeometry args={[0.4, 0.2, 0.3]} />
          <meshStandardMaterial 
            color={isNight ? '#ffe066' : '#cccccc'} 
            emissive={isNight ? '#ffe066' : '#000000'}
            emissiveIntensity={isNight ? 2 : 0}
          />
        </mesh>
        
        {/* Point light for actual illumination */}
        {isNight && (
          <pointLight position={[0.8, 4.5, 0]} intensity={1.5} distance={15} color="#ffe066" castShadow />
        )}
      </group>
    </RigidBody>
  )
}
