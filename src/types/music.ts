// Core music data model -- all interfaces from the Melodex spec

export type MusicalKey =
  | 'C' | 'C#' | 'Db'
  | 'D' | 'D#' | 'Eb'
  | 'E'
  | 'F' | 'F#' | 'Gb'
  | 'G' | 'G#' | 'Ab'
  | 'A' | 'A#' | 'Bb'
  | 'B'

export type Scale =
  | 'major' | 'minor'
  | 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'aeolian' | 'locrian'
  | 'pentatonic' | 'blues' | 'chromatic'
  | 'harmonic-minor' | 'melodic-minor'

export type InstrumentType =
  | 'synth' | 'am-synth' | 'fm-synth'
  | 'membrane-synth' | 'metal-synth'
  | 'pluck-synth' | 'mono-synth' | 'duo-synth'
  | 'sampler'

export type EffectType =
  | 'reverb' | 'delay' | 'chorus' | 'distortion'
  | 'phaser' | 'tremolo' | 'vibrato' | 'filter'
  | 'eq3' | 'compressor' | 'ping-pong-delay'
  | 'auto-wah' | 'bit-crusher'

export interface Project {
  id: string
  name: string
  key: MusicalKey
  scale: Scale
  bpm: number
  timeSignature: [number, number]
}

export interface Note {
  pitch: string           // e.g. "C4", "F#5"
  startTime: string       // Tone.js transport time: "bar:beat:sixteenth"
  duration: string        // Tone.js duration: "4n", "8n", "2n", etc.
  velocity: number        // 0-1
}

export interface InstrumentConfig {
  type: InstrumentType
  options?: Record<string, unknown>
}

export interface Effect {
  type: EffectType
  options: Record<string, unknown>
}

export interface Track {
  id: string
  name: string
  instrument: InstrumentConfig
  notes: Note[]
  effects: Effect[]
  volume: number          // 0-1
  pan: number             // -1 to 1
  muted: boolean
  solo: boolean
}

export interface MusicState {
  project: Project
  isPlaying: boolean
  bpm: number
  currentBeat: number
  tracks: Track[]
  inputMode: 'chat' | 'pitch-detect' | 'midi-keyboard'
}
