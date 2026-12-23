export type BotChatRole = 'user' | 'assistant'

export interface BotChatMessage {
  role: BotChatRole
  content: string
}

export interface AddCustomerProposalInput {
  firstName: string
  lastName?: string | null
  phone1?: string | null
  phone2?: string | null
  city?: string | null
  address?: string | null
  email?: string | null
}

export interface AddOrderProposalInput {
  customerName: string
  customerPhone?: string
  billNo?: string | null
  dateOrder?: string
  timeOrder?: string
}

export interface DialCustomerProposalInput {
  customerId: number
  customerName: string
  phones: { label: string; value: string }[]
}

export type BotProposal =
  | { type: 'add_customer'; input: AddCustomerProposalInput }
  | { type: 'add_order'; input: AddOrderProposalInput }
  | { type: 'dial_customer'; input: DialCustomerProposalInput }

export interface BotChatResponse {
  reply: string
  proposal: BotProposal | null
}

