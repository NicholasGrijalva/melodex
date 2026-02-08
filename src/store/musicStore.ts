import { create } from 'zustand'
import type { Track, Project } from '@/types/music'
import { audioEngine } from '@/engine/AudioEngine'
import { transportManager } from '@/engine/TransportManager'

interface MusicState {
  project: Project
  tracks: Track[]
  isPlaying: boolean
  bpm: number
  currentPosition: string
  loop: boolean
}

interface MusicActions {
  updateProject: (updates: Partial<Project>) => void
  addTrack: (track: Track) => void
  removeTrack: (trackId: string) => void
  updateTrack: (trackId: string, updates: Partial<Track>) => void
  addNotes: (trackId: string, notes: Track['notes']) => void
  clearNotes: (trackId: string) => void
  play: () => Promise<void>
  pause: () => void
  stop: () => void
  setBpm: (bpm: number) => void
  toggleLoop: () => void
  syncPosition: (position: string) => void
  getLatestTrackId: () => string | undefined
  loadDemo: () => void
}

const DEFAULT_PROJECT: Project = {
  id: crypto.randomUUID(),
  name: 'Untitled',
  key: 'C',
  scale: 'major',
  bpm: 120,
  timeSignature: [4, 4],
}

function volumeToDb(volume: number): number {
  if (volume <= 0) return -Infinity
  return 20 * Math.log10(volume)
}

export const useMusicStore = create<MusicState & MusicActions>()((set, get) => ({
  project: { ...DEFAULT_PROJECT },
  tracks: [],
  isPlaying: false,
  bpm: 120,
  currentPosition: '0:0:0',
  loop: true,

  updateProject: (updates) => {
    set((state) => ({
      project: { ...state.project, ...updates },
    }))
    if (updates.bpm !== undefined) {
      transportManager.setBpm(updates.bpm)
      set({ bpm: updates.bpm })
    }
    if (updates.timeSignature) {
      transportManager.setTimeSignature(
        updates.timeSignature[0],
        updates.timeSignature[1],
      )
    }
  },

  addTrack: (track) => {
    const engine = audioEngine.createTrack(track.id, track.instrument)

    // Apply volume/pan/mute
    engine.setVolume(volumeToDb(track.volume))
    engine.setPan(track.pan)
    engine.setMute(track.muted)

    // Schedule notes if any
    if (track.notes.length > 0) {
      engine.scheduleNotes(track.notes)
    }

    set((state) => ({ tracks: [...state.tracks, track] }))
  },

  removeTrack: (trackId) => {
    audioEngine.removeTrack(trackId)
    set((state) => ({
      tracks: state.tracks.filter((t) => t.id !== trackId),
    }))
  },

  updateTrack: (trackId, updates) => {
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, ...updates } : t,
      ),
    }))
    const engine = audioEngine.getTrack(trackId)
    if (engine) {
      if (updates.volume !== undefined) engine.setVolume(volumeToDb(updates.volume))
      if (updates.pan !== undefined) engine.setPan(updates.pan)
      if (updates.muted !== undefined) engine.setMute(updates.muted)
    }
  },

  addNotes: (trackId, notes) => {
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, notes: [...t.notes, ...notes] } : t,
      ),
    }))
    const track = get().tracks.find((t) => t.id === trackId)
    const engine = audioEngine.getTrack(trackId)
    if (track && engine) {
      engine.scheduleNotes(track.notes)
    }
  },

  clearNotes: (trackId) => {
    set((state) => ({
      tracks: state.tracks.map((t) =>
        t.id === trackId ? { ...t, notes: [] } : t,
      ),
    }))
    const engine = audioEngine.getTrack(trackId)
    if (engine) {
      engine.scheduleNotes([])
    }
  },

  play: async () => {
    await audioEngine.ensureStarted()
    transportManager.play()
    set({ isPlaying: true })
  },

  pause: () => {
    transportManager.pause()
    set({ isPlaying: false })
  },

  stop: () => {
    transportManager.stop()
    set({ isPlaying: false, currentPosition: '0:0:0' })
  },

  setBpm: (bpm) => {
    const clamped = Math.max(20, Math.min(300, bpm))
    transportManager.setBpm(clamped)
    set({ bpm: clamped })
    set((state) => ({
      project: { ...state.project, bpm: clamped },
    }))
  },

  toggleLoop: () => {
    const newLoop = !get().loop
    transportManager.setLoop(newLoop, '0:0:0', '4m')
    set({ loop: newLoop })
  },

  syncPosition: (position) => {
    set({ currentPosition: position })
  },

  getLatestTrackId: () => {
    const tracks = get().tracks
    return tracks.length > 0 ? tracks[tracks.length - 1].id : undefined
  },

  loadDemo: () => {
    // Clear existing tracks
    const currentTracks = get().tracks
    for (const t of currentTracks) {
      get().removeTrack(t.id)
    }

    // Set project
    get().updateProject({
      name: 'Demo',
      bpm: 120,
      key: 'C',
      scale: 'major',
      timeSignature: [4, 4],
    })

    // Set transport loop
    transportManager.setLoop(true, '0:0:0', '4m')
    set({ loop: true })

    // Create melody track -- 4 bars of C major
    get().addTrack({
      id: crypto.randomUUID(),
      name: 'Demo Melody',
      instrument: { type: 'synth' },
      notes: [
        // Bar 1: ascending
        { pitch: 'C4', startTime: '0:0:0', duration: '8n', velocity: 0.8 },
        { pitch: 'D4', startTime: '0:0:2', duration: '8n', velocity: 0.7 },
        { pitch: 'E4', startTime: '0:1:0', duration: '8n', velocity: 0.8 },
        { pitch: 'F4', startTime: '0:1:2', duration: '8n', velocity: 0.7 },
        { pitch: 'G4', startTime: '0:2:0', duration: '4n', velocity: 0.9 },
        { pitch: 'E4', startTime: '0:3:0', duration: '4n', velocity: 0.7 },
        // Bar 2: descending with rhythm
        { pitch: 'A4', startTime: '1:0:0', duration: '4n', velocity: 0.85 },
        { pitch: 'G4', startTime: '1:1:0', duration: '8n', velocity: 0.7 },
        { pitch: 'F4', startTime: '1:1:2', duration: '8n', velocity: 0.7 },
        { pitch: 'E4', startTime: '1:2:0', duration: '4n', velocity: 0.8 },
        { pitch: 'D4', startTime: '1:3:0', duration: '4n', velocity: 0.75 },
        // Bar 3: arpeggiated
        { pitch: 'C4', startTime: '2:0:0', duration: '4n', velocity: 0.8 },
        { pitch: 'E4', startTime: '2:1:0', duration: '4n', velocity: 0.8 },
        { pitch: 'G4', startTime: '2:2:0', duration: '4n', velocity: 0.9 },
        { pitch: 'C5', startTime: '2:3:0', duration: '4n', velocity: 0.85 },
        // Bar 4: resolution
        { pitch: 'B4', startTime: '3:0:0', duration: '4n', velocity: 0.7 },
        { pitch: 'A4', startTime: '3:1:0', duration: '4n', velocity: 0.75 },
        { pitch: 'G4', startTime: '3:2:0', duration: '2n', velocity: 0.9 },
      ],
      effects: [],
      volume: 0.8,
      pan: 0,
      muted: false,
      solo: false,
    })
  },
}))
