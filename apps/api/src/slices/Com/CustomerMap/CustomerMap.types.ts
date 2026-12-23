//#region src/slices/Com/CustomerMap/CustomerMap.types.ts
/**
 * This file defines the request/response types for Com_CustomerMap
 * (saved personal map landmarks) and Google Maps link resolution.
 */
//#endregion

export interface ComCustomerMapDTO {
  idMap: number
  mapName: string
  latitude: string
  longitude: string
  createdAt?: number | null
  updatedAt?: number | null
}

export interface CreateComCustomerMapInput {
  mapName: string
  latitude: string
  longitude: string
}

export interface UpdateComCustomerMapInput {
  mapName?: string
  latitude?: string
  longitude?: string
}

export interface ResolveMapLinkInput {
  url: string
}

export interface ResolveMapLinkResult {
  latitude: string
  longitude: string
  resolvedUrl: string
}
