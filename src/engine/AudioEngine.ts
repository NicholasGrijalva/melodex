import * as Tone from 'tone'
import { TrackEngine } from './TrackEngine'
import type { InstrumentConfig } from '@/types/music'

class AudioEngine {
  private static instance: AudioEngine
  private tracks: Map<string, TrackEngine> = new Map()
  private started = false

  private constructor() {}

  static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine()
    }
    return AudioEngine.instance
  }

  async ensureStarted(): Promise<void> {
    if (!this.started) {
      await Tone.start()
      this.started = true
    }
  }

  get isStarted(): boolean {
    return this.started
  }

  createTrack(id: string, config: InstrumentConfig): TrackEngine {
    // Dispose existing if re-creating
    const existing = this.tracks.get(id)
    if (existing) {
      existing.dispose()
    }
    const track = new TrackEngine(id, config)
    this.tracks.set(id, track)
    return track
  }

  getTrack(id: string): TrackEngine | undefined {
    return this.tracks.get(id)
  }

  removeTrack(id: string): void {
    const track = this.tracks.get(id)
    if (track) {
      track.dispose()
      this.tracks.delete(id)
    }
  }

  disposeAll(): void {
    this.tracks.forEach((t) => t.dispose())
    this.tracks.clear()
  }
}

export const audioEngine = AudioEngine.getInstance()
