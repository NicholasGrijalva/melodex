// Phase 2 stub -- chat message types

import type { ToolCall } from './tools'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  toolCalls?: ToolCall[]
  timestamp: number
}
