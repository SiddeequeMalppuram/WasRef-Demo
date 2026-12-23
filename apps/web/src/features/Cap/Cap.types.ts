//#region apps/web/src/features/Cap/Cap.types.ts
/**
 * Capital-specific type definitions for the standalone Cap feature.
 * Mirrors apps/api/src/slices/Cap/Cap.types.ts.
 *
 * Covers 7 sub-domains in order: Asset, Expense, Deposit, Income, Credit, Debit, Stake
 */
//#endregion

// ── Unified Day-Item DTO ──────

export type CapType = 'asset' | 'expense' | 'deposit' | 'income' | 'credit' | 'debit' | 'stake' | 'stakePaid' | 'stakeInvest'

export interface CapItemDTO {
  type: CapType
  id: number
  idd: number
  partyName: string
  amount: number
  discount: number
  paid: number
  vat: number
  vAmount: number
  finalized: number
}

export interface CapitalsDetailDTO {
  idDate: number
  date: string
  wDay: string
  items: CapItemDTO[]
}

// ── Lookup ──────

export interface CapLookup {
  idCategory?: number
  idDescriptionSub?: number
  category?: string
  descriptionSub?: string
}

// ── Cap_Asset Types ──────

export interface CapAssetDetailDTO {
  idAsset: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number | null; idSupplier: number; categoryName: string
  supplierName: string; billNo: string | null
  vat: number; amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number; finalized: number
}
export interface CreateCapAssetInput {
  idCategory?: number | null; idd: number; idPaid: number; idLogin?: number; idBatch?: number; idCashier?: number; idSupplier: number
  billNo?: string | null; vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface UpdateCapAssetInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idSupplier?: number; billNo?: string | null
  vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface CapAssetSubDetailDTO {
  idAssetSub: number; idAsset: number; idDescriptionSub: number; descriptionName: string
  vatSub: number; vAmountSub: number; qty: number; rate: number; amountSub: number
}
export interface CreateCapAssetSubInput { idAsset: number; idDescriptionSub: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface UpdateCapAssetSubInput { idDescriptionSub?: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface CapAssetCashDTO { idAssetCash: number; idAsset: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; assetPaid: number }

// ── Cap_Expense Types ──────

export interface CapExpenseDetailDTO {
  idExpense: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number | null; idSupplier: number; categoryName: string
  supplierName: string; billNo: string | null
  vat: number; amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number; finalized: number
}
export interface CreateCapExpenseInput {
  idCategory?: number | null; idd: number; idPaid: number; idLogin?: number; idBatch?: number; idCashier?: number; idSupplier: number
  billNo?: string | null; vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface UpdateCapExpenseInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idSupplier?: number; billNo?: string | null
  vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface CapExpenseSubDetailDTO {
  idExpenseSub: number; idExpense: number; idDescriptionSub: number; descriptionName: string
  vatSub: number; vAmountSub: number; qty: number; rate: number; amountSub: number
}
export interface CreateCapExpenseSubInput { idExpense: number; idDescriptionSub: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface UpdateCapExpenseSubInput { idDescriptionSub?: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface CapExpenseCashDTO { idExpenseCash: number; idExpense: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; expensePaid: number }

// ── Cap_Deposit Types ──────

export interface CapDepositDetailDTO {
  idDeposit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idResources: number; resourcesName: string; description: string | null; cashOut: number; cashIn: number
}
export interface CreateCapDepositInput { idd: number; idPaid: number; idLogin?: number; idCashier?: number; idResources: number; description?: string | null; cashOut?: number; cashIn?: number }
export interface UpdateCapDepositInput { idd?: number; idPaid?: number; idCashier?: number; idResources?: number; description?: string | null; cashOut?: number; cashIn?: number }
export interface CapDepositCashDTO { idDepositCash: number; idDeposit: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; cashOut: number; cashIn: number }

// ── Cap_Income Types ──────

export interface CapIncomeDetailDTO {
  idIncome: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number | null; idCustomer: number; categoryName: string
  customerName: string; billNo: string | null
  vat: number; amount: number; vAmount: number; discount: number; total: number; paid: number; balance: number; finalized: number
}
export interface CreateCapIncomeInput {
  idCategory?: number | null; idd: number; idPaid: number; idLogin?: number; idBatch?: number; idCashier?: number; idCustomer: number
  billNo?: string | null; vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface UpdateCapIncomeInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idCustomer?: number; billNo?: string | null
  vat?: number; amount?: number; vAmount?: number; discount?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface CapIncomeSubDetailDTO {
  idIncomeSub: number; idIncome: number; idDescriptionSub: number; descriptionName: string
  vatSub: number; vAmountSub: number; qty: number; rate: number; amountSub: number
}
export interface CreateCapIncomeSubInput { idIncome: number; idDescriptionSub: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface UpdateCapIncomeSubInput { idDescriptionSub?: number; vatSub?: number; vAmountSub?: number; qty?: number; rate?: number; amountSub?: number }
export interface CapIncomeCashDTO { idIncomeCash: number; idIncome: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; incomePaid: number }

// ── Cap_Credit Types ──────

export interface CapCreditDetailDTO {
  idCredit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number | null; idCustomer: number; categoryName: string; customerName: string
  credit: number; creditIncome: number; paid: number
}
export interface CreateCapCreditInput {
  idCategory?: number | null; idd: number; idPaid: number; idLogin?: number; idCashier?: number; idCustomer: number
  credit?: number; creditIncome?: number; paid?: number
}
export interface UpdateCapCreditInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idCustomer?: number
  credit?: number; creditIncome?: number; paid?: number
}
export interface CapCreditIncomeDetailDTO {
  idCreditIncome: number; idCredit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string; description: string; creditIncome: number
}
export interface CreateCapCreditIncomeInput { idCredit: number; idd: number; idPaid: number; idLogin?: number; idCashier?: number; description?: string; creditIncome?: number }
export interface UpdateCapCreditIncomeInput { idd?: number; idPaid?: number; idCashier?: number; description?: string; creditIncome?: number }
export interface CapCreditPaymentDetailDTO {
  idCreditPayment: number; idCredit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  paymentType: string; dateSchedule: number; amoutSchedule: number; description: string; paid: number
}
export interface CreateCapCreditPaymentInput { idCredit: number; idd: number; idPaid: number; idLogin?: number; idCashier?: number; paymentType?: string; dateSchedule?: number; amoutSchedule?: number; description?: string; paid?: number }
export interface UpdateCapCreditPaymentInput { idd?: number; idPaid?: number; paymentType?: string; dateSchedule?: number; amoutSchedule?: number; description?: string; paid?: number }
export interface CapCreditCashDTO { idCreditCash: number; idCreditPayment: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; creditCash: number }

// ── Cap_Debit Types ──────

export interface CapDebitDetailDTO {
  idDebit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  idCategory: number | null; idSupplier: number; categoryName: string; supplierName: string
  debit: number; debitExpense: number; total: number; paid: number; balance: number; finalized: number
}
export interface CreateCapDebitInput {
  idCategory?: number | null; idd: number; idPaid: number; idLogin?: number; idCashier?: number; idSupplier: number
  debit?: number; debitExpense?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface UpdateCapDebitInput {
  idd?: number; idPaid?: number; idCashier?: number; idCategory?: number | null; idSupplier?: number
  debit?: number; debitExpense?: number; total?: number; paid?: number; balance?: number; finalized?: number
}
export interface CapDebitExpenseDetailDTO {
  idDebitExpense: number; idDebit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string; description: string; debitExpense: number
}
export interface CreateCapDebitExpenseInput { idDebit: number; idd: number; idPaid: number; idLogin?: number; idCashier?: number; description?: string; debitExpense?: number }
export interface UpdateCapDebitExpenseInput { idd?: number; idPaid?: number; idCashier?: number; description?: string; debitExpense?: number }
export interface CapDebitPaymentDetailDTO {
  idDebitPayment: number; idDebit: number; idd: number; iddFormatted: string; idPaid: number
  idLogin: number; loginName: string; idCashier: number; cashierName: string
  paymentType: string; dateSchedule: number; amoutSchedule: number; description: string; paid: number
}
export interface CreateCapDebitPaymentInput { idDebit: number; idd: number; idPaid: number; idLogin?: number; idCashier?: number; paymentType?: string; dateSchedule?: number; amoutSchedule?: number; description?: string; paid?: number }
export interface UpdateCapDebitPaymentInput { idd?: number; idPaid?: number; idCashier?: number; paymentType?: string; dateSchedule?: number; amoutSchedule?: number; description?: string; paid?: number }
export interface CapDebitCashDTO { idDebitCash: number; idDebitPayment: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; debitPaid: number }

// ── Cap_Stake Types ──────

export interface CapStakeDetailDTO {
  idStake: number; idd: number; iddFormatted: string; idLogin: number; loginName: string
  idResources: number; resourcesName: string; description: string | null
  investorProfit: number; partnerProfit: number; ownerProfit: number; finalized: number
}
export interface CreateCapStakeInput { idd: number; idLogin?: number; idResources: number; description?: string | null; investorProfit?: number; partnerProfit?: number; ownerProfit?: number; finalized?: number }
export interface UpdateCapStakeInput { idd?: number; idResources?: number; description?: string | null; investorProfit?: number; partnerProfit?: number; ownerProfit?: number; finalized?: number }

export interface CapStakePaidDetailDTO {
  idStakePaid: number; idd: number; iddFormatted: string; idLogin: number; loginName: string
  idPaid: number; idCashier: number; cashierName: string; idResources: number; resourcesName: string
  description: string | null; paid: number; finalized: number
}
export interface CreateCapStakePaidInput { idd: number; idLogin?: number; idPaid: number; idCashier?: number; idResources: number; description?: string | null; paid?: number; finalized?: number }
export interface UpdateCapStakePaidInput { idd?: number; idPaid?: number; idCashier?: number; idResources?: number; description?: string | null; paid?: number; finalized?: number }
export interface CapStakePaidCashDTO { idStakePaidCash: number; idStakePaid: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; stakePaid: number }

export interface CapStakeInvestDetailDTO {
  idStakeInvest: number; idd: number; iddFormatted: string; idLogin: number; loginName: string
  idPaid: number; idCashier: number; cashierName: string; idResources: number; resourcesName: string
  description: string | null; investDeposit: number; investWithdrawal: number; finalized: number
}
export interface CreateCapStakeInvestInput { idd: number; idLogin?: number; idPaid: number; idCashier?: number; idResources: number; description?: string | null; investDeposit?: number; investWithdrawal?: number; finalized?: number }
export interface UpdateCapStakeInvestInput { idd?: number; idPaid?: number; idCashier?: number; idResources?: number; description?: string | null; investDeposit?: number; investWithdrawal?: number; finalized?: number }
export interface CapStakeInvestCashDTO { idStakeInvestCash: number; idStakeInvest: number; idd: number; idUpdate: number; idPaid: number; idLogin: number; idCashier: number; investDeposit: number; investWithdrawal: number }

// ── Column Definitions ──────

export interface CapColumnDef { key: string; label: string; align: 'left' | 'center' | 'right'; compute?: (row: Record<string, unknown>) => number }

export const CAPITAL_MAIN_COLUMNS: CapColumnDef[] = [
  { key: 'idDate', label: 'IDDate', align: 'left' },
  { key: 'Cap_Asset', label: 'Asset', align: 'right' },
  { key: 'Cap_AssetPaid', label: 'Asset Paid', align: 'right' },
  { key: 'Cap_Expense', label: 'Expense', align: 'right' },
  { key: 'Cap_ExpensePaid', label: 'Exp Paid', align: 'right' },
  { key: 'Cap_Income', label: 'Income', align: 'right' },
  { key: 'Cap_IncomePaid', label: 'Income Paid', align: 'right' },
  { key: 'Cap_Credit', label: 'Credit', align: 'right' },
  { key: 'Cap_CreditIncome', label: 'Credit Inc', align: 'right' },
  { key: 'Cap_CreditPaid', label: 'Credit Paid', align: 'right' },
  { key: 'Cap_Debit', label: 'Debit', align: 'right' },
  { key: 'Cap_DebitExpense', label: 'Debit Exp', align: 'right' },
  { key: 'Cap_DebitPaid', label: 'Debit Paid', align: 'right' },
  { key: 'Stake_Invest', label: 'Invest', align: 'right' },
  { key: 'Stake_Paid', label: 'Stake Paid', align: 'right' },
]

export interface CapMainColumnGroup {
  key: string
  name: string
  headerClass: string
  columns: CapColumnDef[]
}

/** 7 groups in user-specified order: Asset → Expense → Deposit → Income → Credit → Debit → Stake */
export const CAPITAL_MAIN_GROUPS: CapMainColumnGroup[] = [
  { key: 'asset', name: 'Asset', headerClass: 'bg-sky-500/25', columns: [
    { key: 'Cap_Asset', label: 'Amount', align: 'left' },
    { key: 'Cap_AssetPaid', label: 'Paid', align: 'center' },
    { key: 'Cap_AssetBal', label: 'Balance', align: 'left', compute: (r) => (Number(r.Cap_Asset) || 0) - (Number(r.Cap_AssetPaid) || 0) },
  ]},
  { key: 'expense', name: 'Expense', headerClass: 'bg-violet-500/25', columns: [
    { key: 'Cap_Expense', label: 'Amount', align: 'center' },
    { key: 'Cap_ExpensePaid', label: 'Paid', align: 'center' },
    { key: 'Cap_ExpenseBal', label: 'Balance', align: 'center', compute: (r) => (Number(r.Cap_Expense) || 0) - (Number(r.Cap_ExpensePaid) || 0) },
  ]},
  { key: 'deposit', name: 'Deposit', headerClass: 'bg-emerald-500/25', columns: [
    { key: 'Cash_DepositIN', label: 'IN', align: 'center' },
    { key: 'Cash_DepositOut', label: 'OUT', align: 'center' },
    { key: 'Cash_DepositBal', label: 'Balance', align: 'center', compute: (r) => (Number(r.Cash_DepositIN) || 0) - (Number(r.Cash_DepositOut) || 0) },
  ]},
  { key: 'income', name: 'Income', headerClass: 'bg-amber-500/25', columns: [
    { key: 'Cap_Income', label: 'Amount', align: 'center' },
    { key: 'Cap_IncomePaid', label: 'Paid', align: 'center' },
    { key: 'Cap_IncomeBal', label: 'Balance', align: 'center', compute: (r) => (Number(r.Cap_Income) || 0) - (Number(r.Cap_IncomePaid) || 0) },
  ]},
  { key: 'credit', name: 'Credit', headerClass: 'bg-teal-500/25', columns: [
    { key: 'Cap_Credit', label: 'Credit', align: 'center' },
    { key: 'Cap_CreditIncome', label: 'Income', align: 'center' },
    { key: 'Cap_CreditPaid', label: 'Paid', align: 'center' },
  ]},
  { key: 'debit', name: 'Debit', headerClass: 'bg-rose-500/25', columns: [
    { key: 'Cap_Debit', label: 'Debit', align: 'center' },
    { key: 'Cap_DebitExpense', label: 'Expense', align: 'center' },
    { key: 'Cap_DebitPaid', label: 'Paid', align: 'center' },
  ]},
  { key: 'stake', name: 'Stake', headerClass: 'bg-orange-500/25', columns: [
    { key: 'Stake_Invest', label: 'Invest', align: 'center' },
    { key: 'Stake_InvestWithdrawal', label: 'Withdraw', align: 'center' },
    { key: 'Stake_Paid', label: 'Paid', align: 'center' },
  ]},
]
