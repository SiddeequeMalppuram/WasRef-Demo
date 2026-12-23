//#region features/Opencode/Opencode.types.ts
export interface OpencodeSessionDTO {
  id: string
  title: string
  timeCreated: number
  timeUpdated: number
  model: string | null
  cost: number
  tokensInput: number
  tokensOutput: number
  tokensReasoning: number
  tokensCacheRead: number
  tokensCacheWrite: number
  summaryAdditions: number | null
  summaryDeletions: number | null
  summaryFiles: number | null
  messageCount: number
}

export interface OpencodeMessageDTO {
  id: string
  sessionId: string
  type: string
  seq: number
  timeCreated: number
  data: string
}

export interface OpencodeStats {
  totalSessions: number
  totalCost: number
  totalTokensInput: number
  totalTokensOutput: number
}

//#endregion
