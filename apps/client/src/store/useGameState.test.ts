import { describe, it, expect, beforeEach } from 'vitest'
import { useGameState } from './useGameState'

describe('useGameState', () => {
  beforeEach(() => {
    // Reset state before each test
    useGameState.setState({
      worldTime: 8 * 60,
      timeSpeed: 1,
      isPaused: false,
      interactionPrompt: null,
      npcs: {}
    })
  })

  it('should advance time correctly', () => {
    const { advanceTime } = useGameState.getState()
    
    advanceTime(60) // Advance 1 hour
    
    expect(useGameState.getState().worldTime).toBe(9 * 60)
  })

  it('should roll over to 0 after 1440 minutes (24 hours)', () => {
    const { advanceTime } = useGameState.getState()
    
    advanceTime(16 * 60) // Advance 16 hours -> 24:00 (00:00)
    
    expect(useGameState.getState().worldTime).toBe(0)
  })

  it('should not advance time if paused', () => {
    const { advanceTime, setPaused } = useGameState.getState()
    
    setPaused(true)
    advanceTime(60)
    
    expect(useGameState.getState().worldTime).toBe(8 * 60) // Unchanged
  })

  it('should respect timeSpeed multiplier', () => {
    const { advanceTime, setTimeSpeed } = useGameState.getState()
    
    setTimeSpeed(5)
    advanceTime(10) // 10 minutes * 5 = 50 minutes
    
    expect(useGameState.getState().worldTime).toBe(8 * 60 + 50)
  })
})
