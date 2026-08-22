import { useEffect, useRef, useState } from 'react'
import { InteractionRegistry } from '../interaction/interactionRegistry'

// Export global mobile input state so PlayerController can read it
export const mobileInputState = {
  movement: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  isInteracting: false,
}

export function MobileControls() {
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  const joystickRef = useRef<HTMLDivElement>(null)
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 })
  const touchId = useRef<number | null>(null)
  const lookTouchId = useRef<number | null>(null)
  
  const origin = useRef({ x: 0, y: 0 })

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0)
  }, [])

  if (!isTouchDevice) return null

  const handleJoystickDown = (e: React.PointerEvent) => {
    if (touchId.current !== null) return
    touchId.current = e.pointerId
    const rect = joystickRef.current?.getBoundingClientRect()
    if (rect) {
      origin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      updateJoystick(e.clientX, e.clientY)
    }
  }

  const handleJoystickMove = (e: React.PointerEvent) => {
    if (e.pointerId !== touchId.current) return
    updateJoystick(e.clientX, e.clientY)
  }

  const handleJoystickUp = (e: React.PointerEvent) => {
    if (e.pointerId !== touchId.current) return
    touchId.current = null
    setJoystickPos({ x: 0, y: 0 })
    mobileInputState.movement = { x: 0, y: 0 }
  }

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - origin.current.x
    const dy = clientY - origin.current.y
    const distance = Math.min(Math.sqrt(dx * dx + dy * dy), 40) // Max radius 40px
    const angle = Math.atan2(dy, dx)
    
    const nx = Math.cos(angle) * distance
    const ny = Math.sin(angle) * distance
    
    setJoystickPos({ x: nx, y: ny })
    
    // Normalize to -1 to 1 for the game controller
    mobileInputState.movement = { x: nx / 40, y: ny / 40 }
  }

  // Right side of screen for looking
  const handleLookDown = (e: React.PointerEvent) => {
    if (lookTouchId.current !== null) return
    lookTouchId.current = e.pointerId
  }

  const handleLookMove = (e: React.PointerEvent) => {
    if (e.pointerId !== lookTouchId.current) return
    // Very simple look delta
    mobileInputState.look.x += e.movementX * 0.005
    mobileInputState.look.y += e.movementY * 0.005
  }

  const handleLookUp = (e: React.PointerEvent) => {
    if (e.pointerId !== lookTouchId.current) return
    lookTouchId.current = null
  }

  return (
    <div className="absolute inset-0 z-40 flex pointer-events-none">
      {/* Left half: Movement Joystick Area */}
      <div className="w-1/2 h-full pointer-events-auto" />
      
      {/* Right half: Look Area */}
      <div 
        className="w-1/2 h-full pointer-events-auto"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
      />

      {/* Actual Joystick Base UI */}
      <div 
        ref={joystickRef}
        className="absolute bottom-12 left-12 w-24 h-24 bg-white/10 border-2 border-white/20 rounded-full backdrop-blur-sm flex items-center justify-center pointer-events-auto touch-none"
        onPointerDown={handleJoystickDown}
        onPointerMove={handleJoystickMove}
        onPointerUp={handleJoystickUp}
        onPointerCancel={handleJoystickUp}
      >
        {/* Joystick Knob */}
        <div 
          className="w-10 h-10 bg-white/50 rounded-full shadow-lg"
          style={{ transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)` }}
        />
      </div>
      
      {/* Interact Button */}
      <div 
        className="absolute bottom-12 right-12 w-20 h-20 bg-white/10 border-2 border-blue-400/50 rounded-full backdrop-blur-sm flex items-center justify-center pointer-events-auto active:bg-blue-400/30 transition-colors"
        onPointerDown={() => {
          mobileInputState.isInteracting = true
          // Same command the E key routes through — no mobile-only pathway.
          InteractionRegistry.trigger()
        }}
        onPointerUp={() => { mobileInputState.isInteracting = false }}
      >
        <span className="font-bold text-white tracking-widest text-sm">ACT</span>
      </div>
    </div>
  )
}
