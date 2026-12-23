//#region apps/web/src/features/Exp/TabExp/shared/useTabExpLookups.ts
/**
 * useTabExpLookups — loads the lookup sets needed by each mobile expense form.
 *
 * Mirrors the lookup loading done inside the desktop forms (ExpDailyForm,
 * ExpMonthlyForm, ExpYearlyForm, ExpEmployeeForm, ExpEmpSalaryForm,
 * ExpEmpOverTimeForm, ExpEmpPaidForm) but in one reusable hook.
 */
//#endregion

import { useCallback, useEffect, useMemo, useState } from 'react'
import { getComResources } from '@/features/Com/Resources/Resources.api'
import type { ComResourceDTO } from '@/features/Com/Resources/Resources.types'
import { getComSuppliers } from '@/features/Com/Supplier/Supplier.api'
import type { ComSupplierDTO } from '@/features/Com/Supplier/Supplier.types'
import { getIDMain } from '@/features/Work/Work.api'
import {
  getExpDailyCategories,
  getExpDailyDescriptionSubs,
  getExpEmpPaidDescriptions,
  getExpMonthlyCategories,
  getExpMonthlyDescriptionSubs,
  getExpYearlyCategories,
  getExpYearlyDescriptionSubs,
} from '../../Exp.api'
import type { ExpLookup } from '../../Exp.types'

export type TabExpLookupKind = 'daily' | 'monthly' | 'yearly' | 'employee' | 'salary' | 'overtime' | 'paid'

export interface IDMainItem {
  IDDate: number
  WDay: string
  Month: string
  SDate: string
}

export interface TabExpLookups {
  loading: boolean
  error: string | null
  suppliers: ComSupplierDTO[]
  cashierResources: ComResourceDTO[]
  resources: ComResourceDTO[]
  idMain: IDMainItem[]
  categories: ExpLookup[]
  descriptions: ExpLookup[]
  paidDescriptions: string[]
  reloadSuppliers: () => Promise<void>
}

/**
 * Loads lookups for the given mobile form kind.
 * Supplier-creating forms can call `reloadSuppliers()` after SupplierSheet saves.
 */
export function useTabExpLookups(kind: TabExpLookupKind): TabExpLookups {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [suppliers, setSuppliers] = useState<ComSupplierDTO[]>([])
  const [allResources, setAllResources] = useState<ComResourceDTO[]>([])
  const [idMain, setIdMain] = useState<IDMainItem[]>([])
  const [categories, setCategories] = useState<ExpLookup[]>([])
  const [descriptions, setDescriptions] = useState<ExpLookup[]>([])
  const [paidDescriptions, setPaidDescriptions] = useState<string[]>([])

  const needsSuppliers = kind === 'daily' || kind === 'monthly' || kind === 'yearly'
  const needsResources = true // cashier for daily/monthly/yearly, employee for emp forms
  const needsCategories = kind === 'daily' || kind === 'monthly' || kind === 'yearly'
  const needsPaidDescriptions = kind === 'paid'

  const reloadSuppliers = useCallback(async () => {
    if (!needsSuppliers) return
    const data = await getComSuppliers({})
    setSuppliers(data)
  }, [needsSuppliers])

  useEffect(() => {
    let cancelled = false

    const categoryLoader =
      kind === 'daily'
        ? Promise.all([getExpDailyCategories(), getExpDailyDescriptionSubs()])
        : kind === 'monthly'
          ? Promise.all([getExpMonthlyCategories(), getExpMonthlyDescriptionSubs()])
          : kind === 'yearly'
            ? Promise.all([getExpYearlyCategories(), getExpYearlyDescriptionSubs()])
            : Promise.resolve([[], []] as [ExpLookup[], ExpLookup[]])

    Promise.all([
      needsSuppliers ? getComSuppliers({}) : Promise.resolve([] as ComSupplierDTO[]),
      needsResources ? getComResources({}) : Promise.resolve([] as ComResourceDTO[]),
      getIDMain(),
      categoryLoader,
      needsPaidDescriptions ? getExpEmpPaidDescriptions() : Promise.resolve([] as string[]),
    ])
      .then(([supplierData, resourceData, idMainData, [categoryData, descriptionData], paidDesc]) => {
        if (cancelled) return
        setError(null)
        setSuppliers(supplierData)
        setAllResources(resourceData as ComResourceDTO[])
        setIdMain(idMainData as unknown as IDMainItem[])
        if (needsCategories) {
          setCategories((categoryData as ExpLookup[]) ?? [])
          setDescriptions((descriptionData as ExpLookup[]) ?? [])
        }
        if (needsPaidDescriptions) setPaidDescriptions((paidDesc as string[]) ?? [])
      })
      .catch((err) => {
        if (cancelled) return
        console.error('Failed to load mobile expense lookups:', err)
        setError(err instanceof Error ? err.message : 'Failed to load lookups')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [kind, needsSuppliers, needsResources, needsCategories, needsPaidDescriptions])

  const cashierResources = useMemo(() => allResources.filter((r) => r.Cashier === 1), [allResources])

  // Employee lookup (mirrors ExpEmployeeForm): role flags first, fall back to Show=1 then all.
  const resources = useMemo(() => {
    const roleFiltered = allResources.filter(
      (r) => r.Employee === 1 || r.Producer === 1 || r.Director === 1 || r.Executor === 1 || r.Helper === 1,
    )
    if (roleFiltered.length > 0) return roleFiltered
    const shown = allResources.filter((r) => r.Show === 1)
    return shown.length > 0 ? shown : allResources
  }, [allResources])

  return {
    loading,
    error,
    suppliers,
    cashierResources,
    resources,
    idMain,
    categories,
    descriptions,
    paidDescriptions,
    reloadSuppliers,
  }
}
