# Melodex Project Instructions

## What This Is

AI-powered programmatic music creation app. Users chat with Claude to create music via structured tool_use calls that drive a Tone.js audio engine. See `SPEC.md` for full spec with code references.

## Phase Status

- Phase 1 (Core Engine): DONE -- Tone.js engine, Zustand store, transport controls
- Phase 2 (AI Integration): TODO -- Claude API, tool executor, chat UI
- Phase 3 (Voice & Pitch): TODO -- speech-to-text, pitch detection
- Phase 4 (Polish): TODO -- visualizer, virtual keyboard, MIDI, track controls

## Key Architecture

**Store drives engine.** `musicStore.addTrack()` updates Zustand AND calls `audioEngine.createTrack()`. Engine is a side-effect of state changes.

| Layer | File | Role |
|---|---|---|
| Types | `src/types/music.ts` | All interfaces: Project, Track, Note, InstrumentConfig |
| Engine | `src/engine/AudioEngine.ts` | Singleton, manages TrackEngine instances |
| Engine | `src/engine/TrackEngine.ts` | Per-track: synth creation, note scheduling, effects chain |
| Engine | `src/engine/TransportManager.ts` | Wrapper over `Tone.getTransport()` |
| Store | `src/store/musicStore.ts` | Zustand: state + engine side-effects |
| UI | `src/components/workspace/TransportControls.tsx` | Play/pause/stop/BPM/loop |

## Conventions

- **Tailwind v4 CSS-first**: No `tailwind.config.js`. Theme tokens in `src/styles/globals.css` via `@theme {}`.
- **Path alias**: `@/` -> `src/` (tsconfig + vite.config)
- **No `any`** except at Tone.js synth constructor boundary (`TrackEngine.createSynth`)
- **`import type`** for type-only imports (`verbatimModuleSyntax` enabled)
- **No uuid package**: Use `crypto.randomUUID()`
- **Volume**: 0-1 scale in state, converted to dB via `volumeToDb()` before passing to Tone.js Channel

## Running

```bash
npm run dev    # Vite dev server at localhost:5173
npm run build  # Production build
```

## Stub Pattern

Phase 2-4 files exist as typed stubs. Pattern:
```ts
export interface SomeType { ... }
export function doThing(): void { throw new Error('Not implemented: Phase N') }
```

Replace stubs with real implementations phase by phase.
