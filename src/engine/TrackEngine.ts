import * as Tone from 'tone'
import type { InstrumentConfig, Note } from '@/types/music'

// Union of all synth types we create -- they all support triggerAttackRelease
type SynthInstance =
  | Tone.PolySynth<Tone.Synth>
  | Tone.PolySynth<Tone.FMSynth>
  | Tone.PolySynth<Tone.AMSynth>
  | Tone.PolySynth<Tone.MonoSynth>
  | Tone.MembraneSynth
  | Tone.MetalSynth
  | Tone.MonoSynth
  | Tone.PluckSynth
  | Tone.DuoSynth

export class TrackEngine {
  readonly id: string
  private synth: SynthInstance
  private part: Tone.Part | null = null
  private channel: Tone.Channel

  constructor(id: string, config: InstrumentConfig) {
    this.id = id
    this.synth = this.createSynth(config)
    this.channel = new Tone.Channel({ volume: 0, pan: 0 }).toDestination()
    this.synth.connect(this.channel)
  }

  private createSynth(config: InstrumentConfig): SynthInstance {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const opts = (config.options ?? {}) as any

    switch (config.type) {
      case 'synth':
        return new Tone.PolySynth(Tone.Synth, opts)
      case 'fm-synth':
        return new Tone.PolySynth(Tone.FMSynth, opts)
      case 'am-synth':
        return new Tone.PolySynth(Tone.AMSynth, opts)
      case 'mono-synth':
        return new Tone.PolySynth(Tone.MonoSynth, opts)
      case 'membrane-synth':
        return new Tone.MembraneSynth(opts)
      case 'metal-synth':
        return new Tone.MetalSynth(opts)
      case 'pluck-synth':
        return new Tone.PluckSynth(opts)
      case 'duo-synth':
        return new Tone.DuoSynth(opts)
      case 'sampler':
        // Sampler requires URLs -- fall back to basic synth for now
        return new Tone.PolySynth(Tone.Synth)
      default:
        return new Tone.PolySynth(Tone.Synth)
    }
  }

  scheduleNotes(notes: Note[]): void {
    if (this.part) {
      this.part.dispose()
      this.part = null
    }

    if (notes.length === 0) return

    const synth = this.synth
    this.part = new Tone.Part(
      (time, note: { pitch: string; duration: string; velocity: number }) => {
        if ('triggerAttackRelease' in synth) {
          synth.triggerAttackRelease(
            note.pitch,
            note.duration,
            time,
            note.velocity,
          )
        }
      },
      notes.map((n) => ({
        time: n.startTime,
        pitch: n.pitch,
        duration: n.duration,
        velocity: n.velocity ?? 0.8,
      })),
    )

    this.part.start(0)
    this.part.loop = true
    this.part.loopEnd = '4m'
  }

  setLoopEnd(loopEnd: string): void {
    if (this.part) {
      this.part.loopEnd = loopEnd
    }
  }

  setVolume(db: number): void {
    this.channel.volume.value = db
  }

  setPan(pan: number): void {
    this.channel.pan.value = pan
  }

  setMute(muted: boolean): void {
    this.channel.mute = muted
  }

  dispose(): void {
    this.part?.dispose()
    this.synth.dispose()
    this.channel.dispose()
  }
}
