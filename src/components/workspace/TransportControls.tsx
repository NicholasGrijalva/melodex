import { useEffect } from 'react'
import { useMusicStore } from '@/store/musicStore'
import { transportManager } from '@/engine/TransportManager'

export function TransportControls() {
  const isPlaying = useMusicStore((s) => s.isPlaying)
  const bpm = useMusicStore((s) => s.bpm)
  const currentPosition = useMusicStore((s) => s.currentPosition)
  const loop = useMusicStore((s) => s.loop)
  const tracks = useMusicStore((s) => s.tracks)
  const play = useMusicStore((s) => s.play)
  const pause = useMusicStore((s) => s.pause)
  const stop = useMusicStore((s) => s.stop)
  const setBpm = useMusicStore((s) => s.setBpm)
  const toggleLoop = useMusicStore((s) => s.toggleLoop)
  const loadDemo = useMusicStore((s) => s.loadDemo)

  // Sync transport position to store for UI display
  useEffect(() => {
    const id = transportManager.scheduleRepeat(() => {
      useMusicStore.getState().syncPosition(transportManager.getPosition())
    }, '8n')

    return () => {
      transportManager.clear(id)
    }
  }, [])

  // Format position: "0:2:1.5432" -> "0:2:1"
  const displayPosition = currentPosition.replace(/(\d+:\d+:\d+).*/, '$1')

  return (
    <div className="space-y-4">
      {/* Transport bar */}
      <div className="flex items-center gap-3 p-4 bg-surface rounded-lg border border-border">
        {/* Stop */}
        <button
          onClick={stop}
          className="px-3 py-2 text-sm font-medium bg-surface-raised hover:bg-border
                     rounded transition-colors text-text"
        >
          Stop
        </button>

        {/* Play / Pause */}
        <button
          onClick={isPlaying ? pause : play}
          className="px-4 py-2 text-sm font-bold bg-accent hover:bg-accent-hover
                     text-white rounded transition-colors min-w-[80px]"
        >
          {isPlaying ? 'Pause' : 'Play'}
        </button>

        {/* BPM */}
        <div className="flex items-center gap-2 ml-2">
          <label className="text-xs text-text-dim uppercase tracking-wide">BPM</label>
          <input
            type="number"
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            min={20}
            max={300}
            className="w-16 px-2 py-1 text-sm text-center bg-surface-raised border border-border
                       rounded text-text focus:outline-none focus:border-accent"
          />
        </div>

        {/* Loop toggle */}
        <button
          onClick={toggleLoop}
          className={`px-3 py-2 text-sm rounded transition-colors border ${
            loop
              ? 'bg-accent-dim border-accent text-white'
              : 'bg-surface-raised border-border text-text-dim hover:text-text'
          }`}
        >
          Loop
        </button>

        {/* Position */}
        <span className="font-mono text-sm text-text-dim ml-auto tabular-nums">
          {displayPosition}
        </span>
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-4">
        <button
          onClick={loadDemo}
          className="px-4 py-2 text-sm bg-accent hover:bg-accent-hover
                     text-white rounded transition-colors"
        >
          Load Demo
        </button>

        {tracks.length > 0 && (
          <span className="text-xs text-text-dim">
            {tracks.length} track{tracks.length !== 1 ? 's' : ''} loaded
          </span>
        )}
      </div>

      {/* Track list (minimal for Phase 1) */}
      {tracks.length > 0 && (
        <div className="p-4 bg-surface rounded-lg border border-border">
          <h3 className="text-xs text-text-dim uppercase tracking-wide mb-3">Tracks</h3>
          <div className="space-y-2">
            {tracks.map((track) => (
              <div
                key={track.id}
                className="flex items-center gap-3 px-3 py-2 bg-surface-raised rounded text-sm"
              >
                <span className="text-text font-medium">{track.name}</span>
                <span className="text-text-dim text-xs">{track.instrument.type}</span>
                <span className="text-text-dim text-xs ml-auto">
                  {track.notes.length} notes
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
