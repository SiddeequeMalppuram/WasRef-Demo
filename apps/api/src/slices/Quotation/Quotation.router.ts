//#region src/slices/Quotation/Quotation.router.ts
/**
 * Quotation router — all /api/quotation/* endpoints.
 * Standalone document module: no ledger (Com_Main) impact.
 */
//#endregion

import { Hono } from 'hono'
import {
  getQuotationSettings,
  updateQuotationSettings,
  getQuotationStatuses,
  getQuotationStatusById,
  createQuotationStatus,
  updateQuotationStatus,
  deleteQuotationStatus,
  nextQuotationNumber,
  getQuotations,
  getQuotationById,
  getQuotationHistory,
  createQuotation,
  updateQuotation,
  setQuotationStatus,
  deleteQuotation,
  restoreQuotation,
} from './Quotation.handlers.js'
import type { ApiResponse } from '../Abstracts/Aib.types.js'
import type {
  QuotationSettingsDTO,
  UpdateQuotationSettingsInput,
  QuotationStatusDTO,
  CreateQuotationStatusInput,
  UpdateQuotationStatusInput,
  QuotationDTO,
  CreateQuotationInput,
  UpdateQuotationInput,
} from './Quotation.types.js'

export const quotationRouter = new Hono()

// -- Settings ------------------------------------------------------------------

quotationRouter.get('/quotation-settings', async (c) => {
  try {
    const data = await getQuotationSettings()
    return c.json<ApiResponse<QuotationSettingsDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotation settings:', error)
    return c.json<ApiResponse<QuotationSettingsDTO>>({ success: false, error: 'Failed to get quotation settings' }, 500)
  }
})

quotationRouter.patch('/quotation-settings', async (c) => {
  try {
    const input = (await c.req.json()) as UpdateQuotationSettingsInput
    const data = await updateQuotationSettings(input)
    return c.json<ApiResponse<QuotationSettingsDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating Quotation settings:', error)
    return c.json<ApiResponse<QuotationSettingsDTO>>({ success: false, error: 'Failed to update quotation settings' }, 500)
  }
})

// -- Status lookup -------------------------------------------------------------

quotationRouter.get('/quotation-statuses', async (c) => {
  try {
    const data = await getQuotationStatuses()
    return c.json<ApiResponse<QuotationStatusDTO[]>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotation statuses:', error)
    return c.json<ApiResponse<QuotationStatusDTO[]>>({ success: false, error: 'Failed to get quotation statuses' }, 500)
  }
})

quotationRouter.get('/quotation-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Invalid status ID' }, 400)
    }
    const data = await getQuotationStatusById(id)
    if (!data) {
      return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Status not found' }, 404)
    }
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotation status:', error)
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Failed to get quotation status' }, 500)
  }
})

quotationRouter.post('/quotation-statuses', async (c) => {
  try {
    const input = (await c.req.json()) as CreateQuotationStatusInput
    if (!input?.label) {
      return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Label is required' }, 400)
    }
    const data = await createQuotationStatus(input)
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: true, data }, 201)
  } catch (error) {
    console.error('Error creating Quotation status:', error)
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Failed to create quotation status' }, 500)
  }
})

quotationRouter.patch('/quotation-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Invalid status ID' }, 400)
    }
    const input = (await c.req.json()) as UpdateQuotationStatusInput
    const data = await updateQuotationStatus(id, input)
    if (!data) {
      return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Status not found' }, 404)
    }
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating Quotation status:', error)
    return c.json<ApiResponse<QuotationStatusDTO>>({ success: false, error: 'Failed to update quotation status' }, 500)
  }
})

quotationRouter.delete('/quotation-statuses/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Invalid status ID' }, 400)
    }
    const data = await deleteQuotationStatus(id)
    if (!data) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Status not found' }, 404)
    }
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting Quotation status:', error)
    return c.json<ApiResponse<null>>({ success: false, error: 'Failed to delete quotation status' }, 500)
  }
})

// -- Quotation headers ---------------------------------------------------------

quotationRouter.get('/quotations/next-number', async (c) => {
  try {
    const iddParam = c.req.query('idd')
    const idd = iddParam ? parseInt(iddParam) : undefined
    const data = await nextQuotationNumber(idd && !isNaN(idd) ? idd : undefined)
    return c.json<ApiResponse<string>>({ success: true, data })
  } catch (error) {
    console.error('Error generating next Quotation number:', error)
    return c.json<ApiResponse<string>>({ success: false, error: 'Failed to generate next number' }, 500)
  }
})

quotationRouter.get('/quotations', async (c) => {
  try {
    const q = c.req.query()
    const params = {
      from: q.from ? parseInt(q.from) : undefined,
      to: q.to ? parseInt(q.to) : undefined,
      idCustomer: q.idCustomer ? parseInt(q.idCustomer) : undefined,
      idStatus: q.idStatus ? parseInt(q.idStatus) : undefined,
      search: q.search || undefined,
      includeDeleted: q.includeDeleted === '1' || q.includeDeleted === 'true',
      includeAllVersions: q.includeAllVersions === '1' || q.includeAllVersions === 'true',
    }
    const data = await getQuotations(params)
    return c.json<ApiResponse<QuotationDTO[]>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotations:', error)
    return c.json<ApiResponse<QuotationDTO[]>>({ success: false, error: 'Failed to get quotations' }, 500)
  }
})

quotationRouter.get('/quotations/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const data = await getQuotationById(id)
    if (!data) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Quotation not found' }, 404)
    }
    return c.json<ApiResponse<QuotationDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotation:', error)
    return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Failed to get quotation' }, 500)
  }
})

quotationRouter.get('/quotations/:id/history', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationDTO[]>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const data = await getQuotationHistory(id)
    return c.json<ApiResponse<QuotationDTO[]>>({ success: true, data })
  } catch (error) {
    console.error('Error getting Quotation history:', error)
    return c.json<ApiResponse<QuotationDTO[]>>({ success: false, error: 'Failed to get quotation history' }, 500)
  }
})

quotationRouter.post('/quotations', async (c) => {
  try {
    const input = (await c.req.json()) as CreateQuotationInput
    if (!input?.idd || !input?.idCustomer) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'idd and idCustomer are required' }, 400)
    }
    const data = await createQuotation(input)
    return c.json<ApiResponse<QuotationDTO>>({ success: true, data }, 201)
  } catch (error) {
    console.error('Error creating Quotation:', error)
    return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Failed to create quotation' }, 500)
  }
})

quotationRouter.patch('/quotations/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const input = (await c.req.json()) as UpdateQuotationInput
    const data = await updateQuotation(id, input)
    if (!data) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Quotation not found' }, 404)
    }
    return c.json<ApiResponse<QuotationDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating Quotation:', error)
    return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Failed to update quotation' }, 500)
  }
})

quotationRouter.post('/quotations/:id/status', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const body = (await c.req.json()) as { idStatus?: number }
    if (!body?.idStatus) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'idStatus is required' }, 400)
    }
    const data = await setQuotationStatus(id, body.idStatus)
    if (!data) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Quotation not found' }, 404)
    }
    return c.json<ApiResponse<QuotationDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error updating Quotation status:', error)
    return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Failed to update quotation status' }, 500)
  }
})

quotationRouter.post('/quotations/:id/restore', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const data = await restoreQuotation(id)
    if (!data) {
      return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Quotation not found' }, 404)
    }
    return c.json<ApiResponse<QuotationDTO>>({ success: true, data })
  } catch (error) {
    console.error('Error restoring Quotation:', error)
    return c.json<ApiResponse<QuotationDTO>>({ success: false, error: 'Failed to restore quotation' }, 500)
  }
})

quotationRouter.delete('/quotations/:id', async (c) => {
  try {
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Invalid quotation ID' }, 400)
    }
    const data = await deleteQuotation(id)
    if (!data) {
      return c.json<ApiResponse<null>>({ success: false, error: 'Quotation not found' }, 404)
    }
    return c.json<ApiResponse<null>>({ success: true, data: null })
  } catch (error) {
    console.error('Error deleting Quotation:', error)
    return c.json<ApiResponse<null>>({ success: false, error: 'Failed to delete quotation' }, 500)
  }
})
