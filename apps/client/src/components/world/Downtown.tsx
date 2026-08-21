import { RigidBody } from '@react-three/rapier'
import { ModularBuilding } from './buildings/ModularBuilding'
import { Tree } from './props/Tree'
import { Bench } from './props/Bench'
import { StreetLamp } from './props/StreetLamp'
import { ClueItem } from './props/ClueItem'
import { useGameState, WorldClue } from '../../store/useGameState'

export function Downtown() {
  const worldClues = useGameState(state => state.worldClues)

  return (
    <group>
      {/* Ground / Street */}
      <RigidBody type="fixed" name="ground">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[100, 1, 100]} />
          <meshStandardMaterial color="#2b2b2b" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* Sidewalk */}
      <RigidBody type="fixed" name="sidewalk">
        <mesh position={[0, 0.1, -10]} receiveShadow>
          <boxGeometry args={[60, 0.2, 8]} />
          <meshStandardMaterial color="#7a7a7a" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Modular Buildings */}
      <ModularBuilding position={[-15, 3.5, -16]} width={10} height={7} depth={10} color="#f4f1de" type="Cafe" name="Cafe" />
      <ModularBuilding position={[0, 5, -16]} width={12} height={10} depth={10} color="#e07a5f" type="Store" name="ConvenienceStore" />
      <ModularBuilding position={[15, 8, -16]} width={14} height={16} depth={10} color="#3d405b" type="Office" name="OfficeBuilding" />
      <ModularBuilding position={[-20, 10, 15]} width={16} height={20} depth={12} color="#81b29a" type="Apartment" name="ApartmentBlock" rotation={[0, Math.PI, 0]} />
      <ModularBuilding position={[0, 6, 15]} width={12} height={12} depth={12} color="#f2cc8f" type="Apartment" name="SmallApartment" rotation={[0, Math.PI, 0]} />

      {/* Small Park Ground */}
      <RigidBody type="fixed" name="park_ground">
        <mesh position={[15, 0.05, 10]} receiveShadow>
          <boxGeometry args={[25, 0.15, 25]} />
          <meshStandardMaterial color="#588157" roughness={1} />
        </mesh>
      </RigidBody>

      {/* Park Vegetation */}
      <Tree position={[10, 0.15, 5]} scale={1.2} />
      <Tree position={[20, 0.15, 15]} scale={1.5} />
      <Tree position={[18, 0.15, 5]} scale={1.1} />
      <Tree position={[8, 0.15, 18]} scale={1.3} />
      
      {/* Street Trees */}
      <Tree position={[-18, 0.15, -4]} scale={0.9} />
      <Tree position={[-5, 0.15, -4]} scale={1} />
      <Tree position={[8, 0.15, -4]} scale={1.1} />
      
      {/* Street Furniture */}
      <Bench position={[12, 0.15, 12]} rotation={[0, -Math.PI / 4, 0]} />
      <Bench position={[18, 0.15, 8]} rotation={[0, Math.PI / 3, 0]} />
      <Bench position={[-12, 0.15, -12]} rotation={[0, 0, 0]} />
      
      <StreetLamp position={[-20, 0.15, -5]} />
      <StreetLamp position={[0, 0.15, -5]} />
      <StreetLamp position={[20, 0.15, -5]} />
      <StreetLamp position={[20, 0.15, 20]} />

      {/* Dynamic Physical Clues */}
      {worldClues.map((clue: WorldClue) => (
        <ClueItem key={clue.id} clue={clue} />
      ))}
    </group>
  )
}
