// Phase 2 stub -- Claude API client

import type { ChatMessage } from '@/types/chat'

export interface ClaudeResponse {
  textContent: string
  toolCalls: Array<{
    id: string
    name: string
    input: Record<string, unknown>
  }>
}

export async function sendMessage(
  _userMessage: string,
  _projectState: unknown,
  _conversationHistory: ChatMessage[],
): Promise<ClaudeResponse> {
  throw new Error('Not implemented: Phase 2')
}
