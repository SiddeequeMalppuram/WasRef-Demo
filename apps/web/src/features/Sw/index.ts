//#region web/src/features/Sw/index.ts
/**
 * This file provides the main entry point for the Switchboard feature, exporting all components, 
 * store hooks, API functions, and types related to the Switchboard functionality. 
 * It serves as a centralized location for managing the Switchboard feature, 
 * ensuring consistency and reducing the risk of errors. 
 * making it easier to import and maintain the codebase.
 **/
//#endregion

// Components

export { LapSwitchboard, LapSwitchboardItem, LapSwitchboardItemSub, LapSwitchboardUser } from './Lap'

export { TabSwitchboard, TabSwitchboardItem, TabSwitchboardItemSub, TabSwitchboardUser } from './Tab'

export { SwitchboardEdit } from './SwitchboardEdit'

// Store

export { useSwitchboardStore } from './Sw.store'

// API

export * as api from './Sw.api'
export {
  getSwMenuTree,
  getSwMenuItems,
  getItem,
  getSubItemsByItemId,
  getSubItem,
  createItem,
  createSubItem,
  updateItem,
  updateSubItem,
  deleteItem,
  deleteSubItem,
  reorderItems,
  reorderSubItems,
  getGroup,
  updateGroup,
} from './Sw.api'

// Types

export type {
  SwMenuGroupTreeDTO,
  SwMenuItemDTO,
  SwMenuItemSubDTO,
  CreateSwMenuItemInput,
  UpdateSwMenuItemInput,
  CreateSwMenuItemSubInput,
  UpdateSwMenuItemSubInput,
} from './Sw.types'

export type { ApiResponse } from '@/core/lib/Aib.types'
