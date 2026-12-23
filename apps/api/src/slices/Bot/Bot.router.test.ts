import { describe, expect, it, vi } from 'vitest'
import { generateToken } from '../../utils/jwt.js'
import { createBotRouter, parseCallIntent } from './Bot.router.js'

const signingKey = 'bot-router-test-key'
const token = generateToken({ userId: 7, username: 'operator', role: 'user' }, signingKey)
const env = { DB: {}, JWT_SECRET: signingKey } as any

function authHeaders(role = 'user') {
  const staffToken = role === 'user'
    ? token
    : generateToken({ userId: 7, username: 'operator', role: role as any }, signingKey)
  return { Authorization: `Bearer ${staffToken}`, 'Content-Type': 'application/json' }
}

describe('Bot router', () => {
  it('requires an authenticated staff session before calling the model', async () => {
    const run = vi.fn()
    const router = createBotRouter()
    const response = await router.request('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Add a customer' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(401)
    expect(run).not.toHaveBeenCalled()
  })

  it('rejects roles outside the staff role set', async () => {
    const run = vi.fn()
    const router = createBotRouter()
    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders('customer'),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Add a customer' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(403)
    expect(run).not.toHaveBeenCalled()
  })

  it('returns a review proposal but does not execute it during chat', async () => {
    const run = vi.fn().mockResolvedValue({
      response: 'Review the customer before saving.',
      tool_calls: [{
        name: 'propose_add_customer',
        arguments: { firstName: 'Naseem', lastName: 'Manama' },
      }],
    })
    const router = createBotRouter()
    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Add Naseem Manama' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      data: {
        proposal: { type: 'add_customer', input: { firstName: 'Naseem', lastName: 'Manama' } },
      },
    })
  })

  it('does not expose a server-side action execution route', async () => {
    const router = createBotRouter()
    const response = await router.request('/execute', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ confirmed: false }),
    }, env as any)

    expect(response.status).toBe(404)
  })

  it('runs a read tool and answers from the returned data', async () => {
    const run = vi.fn()
      .mockResolvedValueOnce({
        response: '',
        tool_calls: [{ name: 'count_customers', arguments: { filter: 'work' } }],
      })
      .mockResolvedValueOnce({ response: 'You have 4,271 work customers.' })
    const runReadTool = vi.fn().mockResolvedValue({
      ok: true,
      tool: 'count_customers',
      args: { filter: 'work' },
      data: { filter: 'work', total: 4271 },
    })
    const router = createBotRouter({ runReadTool })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'How many customers have' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      success: true,
      data: { reply: 'You have 4,271 work customers.', proposal: null },
    })
    expect(runReadTool).toHaveBeenCalledWith('count_customers', { filter: 'work' })
    expect(run).toHaveBeenCalledTimes(2)

    // The second round must carry the query result in its system message.
    const secondRound = run.mock.calls[1][1] as any
    expect(secondRound.messages[0].content).toContain('"total":4271')
    expect(secondRound.messages[0].content).toContain('Today is')
  })

  it('lets the model look a customer up and then propose an order', async () => {
    const run = vi.fn()
      .mockResolvedValueOnce({
        response: '',
        tool_calls: [{ name: 'search_customers', arguments: { query: 'Rashid', limit: 3 } }],
      })
      .mockResolvedValueOnce({
        response: 'I found Rashid Ali. Here is the draft order.',
        tool_calls: [{ name: 'propose_add_order', arguments: { customerName: 'Rashid Ali' } }],
      })
    const runReadTool = vi.fn().mockResolvedValue({
      ok: true,
      tool: 'search_customers',
      args: { query: 'Rashid', limit: 3 },
      data: { matches: 1, customers: [{ id: 1012, name: 'Rashid Ali' }] },
    })
    const router = createBotRouter({ runReadTool })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Open a work order for Rashid' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: {
        proposal: { type: 'add_order', input: { customerName: 'Rashid Ali' } },
      },
    })
    expect(runReadTool).toHaveBeenCalledTimes(1)
  })

  it('surfaces a failed read as data the model can report, never as a crash', async () => {
    const run = vi.fn()
      .mockResolvedValueOnce({
        response: '',
        tool_calls: [{ name: 'list_staff', arguments: {} }],
      })
      .mockResolvedValueOnce({ response: 'I could not reach the staff list right now.' })
    const runReadTool = vi.fn().mockResolvedValue({
      ok: false,
      tool: 'list_staff',
      args: {},
      error: 'The database is not available in this runtime.',
    })
    const router = createBotRouter({ runReadTool })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Who are the directors?' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: { reply: 'I could not reach the staff list right now.' },
    })
    const secondRound = run.mock.calls[1][1] as any
    expect(secondRound.messages[0].content).toContain('not available')
  })

  it('caps read tools per turn and stops asking the model after the final round', async () => {
    const run = vi.fn().mockResolvedValue({
      response: '',
      tool_calls: [
        { name: 'count_customers', arguments: {} },
        { name: 'list_staff', arguments: {} },
        { name: 'list_work_lookups', arguments: {} },
        { name: 'search_products', arguments: { query: 'pipe' } },
      ],
    })
    const runReadTool = vi.fn().mockResolvedValue({ ok: true, tool: 'count_customers', args: {}, data: {} })
    const router = createBotRouter({ runReadTool })

    await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Everything about the shop' }] }),
    }, { ...env, AI: { run } } as any)

    // 3 read rounds max (2 with tools + 1 without) and at most 3 tools each.
    expect(run).toHaveBeenCalledTimes(3)
    expect(runReadTool.mock.calls.length).toBeLessThanOrEqual(6)
    const lastRound = run.mock.calls[2][1] as any
    expect(lastRound.tools).toBeUndefined()
  })

  it('turns a call request into a tap-to-call card using the saved number', async () => {
    const run = vi.fn().mockResolvedValue({
      response: 'Here is the call button.',
      tool_calls: [{ name: 'propose_call_customer', arguments: { idCustomer: 4444 } }],
    })
    const resolveCall = vi.fn().mockResolvedValue({
      found: true,
      customerId: 4444,
      customerName: 'Mol India',
      phones: [{ label: 'Phone 1', value: '+91 97455 79554' }],
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      // Not a "call <x>" sentence, so the model (not the deterministic router) asks for the tool.
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Who should I speak to for order 5?' }] }),
    }, { ...env, AI: { run } } as any)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      data: {
        reply: 'Here is the call button.',
        proposal: {
          type: 'dial_customer',
          input: {
            customerId: 4444,
            customerName: 'Mol India',
            phones: [{ label: 'Phone 1', value: '+91 97455 79554' }],
          },
        },
      },
    })
    expect(resolveCall).toHaveBeenCalledWith({ idCustomer: 4444 })
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('asks the model again when the call target cannot be resolved', async () => {
    const run = vi.fn()
      .mockResolvedValueOnce({
        response: '',
        tool_calls: [{ name: 'propose_call_customer', arguments: { customerName: 'Ali' } }],
      })
      .mockResolvedValueOnce({ response: 'Two customers are named Ali — which ID?' })
    const resolveCall = vi.fn().mockResolvedValue({
      found: false,
      reason: 'ambiguous',
      message: 'More than one customer is named "Ali". Ask for the customer ID.',
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Call Ali' }] }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.reply).toBe('Two customers are named Ali — which ID?')
    expect(payload.data.proposal).toBeNull()
    const secondRound = run.mock.calls[1][1] as any
    expect(secondRound.messages[0].content).toContain('Ask for the customer ID')
  })

  it('flattens markdown the model still emits so the bubble stays plain text', async () => {
    const run = vi.fn().mockResolvedValue({
      response: '## Results\n\n1. **Order #5** — Kunhutty\n2. **Order #4** — `Nizam`',
    })
    const router = createBotRouter({ runReadTool: vi.fn() })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'list them' }] }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.reply).toBe('Results\n\n1. Order #5 — Kunhutty\n2. Order #4 — Nizam')
  })

  it('does not run a tool when the model answers directly', async () => {
    const run = vi.fn().mockResolvedValue({ response: 'Hello! How can I help?' })
    const runReadTool = vi.fn()
    const router = createBotRouter({ runReadTool })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
    }, { ...env, AI: { run } } as any)

    expect(await response.json()).toMatchObject({ data: { reply: 'Hello! How can I help?' } })
    expect(runReadTool).not.toHaveBeenCalled()
    expect(run).toHaveBeenCalledTimes(1)
  })

  it('answers "Call id 4444" with the dial card without calling the model', async () => {
    const run = vi.fn()
    const resolveCall = vi.fn().mockResolvedValue({
      found: true,
      customerId: 4444,
      customerName: 'Mol India',
      phones: [{ label: 'Phone 1', value: '+919745579554' }],
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Call id 4444' }] }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.reply).toBe('Call Mol India?')
    expect(payload.data.proposal).toMatchObject({
      type: 'dial_customer',
      input: { customerId: 4444, phones: [{ label: 'Phone 1', value: '+919745579554' }] },
    })
    expect(resolveCall).toHaveBeenCalledWith({ idCustomer: 4444 })
    expect(run).not.toHaveBeenCalled()
  })

  it('lists the matching customers when the call target is ambiguous', async () => {
    const run = vi.fn()
    const resolveCall = vi.fn().mockResolvedValue({
      found: false,
      reason: 'ambiguous',
      message: '3 customers match "mol". Ask which one by ID.',
      candidates: [
        { id: 4444, name: 'Mol India' },
        { id: 4445, name: 'Mol UAE' },
      ],
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Call mol' }] }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.proposal).toBeNull()
    expect(payload.data.reply).toBe('Which customer should I call?\nMol India — ID 4444\nMol UAE — ID 4445')
    expect(run).not.toHaveBeenCalled()
  })

  it('treats a bare ID as the answer to a call question', async () => {
    const run = vi.fn()
    const resolveCall = vi.fn().mockResolvedValue({
      found: true,
      customerId: 4444,
      customerName: 'Mol India',
      phones: [{ label: 'Phone 1', value: '+919745579554' }],
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'Call mol' },
          { role: 'assistant', content: 'Which customer should I call?' },
          { role: 'user', content: '4444' },
        ],
      }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.proposal).toMatchObject({ type: 'dial_customer' })
    expect(resolveCall).toHaveBeenCalledWith({ idCustomer: 4444 })
  })

  it('reports a customer with no saved number instead of dialling nothing', async () => {
    const run = vi.fn()
    const resolveCall = vi.fn().mockResolvedValue({
      found: false,
      reason: 'no_phone',
      message: 'No Phone (#9) has no phone number saved, so there is nothing to call.',
    })
    const router = createBotRouter({ resolveCall })

    const response = await router.request('/chat', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Call 9' }] }),
    }, { ...env, AI: { run } } as any)

    const payload = await response.json() as any
    expect(payload.data.proposal).toBeNull()
    expect(payload.data.reply).toContain('no phone number saved')
  })

})

describe('parseCallIntent', () => {
  it('reads an ID, a name and the word "customer"', () => {
    expect(parseCallIntent([{ role: 'user', content: 'Call id 4444' }])).toEqual({ idCustomer: 4444 })
    expect(parseCallIntent([{ role: 'user', content: 'call #4444' }])).toEqual({ idCustomer: 4444 })
    expect(parseCallIntent([{ role: 'user', content: 'Please dial Mol India' }])).toEqual({ customerName: 'Mol India' })
    expect(parseCallIntent([{ role: 'user', content: 'ring customer 12' }])).toEqual({ idCustomer: 12 })
  })

  it('treats a bare ID as an answer only after a call was asked for', () => {
    expect(parseCallIntent([{ role: 'user', content: '4444' }])).toBeNull()
    expect(parseCallIntent([
      { role: 'user', content: 'call mol' },
      { role: 'assistant', content: 'Which one?' },
      { role: 'user', content: '4444' },
    ])).toEqual({ idCustomer: 4444 })
  })

  it('ignores messages that are not call requests', () => {
    expect(parseCallIntent([{ role: 'user', content: 'How many customers have we got?' }])).toBeNull()
    expect(parseCallIntent([{ role: 'user', content: 'Called customers today' }])).toBeNull()
    expect(parseCallIntent([{ role: 'user', content: 'call' }])).toBeNull()
  })
})
