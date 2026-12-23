//#region src/slices/Com/Customer/index.ts
/**
 * This file exports the ComCustomer management router and related types.
 * Provides RESTful endpoints for ComCustomer CRUD operations.
 * Endpoints:
 * - GET /api/com-customers - List customers with optional filtering and sorting
 * - GET /api/com-customers/:id - Get single customer by ID
 * - POST /api/com-customers - Create new customer
 * - PATCH /api/com-customers/:id - Update existing customer
 * - DELETE /api/com-customers/:id - Delete customer
 * - /api/com-customers/groups - List and create customer groups
 * - PATCH /api/com-customers/groups/:id - Rename a customer group
 * - /api/com-customers/google/* - Google Contacts import (see GoogleContacts/)
 */
//#endregion
import { Hono } from 'hono'
import { cacheStrategies } from '../../../middleware/cache'
import { metrics } from '../../../telemetry/metrics.js'
import {
  getComCustomers,
  getComCustomerById,
  createComCustomer,
  updateComCustomer,
  deleteComCustomer,
  getWorkCustomers,
  getCustomerContacts,
  getCustomerContactById,
  createCustomerContact,
  updateCustomerContact,
  deleteCustomerContact,

  getDistinctCities,
  getDistinctFirstNames,
  getDistinctLastNames,
  getDistinctAddresses,
  getComCustomerGroups,
  createComCustomerGroup,
  updateComCustomerGroup,
} from './Customer.handlers.js'
import type { ApiResponse } from '../../Abstracts/Aib.types.js'
import { googleContactsRouter } from './GoogleContacts/GoogleContacts.routes.js'
import {
  getDuplicateCustomerGroups,
  mergeCustomers,
  type DuplicateGroup,
  type MergeCustomersResult,
} from './Customer.duplicates.js'
import type {
  ComCustomerDTO,
  CreateComCustomerInput,
  UpdateComCustomerInput,
  ComCustomerContactDTO,
  CreateComCustomerContactInput,
  UpdateComCustomerContactInput,
  ComCustomerGroupDTO,
  CreateComCustomerGroupInput,
  UpdateComCustomerGroupInput,
} from './Customer.types.js'

export const comCustomerRouter = new Hono()

// GET /api/com-customers - List all customers
comCustomerRouter.get('/', cacheStrategies.user, async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as 'customerName' | 'firstname' | 'lastname' | 'city' | 'country' | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined
    const hasLocation = c.req.query('hasLocation') === '1' || c.req.query('hasLocation') === 'true'

    const customers = await getComCustomers({ search, sort, order, hasLocation })
    return c.json<ApiResponse<ComCustomerDTO[]>>({ success: true, data: customers })
  } catch (error) {
    console.error('Error fetching ComCustomers:', error)
    throw error
  }
})

// GET /api/com-customers/cities - Get distinct cities with optional search
comCustomerRouter.get('/cities', async (c) => {
  try {
    const search = c.req.query('search')
    const cities = await getDistinctCities(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: cities })
  } catch (error) {
    console.error('Error fetching cities:', error)
    throw error
  }
})

// GET /api/com-customers/groups - Get customer group lookup values
comCustomerRouter.get('/groups', async (c) => {
  try {
    const groups = await getComCustomerGroups()
    return c.json<ApiResponse<ComCustomerGroupDTO[]>>({ success: true, data: groups })
  } catch (error) {
    console.error('Error fetching customer groups:', error)
    throw error
  }
})

// POST /api/com-customers/groups - Create a customer group
comCustomerRouter.post('/groups', cacheStrategies.noCache, async (c) => {
  let input: CreateComCustomerGroupInput
  try {
    input = await c.req.json<CreateComCustomerGroupInput>()
  } catch (error) {
    return c.json<ApiResponse<ComCustomerGroupDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400
    )
  }

  const groupName = typeof input?.groupName === 'string' ? input.groupName.trim() : ''
  if (!groupName) {
    return c.json<ApiResponse<ComCustomerGroupDTO>>(
      { success: false, error: 'groupName is required' },
      400
    )
  }

  try {
    const group = await createComCustomerGroup({ groupName })
    return c.json<ApiResponse<ComCustomerGroupDTO>>({ success: true, data: group }, 201)
  } catch (error) {
    if (error instanceof Error && /unique constraint/i.test(error.message)) {
      return c.json<ApiResponse<ComCustomerGroupDTO>>(
        { success: false, error: 'A customer group with this name already exists' },
        409
      )
    }
    console.error('Error creating customer group:', error)
    throw error
  }
})

// PATCH /api/com-customers/groups/:id - Rename a customer group
comCustomerRouter.patch('/groups/:id', cacheStrategies.noCache, async (c) => {
  const id = Number.parseInt(c.req.param('id'), 10)
  if (!Number.isInteger(id) || id < 1) {
    return c.json<ApiResponse<ComCustomerGroupDTO>>(
      { success: false, error: 'Invalid customer group ID' },
      400
    )
  }

  let input: UpdateComCustomerGroupInput
  try {
    input = await c.req.json<UpdateComCustomerGroupInput>()
  } catch (error) {
    return c.json<ApiResponse<ComCustomerGroupDTO>>(
      { success: false, error: error instanceof Error ? error.message : 'Invalid JSON body' },
      400
    )
  }

  const groupName = typeof input?.groupName === 'string' ? input.groupName.trim() : ''
  if (!groupName) {
    return c.json<ApiResponse<ComCustomerGroupDTO>>(
      { success: false, error: 'groupName is required' },
      400
    )
  }

  try {
    const group = await updateComCustomerGroup(id, { groupName })
    if (!group) {
      return c.json<ApiResponse<ComCustomerGroupDTO>>(
        { success: false, error: 'Customer group not found' },
        404
      )
    }
    return c.json<ApiResponse<ComCustomerGroupDTO>>({ success: true, data: group })
  } catch (error) {
    if (error instanceof Error && /unique constraint/i.test(error.message)) {
      return c.json<ApiResponse<ComCustomerGroupDTO>>(
        { success: false, error: 'A customer group with this name already exists' },
        409
      )
    }
    console.error('Error updating customer group:', error)
    throw error
  }
})

// GET /api/com-customers/work - Get work customers (Work = 1)
comCustomerRouter.get('/work', async (c) => {
  try {
    const customers = await getWorkCustomers()
    return c.json<ApiResponse<any[]>>({ success: true, data: customers })
  } catch (error) {
    console.error('Error fetching work customers:', error)
    throw error
  }
})

// GET /api/com-customers/lastnames - Get distinct last names with optional search
comCustomerRouter.get('/lastnames', async (c) => {
  try {
    const search = c.req.query('search')
    const lastnames = await getDistinctLastNames(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: lastnames })
  } catch (error) {
    console.error('Error fetching lastnames:', error)
    throw error
  }
})

// GET /api/com-customers/firstnames - Get distinct first names with optional search
comCustomerRouter.get('/firstnames', async (c) => {
  try {
    const search = c.req.query('search')
    const firstnames = await getDistinctFirstNames(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: firstnames })
  } catch (error) {
    console.error('Error fetching firstnames:', error)
    throw error
  }
})

// GET /api/com-customers/addresses - Get distinct addresses with optional search
comCustomerRouter.get('/addresses', async (c) => {
  try {
    const search = c.req.query('search')
    const addresses = await getDistinctAddresses(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: addresses })
  } catch (error) {
    console.error('Error fetching addresses:', error)
    throw error
  }
})

// GET /api/com-customers/duplicates - Group customers that look like the same person
// (declared before /:id so "duplicates" is not parsed as a customer id)
comCustomerRouter.get('/duplicates', async (c) => {
  try {
    const groups = await getDuplicateCustomerGroups()
    return c.json<ApiResponse<DuplicateGroup[]>>({ success: true, data: groups })
  } catch (error) {
    console.error('Error finding duplicate customers:', error)
    return c.json<ApiResponse<DuplicateGroup[]>>(
      { success: false, error: 'Could not search for duplicate customers' },
      500,
    )
  }
})

// POST /api/com-customers/merge - Move every reference onto one customer, then delete the duplicates
comCustomerRouter.post('/merge', cacheStrategies.noCache, async (c) => {
  try {
    const body = await c.req.json().catch(() => null) as { keepId?: unknown; mergeIds?: unknown } | null
    const keepId = Number(body?.keepId)
    const mergeIds = Array.isArray(body?.mergeIds) ? body!.mergeIds.map(Number) : []
    if (!Number.isInteger(keepId) || keepId <= 0 || mergeIds.length === 0) {
      return c.json<ApiResponse<MergeCustomersResult>>(
        { success: false, error: 'Send { keepId, mergeIds: [ids] }' },
        400,
      )
    }
    const result = await mergeCustomers(keepId, mergeIds)
    return c.json<ApiResponse<MergeCustomersResult>>({ success: true, data: result })
  } catch (error) {
    console.error('Error merging customers:', error)
    return c.json<ApiResponse<MergeCustomersResult>>(
      { success: false, error: error instanceof Error ? error.message : 'Could not merge customers' },
      400,
    )
  }
})

// Google Contacts import — mounted before /:id so /google/* is not parsed as an id
comCustomerRouter.route('/google', googleContactsRouter)

// GET /api/com-customers/:id - Get single customer by ID
comCustomerRouter.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: 'Invalid customer ID' },
        400
      )
    }

    const customer = await getComCustomerById(id)
    if (!customer) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: 'Customer not found' },
        404
      )
    }

    return c.json<ApiResponse<ComCustomerDTO>>({ success: true, data: customer })
  } catch (error) {
    console.error('Error fetching ComCustomer:', error)
    throw error
  }
})

// POST /api/com-customers - Create new customer
comCustomerRouter.post('/', cacheStrategies.noCache, async (c) => {
  try {
    let input: CreateComCustomerInput
    try {
      input = await c.req.json<CreateComCustomerInput>()
    } catch (parseErr: any) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: `Invalid JSON body: ${parseErr.message}` },
        400
      )
    }

    // Basic validation
    if (!input.firstname) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: 'firstname is required' },
        400
      )
    }

    const created = await createComCustomer(input)
    metrics.customersCreated.inc()
    return c.json<ApiResponse<ComCustomerDTO>>({ success: true, data: created }, 201)
  } catch (error) {
    console.error('Error creating ComCustomer:', error)
    throw error
  }
})

// PATCH /api/com-customers/:id - Update existing customer
comCustomerRouter.patch('/:id', cacheStrategies.noCache, async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: 'Invalid customer ID' },
        400
      )
    }

    let input: UpdateComCustomerInput
    try {
      input = await c.req.json<UpdateComCustomerInput>()
    } catch (parseErr: any) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: `Invalid JSON body: ${parseErr.message}` },
        400
      )
    }
    const updated = await updateComCustomer(id, input)

    if (!updated) {
      return c.json<ApiResponse<ComCustomerDTO>>(
        { success: false, error: 'Customer not found' },
        404
      )
    }

    return c.json<ApiResponse<ComCustomerDTO>>({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating ComCustomer:', error)
    throw error
  }
})

// DELETE /api/com-customers/:id - Delete customer
comCustomerRouter.delete('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Invalid customer ID' },
        400
      )
    }

    const deleted = await deleteComCustomer(id)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Customer not found' },
        404
      )
    }

    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
  } catch (error) {
    console.error('Error deleting ComCustomer:', error)
    throw error
  }
})

// ── Customer Contact Persons Routes ─────────────────────────────────────────────

// GET /api/com-customers/:idCustomer/contacts - List all contacts for a customer
comCustomerRouter.get('/:idCustomer/contacts', async (c) => {
  try {
    const idCustomer = parseInt(c.req.param('idCustomer'))
    if (isNaN(idCustomer)) {
      return c.json<ApiResponse<ComCustomerContactDTO[]>>(
        { success: false, error: 'Invalid customer ID' },
        400
      )
    }

    const contacts = await getCustomerContacts(idCustomer)
    return c.json<ApiResponse<ComCustomerContactDTO[]>>({ success: true, data: contacts })
  } catch (error) {
    console.error('Error fetching customer contacts:', error)
    throw error
  }
})

// GET /api/com-customers/:idCustomer/contacts/:idContact - Get single contact by ID
comCustomerRouter.get('/:idCustomer/contacts/:idContact', async (c) => {
  try {
    const idCustomer = parseInt(c.req.param('idCustomer'))
    const idContact = parseInt(c.req.param('idContact'))
    if (isNaN(idCustomer) || isNaN(idContact)) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'Invalid customer or contact ID' },
        400
      )
    }

    const contact = await getCustomerContactById(idContact)
    if (!contact) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'Contact not found' },
        404
      )
    }

    return c.json<ApiResponse<ComCustomerContactDTO>>({ success: true, data: contact })
  } catch (error) {
    console.error('Error fetching customer contact:', error)
    throw error
  }
})

// POST /api/com-customers/:idCustomer/contacts - Create new contact for a customer
comCustomerRouter.post('/:idCustomer/contacts', async (c) => {
  try {
    const idCustomer = parseInt(c.req.param('idCustomer'))
    if (isNaN(idCustomer)) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'Invalid customer ID' },
        400
      )
    }

    let input: CreateComCustomerContactInput
    try {
      input = await c.req.json<CreateComCustomerContactInput>()
    } catch (parseErr: any) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: `Invalid JSON body: ${parseErr.message}` },
        400
      )
    }

    // Basic validation
    if (!input.contactName) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'contactName is required' },
        400
      )
    }

    // Set the customer ID from the route parameter
    input.idCustomer = idCustomer

    const created = await createCustomerContact(input)
    return c.json<ApiResponse<ComCustomerContactDTO>>({ success: true, data: created }, 201)
  } catch (error) {
    console.error('Error creating customer contact:', error)
    throw error
  }
})

// PATCH /api/com-customers/:idCustomer/contacts/:idContact - Update existing contact
comCustomerRouter.patch('/:idCustomer/contacts/:idContact', async (c) => {
  try {
    const idCustomer = parseInt(c.req.param('idCustomer'))
    const idContact = parseInt(c.req.param('idContact'))
    if (isNaN(idCustomer) || isNaN(idContact)) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'Invalid customer or contact ID' },
        400
      )
    }

    let input: UpdateComCustomerContactInput
    try {
      input = await c.req.json<UpdateComCustomerContactInput>()
    } catch (parseErr: any) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: `Invalid JSON body: ${parseErr.message}` },
        400
      )
    }
    const updated = await updateCustomerContact(idContact, input)

    if (!updated) {
      return c.json<ApiResponse<ComCustomerContactDTO>>(
        { success: false, error: 'Contact not found' },
        404
      )
    }

    return c.json<ApiResponse<ComCustomerContactDTO>>({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating customer contact:', error)
    throw error
  }
})

// DELETE /api/com-customers/:idCustomer/contacts/:idContact - Delete contact
comCustomerRouter.delete('/:idCustomer/contacts/:idContact', async (c) => {
  try {
    const idCustomer = parseInt(c.req.param('idCustomer'))
    const idContact = parseInt(c.req.param('idContact'))
    if (isNaN(idCustomer) || isNaN(idContact)) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Invalid customer or contact ID' },
        400
      )
    }

    const deleted = await deleteCustomerContact(idContact)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Contact not found' },
        404
      )
    }

    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id: idContact } })
  } catch (error) {
    console.error('Error deleting customer contact:', error)
    throw error
  }
})
