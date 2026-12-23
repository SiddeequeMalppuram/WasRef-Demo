//#region web/src/features/Sw/SwitchboardEdit/SwitchboardEditItem.tsx
/**
 * Item rows for the Switchboard hierarchy editor.
 * Renders the expanded item table rows for a single Group plus the Add Item row.
 * Delegates sub-item rows to SwitchboardEditItemSub.
 */
//#endregion

import { Fragment } from 'react'
import { Input } from '../../../components/ui/input'
import { AibDropdownIcon } from '../../../core/AibComponents/AibDropdown'
import { AibButtonToggleW6, AibButtonCheckW7, AibButtonTrash2W7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import type { GroupRow, SwitchboardEditState } from './SwitchboardEdit.types'
import { HIERARCHY_ROW_STYLES, Switchboard_Icon } from './SwitchboardEdit.types'
import { SwitchboardEditItemSub, type SwitchboardEditItemSubActions } from './SwitchboardEditItemSub'

interface SwitchboardEditItemProps {
  group: GroupRow
  expanded: boolean
  expandedItems: Set<number>
  validationErrors: SwitchboardEditState['validationErrors']
  onToggleItemExpansion: (itemId: number) => void
  onToggleItemEdit: (groupId: number, itemId: number) => void
  onItemFieldChange: (
    groupId: number,
    itemId: number,
    field: 'label' | 'href' | 'sortOrder' | 'icon' | 'badge',
    value: string | number,
  ) => void
  onCancelItemEdit: (groupId: number, itemId: number) => void
  onDeleteItem: (groupId: number, itemId: number) => void
  onAddItem: (groupId: number) => void
  subItemActions: SwitchboardEditItemSubActions
}

export function SwitchboardEditItem({
  group,
  expanded,
  expandedItems,
  validationErrors,
  onToggleItemExpansion,
  onToggleItemEdit,
  onItemFieldChange,
  onCancelItemEdit,
  onDeleteItem,
  onAddItem,
  subItemActions,
}: SwitchboardEditItemProps) {
  if (!expanded) return null

  return (
    <>
      {/* Item rows (shown when group is expanded) */}
      {group.items.map((item) => (
        <Fragment key={`item-fragment-${item.id}`}>
          {/* Item row */}
          <tr key={`item-${item.id}`} className={HIERARCHY_ROW_STYLES.item}>
            <td className="py-2 px-1">
              <AibButtonToggleW6 onClick={() => onToggleItemExpansion(item.id)} expanded={expandedItems.has(item.id)} />
            </td>

            {/* Item label - editable input or display */}
            <td className="py-2 px-1">
              {item.isEditing ? (
                <Input
                  type="text"
                  value={item.label}
                  onChange={(e) => onItemFieldChange(group.id, item.id, 'label', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onToggleItemEdit(group.id, item.id)
                    } else if (e.key === 'Escape') {
                      onCancelItemEdit(group.id, item.id)
                    }
                  }}
                  autoFocus
                  className={validationErrors[`item-${item.id}`]?.label ? 'border-destructive' : ''}
                />
              ) : (
                <span className={item.hasChanges ? 'font-semibold' : ''}>
                  {item.label || <span className="text-muted-foreground italic">Not set</span>}
                  {!item.isNew && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      ({item.subItems?.length ?? 0} sub-item{(item.subItems?.length ?? 0) === 1 ? '' : 's'})
                    </span>
                  )}
                </span>
              )}
              {validationErrors[`item-${item.id}`]?.label && (
                <p className="text-sm text-destructive mt-1">{validationErrors[`item-${item.id}`].label}</p>
              )}
            </td>

            {/* Item href (URL) - editable input or display */}
            <td className="py-2 px-1 min-w-[280px] w-80">
              {item.isEditing ? (
                <Input
                  type="text"
                  value={item.href || ''}
                  onChange={(e) => onItemFieldChange(group.id, item.id, 'href', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onToggleItemEdit(group.id, item.id)
                    } else if (e.key === 'Escape') {
                      onCancelItemEdit(group.id, item.id)
                    }
                  }}
                />
              ) : (
                <span className={item.hasChanges ? 'font-semibold' : ''}>
                  {item.href || <span className="text-muted-foreground italic">Not set</span>}
                </span>
              )}
            </td>

            {/* Item icon - editable dropdown or display */}
            <td className="py-2 px-1">
              {item.isEditing ? (
                <AibDropdownIcon
                  value={item.icon}
                  onValueChange={(value) => onItemFieldChange(group.id, item.id, 'icon', value)}
                  options={Switchboard_Icon}
                  hasError={!!validationErrors[`item-${item.id}`]?.icon}
                />
              ) : (
                <span className={item.hasChanges ? 'font-semibold' : ''}>
                  {item.icon || <span className="text-muted-foreground italic">Not set</span>}
                </span>
              )}
              {validationErrors[`item-${item.id}`]?.icon && (
                <p className="text-sm text-destructive mt-1">{validationErrors[`item-${item.id}`].icon}</p>
              )}
            </td>

            <td className="py-2 px-1">
              {item.isEditing ? (
                <Input
                  type="number"
                  value={item.sortOrder}
                  onChange={(e) => onItemFieldChange(group.id, item.id, 'sortOrder', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onToggleItemEdit(group.id, item.id)
                    } else if (e.key === 'Escape') {
                      onCancelItemEdit(group.id, item.id)
                    }
                  }}
                  min="0"
                  className={validationErrors[`item-${item.id}`]?.sortOrder ? 'border-destructive' : ''}
                />
              ) : (
                <span className={item.hasChanges ? 'font-semibold' : ''}>{item.sortOrder}</span>
              )}
              {validationErrors[`item-${item.id}`]?.sortOrder && (
                <p className="text-sm text-destructive mt-1">{validationErrors[`item-${item.id}`].sortOrder}</p>
              )}
            </td>

            <td className="py-2 px-1">
              {item.hasChanges && (
                <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
                  Modified
                </span>
              )}
              {item.isNew && (
                <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded ml-1">
                  New
                </span>
              )}
            </td>

            <td className="py-2 px-1">
              <div className="flex items-center gap-1">
                {item.isEditing ? (
                  <>
                    <AibButtonCheckW7 onClick={() => onToggleItemEdit(group.id, item.id)} />
                    <AibButtonTrash2W7 onClick={() => onDeleteItem(group.id, item.id)} />
                  </>
                ) : (
                  <>
                    <AibButtonCheckW7 onClick={() => onToggleItemEdit(group.id, item.id)} color="blue" />
                    <AibButtonTrash2W7 onClick={() => onDeleteItem(group.id, item.id)} />
                  </>
                )}
              </div>
            </td>
          </tr>

          <SwitchboardEditItemSub
            group={group}
            item={item}
            expanded={expandedItems.has(item.id)}
            validationErrors={validationErrors}
            onToggleSubItemEdit={subItemActions.onToggleSubItemEdit}
            onSubItemFieldChange={subItemActions.onSubItemFieldChange}
            onCancelSubItemEdit={subItemActions.onCancelSubItemEdit}
            onDeleteSubItem={subItemActions.onDeleteSubItem}
            onAddSubItem={subItemActions.onAddSubItem}
          />
        </Fragment>
      ))}
      <tr className={HIERARCHY_ROW_STYLES.addItem}>
        <td colSpan={7} className="py-2 px-1">
          <AibButtonPlusSM onClick={() => onAddItem(group.id)} text="Add Item" />
        </td>
      </tr>
    </>
  )
}
