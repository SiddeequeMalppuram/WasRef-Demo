import { describe, expect, it } from 'vitest'
import { normalizeBotModelReply } from './Bot.protocol.js'

describe('normalizeBotModelReply', () => {
  it('turns an add-customer tool call into a reviewable proposal', () => {
    expect(normalizeBotModelReply({
      response: 'Review the customer details before adding them.',
      tool_calls: [{
        name: 'propose_add_customer',
        arguments: { firstName: 'Naseem', lastName: 'Manama', phone1: '+971528608084' },
      }],
    })).toEqual({
      reply: 'Review the customer details before adding them.',
      proposal: {
        type: 'add_customer',
        input: { firstName: 'Naseem', lastName: 'Manama', phone1: '+971528608084' },
      },
    })
  })

  it('accepts OpenAI-shaped tool calls with JSON string arguments', () => {
    expect(normalizeBotModelReply({
      choices: [{ message: {
        content: '',
        tool_calls: [{
          function: {
            name: 'propose_add_order',
            arguments: JSON.stringify({ customerName: 'Naseem Manama', dateOrder: '2026-12-05', timeOrder: '18:30' }),
          },
        }],
      } }],
    })).toEqual({
      reply: '',
      proposal: {
        type: 'add_order',
        input: { customerName: 'Naseem Manama', dateOrder: '2026-12-05', timeOrder: '18:30' },
      },
    })
  })

  it('does not forward malformed or multiple write proposals', () => {
    expect(normalizeBotModelReply({
      response: 'I need more details.',
      tool_calls: [{ name: 'propose_add_customer', arguments: { firstName: '' } }],
    }).proposal).toBeNull()

    const multiple = normalizeBotModelReply({
      response: '',
      tool_calls: [
        { name: 'propose_add_customer', arguments: { firstName: 'A' } },
        { name: 'propose_add_customer', arguments: { firstName: 'B' } },
      ],
    })
    expect(multiple.proposal).toBeNull()
    expect(multiple.reply).toMatch(/one action/i)
  })

  it('keeps ordinary assistant text when no tool call is returned', () => {
    expect(normalizeBotModelReply({ response: 'Tell me the customer name.' })).toEqual({
      reply: 'Tell me the customer name.',
      proposal: null,
    })
  })
})
