//#region src/slices/Com/Supplier/index.ts
/**
 * This file exports the ComSupplier management router and related types.
 * Provides RESTful endpoints for ComSupplier CRUD operations.
 * Endpoints:
 * - GET /api/com-suppliers - List suppliers with optional filtering and sorting
 * - GET /api/com-suppliers/:id - Get single supplier by ID
 * - POST /api/com-suppliers - Create new supplier
 * - PATCH /api/com-suppliers/:id - Update existing supplier
 * - DELETE /api/com-suppliers/:id - Delete supplier
 * - GET /api/com-suppliers/:idSupplier/contacts - Get contacts for a supplier
 * - POST /api/com-suppliers/:idSupplier/contacts - Create new contact
 * - PATCH /api/com-suppliers/:idSupplier/contacts/:idContact - Update contact
 * - DELETE /api/com-suppliers/:idSupplier/contacts/:idContact - Delete contact
 * - GET /api/com-suppliers/cities - Get distinct cities
 */
//#endregion

import { Hono } from 'hono'
import { cacheStrategies } from '../../../middleware/cache'
import { metrics } from '../../../telemetry/metrics.js'
import {
  getComSuppliers,
  getComSupplierById,
  createComSupplier,
  updateComSupplier,
  deleteComSupplier,
  getSupplierContacts,
  createSupplierContact,
  updateSupplierContact,
  deleteSupplierContact,
  getDistinctCities,
  getDistinctAddresses,
} from './Supplier.handlers.js'
import type { ApiResponse } from '../../Abstracts/Aib.types.js'
import type {
  ComSupplierDTO,
  CreateComSupplierInput,
  UpdateComSupplierInput,
  ComSupplierContactDTO,
  CreateComSupplierContactInput,
  UpdateComSupplierContactInput,
} from './Supplier.types.js'

export const comSupplierRouter = new Hono()

// GET /api/com-suppliers - List all suppliers
comSupplierRouter.get('/', cacheStrategies.user, async (c) => {
  try {
    const search = c.req.query('search')
    const sort = c.req.query('sort') as 'supplierName' | 'firstName' | 'lastName' | 'city' | 'country' | undefined
    const order = c.req.query('order') as 'asc' | 'desc' | undefined

    const suppliers = await getComSuppliers({ search, sort, order })
    return c.json<ApiResponse<ComSupplierDTO[]>>({ success: true, data: suppliers })
  } catch (error) {
    console.error('Error fetching ComSuppliers:', error)
    throw error  // → app.onError handles response + persistence + Loki push
  }
})

// POST /api/com-suppliers - Create new supplier
comSupplierRouter.post('/', cacheStrategies.noCache, async (c) => {
  try {
    const input = await c.req.json<CreateComSupplierInput>()

    // Basic validation
    if (!input.firstName) {
      return c.json<ApiResponse<ComSupplierDTO>>(
        { success: false, error: 'firstName is required' },
        400
      )
    }

    const created = await createComSupplier(input)
    metrics.suppliersCreated.inc()
    return c.json<ApiResponse<ComSupplierDTO>>({ success: true, data: created }, 201)
  } catch (error) {
    console.error('Error creating ComSupplier:', error)
    throw error
  }
})

// GET /api/com-suppliers/cities - Get distinct cities (must come before /:id)
comSupplierRouter.get('/cities', async (c) => {
  try {
    const search = c.req.query('search')
    const cities = await getDistinctCities(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: cities })
  } catch (error) {
    console.error('Error fetching cities:', error)
    throw error
  }
})

// GET /api/com-suppliers/addresses - Get distinct addresses (must come before /:id)
comSupplierRouter.get('/addresses', async (c) => {
  try {
    const search = c.req.query('search')
    const addresses = await getDistinctAddresses(search)
    return c.json<ApiResponse<string[]>>({ success: true, data: addresses })
  } catch (error) {
    console.error('Error fetching addresses:', error)
    throw error
  }
})

// ── Supplier Contact Routes (must come before /:id) ─────────────────────────────────

// GET /api/com-suppliers/:idSupplier/contacts - Get contacts for a supplier
comSupplierRouter.get('/:idSupplier/contacts', async (c) => {
  try {
    const idSupplier = parseInt(c.req.param('idSupplier'))
    if (isNaN(idSupplier)) {
      return c.json<ApiResponse<ComSupplierContactDTO[]>>(
        { success: false, error: 'Invalid supplier ID' },
        400
      )
    }

    const contacts = await getSupplierContacts(idSupplier)
    return c.json<ApiResponse<ComSupplierContactDTO[]>>({ success: true, data: contacts })
  } catch (error: any) {
    console.error('Error fetching supplier contacts:', error)
    return c.json<ApiResponse<ComSupplierContactDTO[]>>(
      { success: false, error: error.message || 'Failed to fetch contacts' },
      500
    )
  }
})

// POST /api/com-suppliers/:idSupplier/contacts - Create new contact
comSupplierRouter.post('/:idSupplier/contacts', cacheStrategies.noCache, async (c) => {
  try {
    const idSupplier = parseInt(c.req.param('idSupplier'))
    if (isNaN(idSupplier)) {
      return c.json<ApiResponse<ComSupplierContactDTO>>(
        { success: false, error: 'Invalid supplier ID' },
        400
      )
    }

    const contactInput = await c.req.json<CreateComSupplierContactInput>()
    const input: CreateComSupplierContactInput = {
      ...contactInput,
      idSupplier,
    }

    // Basic validation
    if (!input.contactName) {
      return c.json<ApiResponse<ComSupplierContactDTO>>(
        { success: false, error: 'contactName is required' },
        400
      )
    }

    const created = await createSupplierContact(input)
    return c.json<ApiResponse<ComSupplierContactDTO>>({ success: true, data: created }, 201)
  } catch (error: any) {
    console.error('Error creating supplier contact:', error)
    return c.json<ApiResponse<ComSupplierContactDTO>>(
      { success: false, error: error.message || 'Failed to create contact' },
      500
    )
  }
})

// PATCH /api/com-suppliers/:idSupplier/contacts/:idContact - Update existing contact
comSupplierRouter.patch('/:idSupplier/contacts/:idContact', cacheStrategies.noCache, async (c) => {
  try {
    const idSupplier = parseInt(c.req.param('idSupplier'))
    const idContact = parseInt(c.req.param('idContact'))
    if (isNaN(idSupplier) || isNaN(idContact)) {
      return c.json<ApiResponse<ComSupplierContactDTO>>(
        { success: false, error: 'Invalid supplier or contact ID' },
        400
      )
    }

    const input = await c.req.json<UpdateComSupplierContactInput>()
    const updated = await updateSupplierContact(idContact, input)

    if (!updated) {
      return c.json<ApiResponse<ComSupplierContactDTO>>(
        { success: false, error: 'Contact not found' },
        404
      )
    }

    return c.json<ApiResponse<ComSupplierContactDTO>>({ success: true, data: updated })
  } catch (error: any) {
    console.error('Error updating supplier contact:', error)
    return c.json<ApiResponse<ComSupplierContactDTO>>(
      { success: false, error: error.message || 'Failed to update contact' },
      500
    )
  }
})

// DELETE /api/com-suppliers/:idSupplier/contacts/:idContact - Delete contact
comSupplierRouter.delete('/:idSupplier/contacts/:idContact', async (c) => {
  try {
    const idSupplier = parseInt(c.req.param('idSupplier'))
    const idContact = parseInt(c.req.param('idContact'))
    if (isNaN(idSupplier) || isNaN(idContact)) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Invalid supplier or contact ID' },
        400
      )
    }

    const deleted = await deleteSupplierContact(idContact)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Contact not found' },
        404
      )
    }

    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id: idContact } })
  } catch (error: any) {
    console.error('Error deleting supplier contact:', error)
    return c.json<ApiResponse<{ id: number }>>(
      { success: false, error: error.message || 'Failed to delete contact' },
      500
    )
  }
})

// ── Supplier CRUD Routes (generic /:id must come after specific routes) ───────────

// GET /api/com-suppliers/:id - Get single supplier by ID
comSupplierRouter.get('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComSupplierDTO>>(
        { success: false, error: 'Invalid supplier ID' },
        400
      )
    }

    const supplier = await getComSupplierById(id)
    if (!supplier) {
      return c.json<ApiResponse<ComSupplierDTO>>(
        { success: false, error: 'Supplier not found' },
        404
      )
    }

    return c.json<ApiResponse<ComSupplierDTO>>({ success: true, data: supplier })
  } catch (error) {
    console.error('Error fetching ComSupplier:', error)
    throw error
  }
})

// PATCH /api/com-suppliers/:id - Update existing supplier
comSupplierRouter.patch('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<ComSupplierDTO>>(
        { success: false, error: 'Invalid supplier ID' },
        400
      )
    }

    const input = await c.req.json<UpdateComSupplierInput>()
    const updated = await updateComSupplier(id, input)

    if (!updated) {
      return c.json<ApiResponse<ComSupplierDTO>>(
        { success: false, error: 'Supplier not found' },
        404
      )
    }

    return c.json<ApiResponse<ComSupplierDTO>>({ success: true, data: updated })
  } catch (error) {
    console.error('Error updating ComSupplier:', error)
    throw error
  }
})

// DELETE /api/com-suppliers/:id - Delete supplier
comSupplierRouter.delete('/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Invalid supplier ID' },
        400
      )
    }

    const deleted = await deleteComSupplier(id)
    if (!deleted) {
      return c.json<ApiResponse<{ id: number }>>(
        { success: false, error: 'Supplier not found' },
        404
      )
    }

    return c.json<ApiResponse<{ id: number }>>({ success: true, data: { id } })
  } catch (error) {
    console.error('Error deleting ComSupplier:', error)
    throw error
  }
})
