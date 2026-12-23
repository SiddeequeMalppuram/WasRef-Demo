import type { AddOrderProposalInput } from './Bot.types'
import type { CreateWorkWorkInput, LookupData, WorkCustomerDTO } from '../Work/Work.types'
import type { User } from '../Auth'

function todayIDD(): number {
  const now = new Date()
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()
}

function nowTimeNum(): number {
  const now = new Date()
  return now.getHours() * 10000 + Math.floor(now.getMinutes() / 15) * 1500
}

function isoDateToNum(value: string): number {
  const [year, month, day] = value.split('-')
  return Number(`${year}${month}${day}`)
}

function timeSelectToNum(value: string): number {
  const [hours, minutes] = value.split(':')
  return Number(`${hours}${minutes}00`)
}

function resolveDefaultStageId(stages: LookupData['stages']): number {
  const activeStage = stages.find((stage) => stage.label.trim().toLowerCase() === 'active')
  return activeStage?.idStage ?? stages[0]?.idStage ?? 1
}

function resolveDefaultDirectorId(
  user: Pick<User, 'idCashier' | 'idDirector'> | null,
  lookupData: Pick<LookupData, 'allResources' | 'directors'>,
): number {
  if (user?.idCashier) return user.idCashier
  const shop = lookupData.allResources.find((resource) => resource.resourceName === 'Shop')
  return user?.idDirector || shop?.idResources || lookupData.directors[0]?.idResources || 10
}

export type BotWorkCustomerMatch =
  | { status: 'found'; customer: WorkCustomerDTO }
  | { status: 'none' | 'ambiguous' | 'invalid_phone' }

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}

function normalizePhone(value: string | null | undefined): string {
  const digits = (value ?? '').replace(/\D/g, '')
  return digits.startsWith('00') ? digits.slice(2) : digits
}

export function resolveBotWorkCustomer(
  input: Pick<AddOrderProposalInput, 'customerName' | 'customerPhone'>,
  customers: WorkCustomerDTO[],
): BotWorkCustomerMatch {
  let matches = customers.filter((customer) => normalizeName(customer.customerName) === normalizeName(input.customerName))

  if (input.customerPhone !== undefined) {
    const phone = normalizePhone(input.customerPhone)
    if (!phone) return { status: 'invalid_phone' }
    matches = matches.filter((customer) =>
      [customer.phone1, customer.phone2].some((candidate) => {
        const candidatePhone = normalizePhone(candidate)
        return candidatePhone.length > 0 && candidatePhone === phone
      }),
    )
  }

  if (matches.length === 0) return { status: 'none' }
  if (matches.length > 1) return { status: 'ambiguous' }
  return { status: 'found', customer: matches[0] }
}

export function buildBotWorkOrderPayload(
  input: AddOrderProposalInput,
  customer: WorkCustomerDTO,
  user: Pick<User, 'idLogin' | 'idCashier' | 'idDirector' | 'idd'> | null,
  lookupData: Pick<LookupData, 'statuses' | 'stages' | 'allResources' | 'directors'>,
): CreateWorkWorkInput {
  const idd = user?.idd || todayIDD()

  return {
    billNo: input.billNo ?? null,
    idd,
    idPaid: idd,
    idLogin: user?.idLogin || 1,
    idCustomer: customer.idCustomer,
    idProducer: 11,
    idDirector: resolveDefaultDirectorId(user, lookupData),
    idExecutor: 10,
    idHelper: 10,
    idStatus: lookupData.statuses[0]?.idStatus || 1,
    idStage: resolveDefaultStageId(lookupData.stages),
    workAmount: 0,
    discount: 0,
    cashIN: 0,
    workPaid: 0,
    vatAmount: 0,
    prodAmount: 0,
    work_Exp: 0,
    work_ExpPaid: 0,
    lock: 0,
    dateOrder: input.dateOrder ? isoDateToNum(input.dateOrder) : todayIDD(),
    timeOrder: input.timeOrder ? timeSelectToNum(input.timeOrder) : nowTimeNum(),
    pending: 0,
    refunded: 0,
    finalized: 0,
    pay: 0,
  }
}
