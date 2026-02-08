// Phase 3 stub -- microphone pitch detection pipeline

export interface DetectedNote {
  frequency: number
  pitch: string
  duration: number
  confidence: number
}

export class PitchDetectorEngine {
  start(): Promise<void> {
    throw new Error('Not implemented: Phase 3')
  }

  stop(): DetectedNote[] {
    throw new Error('Not implemented: Phase 3')
  }
}
