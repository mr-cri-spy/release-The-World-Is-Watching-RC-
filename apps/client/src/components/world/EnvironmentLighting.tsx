import { useGameState } from '../../store/useGameState'
import { Sky } from '@react-three/drei'
import * as THREE from 'three'
import { useMemo } from 'react'

export function EnvironmentLighting() {
  const worldTime = useGameState(state => state.worldTime)
  const hour = worldTime / 60

  // Calculate sun position
  // Sunrise at 6:00, noon at 12:00, sunset at 18:00
  // Map hour 6-18 to angle 0-PI for the sun
  let sunAngle = 0
  if (hour >= 6 && hour <= 18) {
    sunAngle = ((hour - 6) / 12) * Math.PI
  } else if (hour > 18) {
    sunAngle = Math.PI + ((hour - 18) / 12) * Math.PI
  } else {
    sunAngle = Math.PI + ((hour + 6) / 12) * Math.PI
  }

  // Sun vector for Sky component
  const sunPosition = useMemo(() => {
    const x = Math.cos(sunAngle) * 50
    const y = Math.sin(sunAngle) * 50
    const z = Math.cos(sunAngle) * 20 // Slight tilt
    return new THREE.Vector3(x, y, z)
  }, [sunAngle])

  // Lighting intensities
  const isDay = hour > 6 && hour < 18
  const isTwilight = (hour >= 5.5 && hour <= 6.5) || (hour >= 17.5 && hour <= 18.5)
  
  let ambientIntensity = 0.2
  if (isDay) ambientIntensity = 0.7
  else if (isTwilight) ambientIntensity = 0.4

  let sunIntensity = 0
  if (isDay) sunIntensity = Math.sin(((hour - 6) / 12) * Math.PI) * 1.5

  // Fog color based on time
  let fogColor = '#0B0B1A'
  if (isDay) fogColor = '#87CEEB'
  else if (hour > 17 && hour < 19) fogColor = '#ff7e67' // Sunset orange
  else if (hour > 5 && hour < 7) fogColor = '#ffb5a7' // Sunrise pink

  return (
    <group>
      <fog attach="fog" args={[fogColor, 20, 100]} />
      <Sky 
        sunPosition={sunPosition} 
        turbidity={isTwilight ? 10 : 2} 
        rayleigh={isTwilight ? 3 : 1} 
        mieCoefficient={0.005} 
        mieDirectionalG={0.8} 
      />
      <ambientLight intensity={ambientIntensity} color={isTwilight ? '#ffb5a7' : '#ffffff'} />
      <directionalLight
        castShadow
        position={[sunPosition.x, sunPosition.y, sunPosition.z]}
        intensity={sunIntensity}
        color={isTwilight ? '#ffd166' : '#ffffff'}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-camera-near={0.5}
        shadow-camera-far={150}
        shadow-bias={-0.0001}
      />
    </group>
  )
}
