// Phase 2 stub -- UI state

import { create } from 'zustand'

type InputMode = 'chat' | 'pitch-detect' | 'midi-keyboard'

interface UiState {
  inputMode: InputMode
  settingsOpen: boolean
  setInputMode: (mode: InputMode) => void
  toggleSettings: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  inputMode: 'chat',
  settingsOpen: false,
  setInputMode: (mode) => set({ inputMode: mode }),
  toggleSettings: () => set((s) => ({ settingsOpen: !s.settingsOpen })),
}))
