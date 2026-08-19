export const AudioSystem = {
  ctx: null as AudioContext | null,
  masterGain: null as GainNode | null,
  ambientNode: null as AudioBufferSourceNode | null,

  init: () => {
    if (typeof window === 'undefined') return
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext
    if (!AudioContextClass) return
    
    AudioSystem.ctx = new AudioContextClass()
    AudioSystem.masterGain = AudioSystem.ctx.createGain()
    AudioSystem.masterGain.gain.value = 0.3
    AudioSystem.masterGain.connect(AudioSystem.ctx.destination)
    
    AudioSystem.startAmbient()
  },

  startAmbient: () => {
    if (!AudioSystem.ctx || !AudioSystem.masterGain) return
    const bufferSize = AudioSystem.ctx.sampleRate * 2
    const buffer = AudioSystem.ctx.createBuffer(1, bufferSize, AudioSystem.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    
    // Pink noise approximation
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.96900 * b2 + white * 0.1538520
      b3 = 0.86650 * b3 + white * 0.3104856
      b4 = 0.55000 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.0168980
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
      data[i] *= 0.05 // Soft volume
      b6 = white * 0.115926
    }
    
    AudioSystem.ambientNode = AudioSystem.ctx.createBufferSource()
    AudioSystem.ambientNode.buffer = buffer
    AudioSystem.ambientNode.loop = true
    
    const filter = AudioSystem.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 400
    
    AudioSystem.ambientNode.connect(filter)
    filter.connect(AudioSystem.masterGain)
    AudioSystem.ambientNode.start()
  },

  playUIClick: () => {
    if (!AudioSystem.ctx || !AudioSystem.masterGain) return
    const osc = AudioSystem.ctx.createOscillator()
    const gain = AudioSystem.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(600, AudioSystem.ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(800, AudioSystem.ctx.currentTime + 0.05)
    
    gain.gain.setValueAtTime(0, AudioSystem.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.3, AudioSystem.ctx.currentTime + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.01, AudioSystem.ctx.currentTime + 0.1)
    
    osc.connect(gain)
    gain.connect(AudioSystem.masterGain)
    
    osc.start()
    osc.stop(AudioSystem.ctx.currentTime + 0.1)
  },

  playFootstep: () => {
    if (!AudioSystem.ctx || !AudioSystem.masterGain) return
    const osc = AudioSystem.ctx.createOscillator()
    const gain = AudioSystem.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(150, AudioSystem.ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(50, AudioSystem.ctx.currentTime + 0.05)
    
    gain.gain.setValueAtTime(0.1, AudioSystem.ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, AudioSystem.ctx.currentTime + 0.05)
    
    osc.connect(gain)
    gain.connect(AudioSystem.masterGain)
    
    osc.start()
    osc.stop(AudioSystem.ctx.currentTime + 0.05)
  },
  
  suspend: () => AudioSystem.ctx?.suspend(),
  resume: () => AudioSystem.ctx?.resume()
}
