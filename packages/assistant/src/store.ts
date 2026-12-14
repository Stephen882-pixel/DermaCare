import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0'

// "shown" is what the user sees in the chat, and "written" is what the model reads.
export type Question = { shown: string; written: string; closesCards?: boolean }
export type Answer = { written: string; text: string; a2ui: AgentToRendererMessage[] }
export type ToolResult = { role: 'tool'; tool_call_id: string; content: string }

// Where the app keeps the conversations.
export type Store = {
  // Gives back everything the model has read and written so far, with this question at the end.
  addQuestion: (userId: number, conversationId: number, question: Question) => Promise<object[]>
  addAnswer: (conversationId: number, answer: Answer) => Promise<void>
  addToolRound: (
    conversationId: number,
    request: object,
    results: ToolResult[],
    closesCards: boolean,
  ) => Promise<void>
}
