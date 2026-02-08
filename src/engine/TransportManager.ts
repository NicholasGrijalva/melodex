import * as Tone from 'tone'

const transport = Tone.getTransport()

export const transportManager = {
  play(): void {
    transport.start()
  },

  pause(): void {
    transport.pause()
  },

  stop(): void {
    transport.stop()
    transport.position = 0
  },

  get isPlaying(): boolean {
    return transport.state === 'started'
  },

  get isPaused(): boolean {
    return transport.state === 'paused'
  },

  setBpm(bpm: number): void {
    transport.bpm.value = bpm
  },

  getBpm(): number {
    return transport.bpm.value
  },

  setLoop(enabled: boolean, start?: string, end?: string): void {
    transport.loop = enabled
    if (start !== undefined) transport.loopStart = start
    if (end !== undefined) transport.loopEnd = end
  },

  setTimeSignature(numerator: number, denominator: number): void {
    transport.timeSignature = [numerator, denominator]
  },

  getPosition(): string {
    return transport.position as string
  },

  scheduleRepeat(
    callback: (time: number) => void,
    interval: string,
  ): number {
    return transport.scheduleRepeat(callback, interval)
  },

  clear(eventId: number): void {
    transport.clear(eventId)
  },
}
