// Phase 2 stub -- chat state

import { create } from 'zustand'
import type { ChatMessage } from '@/types/chat'

interface ChatState {
  messages: ChatMessage[]
  isLoading: boolean
  addMessage: (message: ChatMessage) => void
  setLoading: (loading: boolean) => void
  clearMessages: () => void
}

export const useChatStore = create<ChatState>()((set) => ({
  messages: [],
  isLoading: false,
  addMessage: (_message) => {
    throw new Error('Not implemented: Phase 2')
    void set
  },
  setLoading: (_loading) => {
    throw new Error('Not implemented: Phase 2')
    void set
  },
  clearMessages: () => {
    throw new Error('Not implemented: Phase 2')
    void set
  },
}))
