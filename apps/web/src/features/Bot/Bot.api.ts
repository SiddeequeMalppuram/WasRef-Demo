import { fetchAPI } from '@/core/lib/Aib.api'
import type { BotChatMessage, BotChatResponse } from './Bot.types'

const API_BASE = '/api/bot'

export function sendBotChat(messages: BotChatMessage[]): Promise<BotChatResponse> {
  return fetchAPI<BotChatResponse>('/chat', {
    base: API_BASE,
    method: 'POST',
    body: JSON.stringify({ messages }),
  })
}

