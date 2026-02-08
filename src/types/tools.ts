// Phase 2 stub -- tool call types

export interface ToolCall {
  id: string
  name: string
  input: Record<string, unknown>
}

export interface ToolResult {
  success: boolean
  error?: string
  data?: Record<string, unknown>
}

export interface ToolDefinition {
  name: string
  description: string
  input_schema: Record<string, unknown>
}
