# Melodex -- Comprehensive Implementation Spec

## Vision

Melodex is a **conversational music creation tool**. Users talk to an AI like they'd talk to a producer: "Give me a dark trap beat", "Add reverb to the lead", "Use the melody I just hummed as the hook." The AI translates natural language into structured `tool_use` calls that drive a Tone.js audio engine. Users hear results immediately and iterate via conversation.

**Core value prop:** "Describe the music in your head. Hear it instantly. Refine it by talking."

**What this is NOT:** Not a DAW. Not a Suno/Udio clone (we synthesize, not generate audio blobs). Not an audio file editor.

**Target users:** (1) Creators who hear music but can't produce it, (2) Producers for rapid prototyping, (3) Developers who think programmatic music is cool.

---

## Architecture

```
User Input (text / voice / hum / MIDI)
         |
         v
   AI Service Layer (Claude API + tool_use)
         |
         v
   Tool Executor (maps tool calls -> store mutations)
         |
    -----+-----
    |         |
    v         v
Zustand    Audio Engine
Store      (Tone.js)
    |         |
    v         v
React UI   Speaker Output
```

**Data flow:** Store drives engine. `musicStore.addTrack()` updates Zustand state AND calls `audioEngine.createTrack()`. The engine is a side-effect of state changes, not the source of truth.

---

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | React + TypeScript + Vite | 19.2 / 5.9 / 7.3 |
| Audio | Tone.js | ^15.0.4 (resolves 15.1.22) |
| State | Zustand | ^5.0.0 |
| AI | Claude API (tool_use) | anthropic-version: 2023-06-01 |
| Backend | Hono proxy | ^4.0.0 |
| Pitch Detection | pitchfinder (YIN) | ^2.3.0 |
| Speech | Web Speech API | Browser native |
| MIDI | Web MIDI API | Browser native |
| Styling | Tailwind CSS v4 | ^4.0.0 (CSS-first, @tailwindcss/vite) |

**No PostCSS config. No tailwind.config.js.** Tailwind v4 uses `@import 'tailwindcss'` + `@theme {}` in CSS.

---

## Phase Status

| Phase | Status | Description |
|---|---|---|
| Phase 1: Core Engine | DONE | Tone.js engine, Zustand store, transport controls, demo melody |
| Phase 2: AI Integration | TODO | Claude API client, tool definitions, tool executor, chat UI |
| Phase 3: Voice & Pitch | TODO | Speech-to-text, pitch detection, hum-to-melody |
| Phase 4: Polish | TODO | Visualizer, virtual keyboard, MIDI, track controls, UI polish |

---

## What's Built (Phase 1)

### File Map -- Implemented

| File | What it does |
|---|---|
| `src/types/music.ts` | All core types: `Project`, `Track`, `Note`, `InstrumentConfig`, `Effect`, `MusicalKey`, `Scale`, `InstrumentType`, `EffectType` |
| `src/engine/AudioEngine.ts` | Singleton. Manages `Map<string, TrackEngine>`. Gates `Tone.start()` behind user gesture via `ensureStarted()`. Exports instance `audioEngine`. |
| `src/engine/TrackEngine.ts` | Per-track audio. Creates synth from `InstrumentConfig.type` (PolySynth for tonal, raw for percussion). Schedules notes via `Tone.Part`. Routes through `Tone.Channel` for volume/pan/mute. |
| `src/engine/TransportManager.ts` | Thin module-object wrapper over `Tone.getTransport()`. play/pause/stop/setBpm/setLoop/scheduleRepeat. |
| `src/store/musicStore.ts` | Zustand store: `MusicState & MusicActions`. Actions call both `set()` and engine methods. Has `loadDemo()` with 4-bar C major melody. `volumeToDb()` helper. |
| `src/components/workspace/TransportControls.tsx` | Play/Pause, Stop, BPM input, Loop toggle, position display, Load Demo button, minimal track list. Position syncs via `scheduleRepeat` in useEffect. |
| `src/components/layout/AppLayout.tsx` | Dark theme shell with Header. |
| `src/styles/globals.css` | Tailwind v4 theme tokens: `bg`, `surface`, `surface-raised`, `border`, `text`, `text-dim`, `accent`, `accent-hover`, `accent-dim`. |

### Key Patterns Established

**Synth creation** (`TrackEngine.ts:29-55`): Switch on `InstrumentConfig.type`. Polyphonic types (synth, am-synth, fm-synth, mono-synth) wrapped in `PolySynth`. Percussion (membrane-synth, metal-synth) used directly. Signal chain: `Synth -> Channel -> Destination`.

**Note scheduling** (`TrackEngine.ts:58-89`): `Tone.Part` receives notes mapped as `{ time: note.startTime, pitch, duration, velocity }`. Part starts at 0, loops to `'4m'`. Disposed and recreated when notes change.

**Store-engine bridge** (`musicStore.ts:70-84`): `addTrack` creates engine track, sets volume/pan/mute, schedules notes, then updates Zustand state. Engine is always mutated first, state second.

**Position sync** (`TransportControls.tsx:20-26`): `transportManager.scheduleRepeat` at `'8n'` interval calls `useMusicStore.getState().syncPosition()` -- uses `getState()` to avoid React render cycle inside Tone.js callback.

---

## Phase 2: AI Integration

**Goal:** Type "make me a chill lo-fi beat" -> hear it play.

### 2.1 Files to Implement

| File | What to build |
|---|---|
| `src/ai/tools.ts` | JSON schemas for all 8 tools (see Tool Definitions below). Export `getAllToolDefinitions()`. |
| `src/ai/systemPrompt.ts` | Dynamic system prompt builder. Injects current project state (tracks, notes, settings) as JSON. Include instrument descriptions and composition rules. |
| `src/ai/claude.ts` | Claude API client. Calls backend proxy at `VITE_API_URL`. Sends conversation history + tools + system prompt. Parses response into text + `tool_use` blocks. |
| `src/ai/toolExecutor.ts` | Switch on tool name -> call corresponding `musicStore` action. Handles: `create_track`, `add_notes`, `set_project`, `add_effects`, `modify_track`, `remove_track`, `remove_notes`, `transport_control`, `incorporate_melody`. Returns `ToolResult` for each call. |
| `src/store/chatStore.ts` | Replace stub. Zustand store for `ChatMessage[]`, `isLoading`, `addMessage`, `clearMessages`. |
| `src/components/chat/ChatPanel.tsx` | Chat container. Scrollable message list + input area. Shows loading state while AI responds. |
| `src/components/chat/ChatMessage.tsx` | Renders user/assistant messages. Assistant messages show tool call summaries. |
| `src/components/chat/ChatInput.tsx` | Text input with send button. Disabled while loading. |
| `src/components/chat/ToolCallDisplay.tsx` | Renders tool call results inline: "Created track: Lead Piano", "Added 12 notes", etc. |
| `server/index.ts` | Hono server. Single route `POST /api/claude` proxies to `https://api.anthropic.com/v1/messages`. Reads `ANTHROPIC_API_KEY` from env. CORS for localhost:5173. |
| `src/components/layout/AppLayout.tsx` | Update to two-panel layout: workspace left, chat right. |

### 2.2 Tool Definitions

8 tools for Claude. Full JSON schemas are in the original spec (`/Users/nick/Downloads/PLAN.md:150-482`). Summary:

| Tool | Action | Maps to store method |
|---|---|---|
| `create_track` | Create track with instrument config | `musicStore.addTrack()` |
| `add_notes` | Add notes to track (supports `track_id: 'latest'`) | `musicStore.addNotes()` / `clearNotes()` + `addNotes()` |
| `set_project` | Set BPM, key, scale, time signature | `musicStore.updateProject()` |
| `add_effects` | Add effects chain to track | Needs new: `TrackEngine.addEffects()` |
| `modify_track` | Change volume, pan, mute, solo, instrument | `musicStore.updateTrack()` |
| `remove_track` | Delete a track | `musicStore.removeTrack()` |
| `remove_notes` | Remove notes by time range or pitch | Needs new: `musicStore.removeNotes()` |
| `transport_control` | Play, stop, pause, loop | `musicStore.play/pause/stop/toggleLoop` |
| `incorporate_melody` | Quantize + place detected melody (Phase 3 input) | Needs new: quantize logic + `addNotes` |

### 2.3 New Engine Work Needed

**Effects chain** (`TrackEngine.ts`): Add `addEffects(effects: Effect[])` method. Creates Tone.js effect instances, chains them: `Synth -> Effect1 -> Effect2 -> ... -> Channel`. Effect type mapping:

```
reverb       -> new Tone.Reverb(opts)
delay        -> new Tone.FeedbackDelay(opts)
chorus       -> new Tone.Chorus(opts)
distortion   -> new Tone.Distortion(opts)
phaser       -> new Tone.Phaser(opts)
tremolo      -> new Tone.Tremolo(opts)
vibrato      -> new Tone.Vibrato(opts)
filter       -> new Tone.Filter(opts)
eq3          -> new Tone.EQ3(opts)
compressor   -> new Tone.Compressor(opts)
ping-pong-delay -> new Tone.PingPongDelay(opts)
auto-wah     -> new Tone.AutoWah(opts)
bit-crusher  -> new Tone.BitCrusher(opts)
```

**Dynamic loop end**: Currently hardcoded to `'4m'`. Should compute from the latest note's end time across all tracks: `Math.ceil(maxNoteEnd / barsPerMeasure) + 'm'`.

**Remove notes by filter** (`musicStore.ts`): New action `removeNotes(trackId, filter)` that can filter by time range or pitch.

### 2.4 System Prompt Strategy

Build dynamically in `systemPrompt.ts`. Inject:
1. Static: instrument descriptions, composition rules (from spec lines 489-517)
2. Dynamic: current project state as JSON -- but **summarize** large compositions (track names + note counts, not every note). Only include full note data for the track being actively modified.

This prevents context window overflow with 50+ notes per track.

### 2.5 API Integration Pattern

```
User types -> chatStore.addMessage(user) -> claude.sendMessage() -> parse response
  -> for each tool_use block: toolExecutor.executeToolCall() -> musicStore mutation
  -> chatStore.addMessage(assistant with toolCalls)
```

All tool calls execute sequentially. Results are collected and shown in chat.

### 2.6 Acceptance Test

Type "make me a chill lo-fi beat" -> AI responds with text + creates 3-4 tracks with notes -> music plays. Type "make the bass louder" -> AI calls `modify_track`. Total round-trip < 5 seconds.

---

## Phase 3: Voice & Pitch Detection

**Goal:** Hum a melody -> see detected notes -> tell AI to use them.

### 3.1 Files to Implement

| File | What to build |
|---|---|
| `src/input/speechRecognition.ts` | Web Speech API wrapper. `SpeechRecognition` start/stop. Transcribed text feeds into chat input. Silence detection for auto-stop. |
| `src/input/pitchDetection.ts` | Microphone -> `getUserMedia` -> `pitchfinder` YIN algorithm at ~60fps. Collect pitches with timestamps and confidence. Post-process: merge consecutive same-pitch, filter noise (< 100ms, < 0.5 confidence), calculate durations. |
| `src/components/pitch/PitchDetector.tsx` | UI for hum mode. Real-time pitch display ("C4", "D#4"). Pulsing animation while recording. Start/stop button. |
| `src/components/pitch/MelodyPreview.tsx` | Shows detected notes as a list: Note / Duration / Confidence. Play button to audition. Delete individual notes. "Use this melody" button sends to AI. "Clear and re-record" button. |
| `src/components/chat/ChatInput.tsx` | Update: add mic button + hum button. Three input modes: text, voice, pitch-detect. Only one active at a time. |
| `src/store/uiStore.ts` | Replace stub. Track `inputMode`, detected melody state, recording status. |

### 3.2 pitchfinder Usage

```typescript
import { YIN } from 'pitchfinder'
const detector = YIN({ sampleRate: audioContext.sampleRate })
// In animation loop:
analyser.getFloatTimeDomainData(buffer)
const pitch = detector(buffer) // returns frequency or null
```

Note: pitchfinder v2.3.x exports `YIN` as a named export. Import pattern may need verification -- the package is 4 years old and types may be loose.

### 3.3 Detected Melody -> AI Flow

1. User hums -> `PitchDetectorEngine` collects `DetectedNote[]`
2. `MelodyPreview` displays them, user clicks "Use this melody"
3. Message sent to AI: "Use this melody as the lead" + `melody_notes` context
4. AI calls `incorporate_melody` tool with the notes + quantization preference
5. `toolExecutor` processes: snaps to scale, quantizes to grid, creates/adds to track

### 3.4 Acceptance Test

Click hum button -> hum a simple melody -> stop -> see detected notes with > 70% accuracy -> say "add this as the lead melody" -> AI places it on a track -> hear it play.

---

## Phase 4: Polish

**Goal:** Visual feedback, direct instrument control, production-quality UX.

### 4.1 Files to Implement

| File | What to build |
|---|---|
| `src/engine/VisualizerEngine.ts` | `Tone.Analyser` (waveform mode, 1024 FFT). Canvas rendering at 60fps via `requestAnimationFrame`. Dark theme colors. |
| `src/components/workspace/Visualizer.tsx` | Canvas element. Mounts `VisualizerEngine`. Oscilloscope-style waveform reactive to audio output. |
| `src/components/workspace/VirtualKeyboard.tsx` | 2-octave piano. Click/tap plays notes through selected track. Computer keyboard mapping: A-L = white notes, W-U = black notes. Key lights up on press. Octave shift buttons. |
| `src/input/midiInput.ts` | Web MIDI API. Auto-detect devices. Note on/off -> trigger attack/release on selected track. Velocity sensitivity. Optional record mode. |
| `src/components/workspace/TrackList.tsx` | Full track list with per-track controls: name, instrument icon, volume slider, mute/solo buttons. Visual indicator when playing. |
| `src/components/workspace/TrackItem.tsx` | Single track row component. All controls for one track. |
| `src/components/layout/SettingsModal.tsx` | API key input (if using client-side), MIDI device selection, audio output selection. |
| `src/utils/musicTheory.ts` | Scale note generators, note quantization/snapping, transposition helpers. |
| `src/utils/noteHelpers.ts` | `frequencyToNote()` (freq -> "A4"), `noteToFrequency()` ("A4" -> 440). |
| `src/utils/timeHelpers.ts` | `formatPosition()` ("0:2:1.5" -> "Bar 1, Beat 3"), `positionToSeconds()`. |

### 4.2 UI Layout (Final)

```
+------------------------------------------------------+
| Melodex                              [Settings]       |
+---------------------------+--------------------------+
|                           |                          |
|   [Visualizer canvas]    |   Chat message history   |
|                           |   with tool call results |
|   [Track List]           |                          |
|   - Track 1 [M][S] vol   |                          |
|   - Track 2 [M][S] vol   |                          |
|   - Track 3 [M][S] vol   |                          |
|                           |                          |
|   [Transport Controls]   |   [Mic] [Hum]            |
|   [<<] [>||] [>>] 120BPM |   [Type message...]      |
|   [Loop]                  |                [Send]    |
|                           |                          |
|   [Virtual Keyboard]     |                          |
|   [2 octave piano]       |                          |
+---------------------------+--------------------------+
```

Two-column layout. Left = workspace (visualizer + tracks + transport + keyboard). Right = chat panel.

### 4.3 Acceptance Test

Full end-to-end: open app -> type "make a jazzy beat" -> see visualizer react to audio -> adjust track volumes with sliders -> mute the drums -> play notes on virtual keyboard -> hum a melody and add it -> everything works without page reload.

---

## Known Gotchas & Technical Notes

### Tone.js

- `Tone.start()` MUST be called from a user gesture (click/tap). The `play()` action handles this via `audioEngine.ensureStarted()`.
- `PolySynth` constructor: `new Tone.PolySynth(Tone.Synth, opts)` -- first arg is voice constructor class, second is per-voice options.
- `Tone.Part` expects events with a `time` property. Our `Note` uses `startTime`. Mapping happens in `TrackEngine.scheduleNotes()`.
- Rescheduling notes on a running transport can glitch. Current approach: dispose and recreate the `Tone.Part`. For Phase 4, consider scheduling on next loop boundary.
- Transport position returns fractional sixteenths: `"0:2:1.5432"`. Truncated to `"0:2:1"` for display.
- Volume uses dB scale (-Infinity to 0). Helper `volumeToDb(0-1)` converts via `20 * Math.log10(v)`.

### Tailwind v4

- No `tailwind.config.js`. No `postcss.config.js`. All config in CSS via `@theme {}`.
- Plugin: `@tailwindcss/vite` in `vite.config.ts`.
- Custom colors become utilities automatically: `--color-surface` -> `bg-surface`, `text-surface`, etc.

### TypeScript

- Strict mode enabled. `verbatimModuleSyntax` on -- use `import type` for type-only imports.
- `Record<string, unknown>` at Tone.js boundaries (not `any`), with `as any` cast inside `TrackEngine.createSynth()` where Tone.js types are too varied to union cleanly.
- Path alias `@/` -> `src/` configured in both `tsconfig.app.json` and `vite.config.ts`.

### Browser Compatibility

- Web Speech API: Chrome/Edge only. Need fallback text for Firefox/Safari.
- Web MIDI API: Chrome only. Hide MIDI UI if unsupported.
- `crypto.randomUUID()`: All modern browsers + Node 19+. No uuid package needed.

---

## Error Handling Strategy

| Category | Error | Response |
|---|---|---|
| AI | Claude 429 (rate limit) | Show "Thinking..." with retry after delay |
| AI | Claude 500/503 | "AI unavailable. Try again." with retry button |
| AI | Malformed tool call | Skip that call, log warning, show partial results |
| AI | References non-existent track_id | Return error to AI, let it self-correct next turn |
| Audio | `Tone.start()` fails | Show "Click anywhere to enable audio" overlay |
| Audio | Invalid note pitch | Skip note, log warning, don't crash track |
| Audio | Rapid state changes cause pops | Batch note rescheduling, debounce |
| Input | Mic permission denied | Clear message explaining requirement |
| Input | No speech detected | "I didn't catch that" |
| Input | Pitch detection returns noise | Filter by confidence, "Try humming louder" |
| Input | No MIDI devices | Hide MIDI section, show message in settings |

**General principle:** Never crash from bad AI response or audio error. Fail per-track, not globally. Always show user feedback.

---

## Edge Cases

- "Remove all tracks" -> confirm before executing, handle empty state gracefully
- "Undo" -> v1: not supported, tell user. v2: Zustand middleware snapshot
- Overlapping notes on same pitch -> PolySynth handles polyphony, MonoSynth cuts off
- BPM extremes (20 or 300) -> clamp in `musicStore.setBpm()` (already implemented)
- Key change mid-composition -> AI decides whether to transpose existing notes
- Very long compositions (50+ bars) -> limit to 32 bars in v1
- Rapid-fire messages -> queue, process sequentially, show "AI is thinking..."
- Hum in noisy environment -> confidence filtering + user message
- Modify notes while playing -> reschedule on next loop iteration

---

## NPM Dependencies (Installed)

```json
{
  "dependencies": {
    "pitchfinder": "^2.3.4",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "tone": "^15.1.22",
    "zustand": "^5.0.11"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.18",
    "tailwindcss": "^4.1.18",
    "typescript": "~5.9.3",
    "vite": "^7.2.4",
    "@vitejs/plugin-react": "^5.1.1"
  }
}
```

**Phase 2 will add:** `hono` (server/package.json only -- separate install).

---

## What to Skip in MVP

- Undo/redo
- Piano roll editor
- MIDI/WAV export
- User accounts/auth
- Saving/loading projects (localStorage bonus at most)
- Responsive/mobile layout
- Advanced visualizer (basic waveform is sufficient)
