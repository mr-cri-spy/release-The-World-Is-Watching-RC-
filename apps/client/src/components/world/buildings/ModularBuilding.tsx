import { RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import * as THREE from 'three'
import { useGameState } from '../../../store/useGameState'

interface ModularBuildingProps {
  position: [number, number, number]
  width: number
  height: number
  depth: number
  color: string
  type: 'Apartment' | 'Office' | 'Store' | 'Cafe' | 'Police'
  name: string
  rotation?: [number, number, number]
}

export function ModularBuilding({ position, width, height, depth, color, type, name, rotation = [0,0,0] }: ModularBuildingProps) {
  const worldTime = useGameState(state => state.worldTime)
  const isNight = worldTime < 6 * 60 || worldTime > 18 * 60

  // Procedurally generate window positions
  const windows = useMemo(() => {
    const wins = []
    const floors = Math.floor(height / 3) - 1
    const cols = Math.floor(width / 3)
    
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2 + 0.5) * 3
        const y = (f + 1) * 3 - height / 2 + 1.5
        const z = depth / 2 + 0.05
        
        // Randomly assign lights on state
        const isLightOn = Math.random() > 0.6
        wins.push({ x, y, z, isLightOn })
      }
    }
    return wins
  }, [width, height, depth])

  return (
    <RigidBody type="fixed" name={name} colliders="cuboid" position={position} rotation={rotation}>
      {/* Main Building Block */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>

      {/* Roof Parapet */}
      <mesh position={[0, height / 2 + 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[width + 0.2, 0.5, depth + 0.2]} />
        <meshStandardMaterial color={`#${new THREE.Color(color).multiplyScalar(0.8).getHexString()}`} roughness={0.9} />
      </mesh>

      {/* Ground Floor Storefront / Entrance */}
      {type === 'Store' || type === 'Cafe' ? (
        <group position={[0, -height / 2 + 1.5, depth / 2 + 0.1]}>
          {/* Awning */}
          <mesh position={[0, 1.5, 0.5]} rotation={[Math.PI / 4, 0, 0]} castShadow>
            <boxGeometry args={[width - 1, 0.2, 1.5]} />
            <meshStandardMaterial color={type === 'Cafe' ? '#d90429' : '#023e8a'} />
          </mesh>
          {/* Glass Front */}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[width - 2, 2.5, 0.1]} />
            <meshStandardMaterial color="#87CEEB" transparent opacity={0.6} roughness={0.1} />
          </mesh>
        </group>
      ) : (
        <group position={[0, -height / 2 + 1.5, depth / 2 + 0.1]}>
          {/* Standard Entrance Door */}
          <mesh position={[0, -0.5, 0]}>
            <boxGeometry args={[2, 2.5, 0.2]} />
            <meshStandardMaterial color="#2b2d42" />
          </mesh>
        </group>
      )}

      {/* Windows */}
      {windows.map((w, i) => (
        <mesh key={i} position={[w.x, w.y, w.z]}>
          <boxGeometry args={[1.5, 1.5, 0.1]} />
          <meshStandardMaterial 
            color={isNight && w.isLightOn ? '#ffea00' : '#4a4e69'} 
            emissive={isNight && w.isLightOn ? '#ffea00' : '#000000'}
            emissiveIntensity={isNight && w.isLightOn ? 0.8 : 0}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>
      ))}
    </RigidBody>
  )
}
