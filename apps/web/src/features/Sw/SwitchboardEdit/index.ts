//#region web/src/features/Sw/SwitchboardEdit/index.ts
/**
 * Barrel for the Switchboard edit hierarchy.
 * Re-exports the main editor and its extracted item/sub-item rows.
 */
//#endregion

export { SwitchboardEdit } from './SwitchboardEdit'
export { SwitchboardEditItem } from './SwitchboardEditItem'
export { SwitchboardEditItemSub } from './SwitchboardEditItemSub'
export type { SwitchboardEditItemSubActions } from './SwitchboardEditItemSub'
export * from './SwitchboardEdit.types'
export * from './SwitchboardEdit.utils'
export * from './useSwitchboardEdittHooks'
