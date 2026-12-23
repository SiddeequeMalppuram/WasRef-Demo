//#region web/src/features/Sw/SwitchboardEdit/SwitchboardEditItemSub.tsx
/**
 * Sub-item rows for the Switchboard hierarchy editor.
 * Renders the expanded sub-item table rows for a single Item plus the Add Sub-Item row.
 */
//#endregion

import { Input } from '../../../components/ui/input'
import { AibSelect, AibSelectContent, AibSelectItem, AibSelectTrigger, AibSelectValue } from '../../../core/AibComponents/AibSelect'
import { AibDropdownIcon } from '../../../core/AibComponents/AibDropdown'
import { AibButtonCheckW7, AibButtonXW7, AibButtonTrash2W7, AibButtonPlusSM } from '../../../core/AibComponents/AibButton'
import type { GroupRow, ItemRow, SwitchboardEditState } from './SwitchboardEdit.types'
import { HIERARCHY_ROW_STYLES, Switchboard_Icon } from './SwitchboardEdit.types'

export interface SwitchboardEditItemSubActions {
  onToggleSubItemEdit: (groupId: number, itemId: number, subItemId: number) => void
  onSubItemFieldChange: (
    groupId: number,
    itemId: number,
    subItemId: number,
    field: 'label' | 'itemId' | 'href' | 'sortOrder' | 'icon' | 'badge',
    value: string | number,
  ) => void
  onCancelSubItemEdit: (groupId: number, itemId: number, subItemId: number) => void
  onDeleteSubItem: (groupId: number, itemId: number, subItemId: number) => void
  onAddSubItem: (groupId: number, itemId: number) => void
}

interface SwitchboardEditItemSubProps extends SwitchboardEditItemSubActions {
  group: GroupRow
  item: ItemRow
  expanded: boolean
  validationErrors: SwitchboardEditState['validationErrors']
}

export function SwitchboardEditItemSub({
  group,
  item,
  expanded,
  validationErrors,
  onToggleSubItemEdit,
  onSubItemFieldChange,
  onCancelSubItemEdit,
  onDeleteSubItem,
  onAddSubItem,
}: SwitchboardEditItemSubProps) {
  if (!expanded) return null

  return (
    <>
      {/* Render sub-item rows only when expanded */}
      {(item.subItems || []).map((subItem) => (
        <tr key={`subitem-${subItem.id}`} className={HIERARCHY_ROW_STYLES.subItem}>
          {/* Sub-item ID column */}
          <td className="py-2 px-1 text-muted-foreground">
            {subItem.id}
          </td>

          {/* ItemID and Label column - shows dropdown and input when editing */}
          <td className="py-2 px-1">
            {subItem.isEditing ? (
              <div className="space-y-2">
                {/* AibSelect for  ItemID */}
                <AibSelect
                  value={subItem.itemId.toString()}
                  onValueChange={(value) =>
                    onSubItemFieldChange(group.id, item.id, subItem.id, 'itemId', parseInt(value, 10))
                  }
                >
                  <AibSelectTrigger
                    className={validationErrors[`subitem-${subItem.id}`]?.itemId ? 'border-destructive' : ''}
                  >
                    <AibSelectValue placeholder="Select ItemID" />
                  </AibSelectTrigger>
                  <AibSelectContent>
                    {group.items.map((groupItem) => (
                      // AibSelect for  ItemID
                      <AibSelectItem key={groupItem.id} value={groupItem.id.toString()}>
                        {groupItem.id} - {groupItem.label || 'Untitled'}
                      </AibSelectItem>
                    ))}
                  </AibSelectContent>
                </AibSelect>
                {/* Input for Sub-Item Label */}
                <Input
                  type="text"
                  value={subItem.label}
                  onChange={(e) => onSubItemFieldChange(group.id, item.id, subItem.id, 'label', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onToggleSubItemEdit(group.id, item.id, subItem.id)
                    } else if (e.key === 'Escape') {
                      onCancelSubItemEdit(group.id, item.id, subItem.id)
                    }
                  }}
                  autoFocus
                  className={validationErrors[`subitem-${subItem.id}`]?.label ? 'border-destructive' : ''}
                />
              </div>
            ) : (
              <div className={subItem.hasChanges ? 'font-semibold' : ''}>
                <div>{subItem.label || <span className="text-muted-foreground italic">Not set</span>}</div>
                <div className="text-xs text-muted-foreground">ItemID: {subItem.itemId}</div>
              </div>
            )}
            {validationErrors[`subitem-${subItem.id}`]?.itemId && (
              <p className="text-sm text-destructive mt-1">{validationErrors[`subitem-${subItem.id}`].itemId}</p>
            )}
            {validationErrors[`subitem-${subItem.id}`]?.label && (
              <p className="text-sm text-destructive mt-1">{validationErrors[`subitem-${subItem.id}`].label}</p>
            )}
          </td>

          {/* Href column Sub-Item - shows input when editing */}
          <td className="py-2 px-1">
            {subItem.isEditing ? (
              <Input
                type="text"
                value={subItem.href || ''}
                onChange={(e) => onSubItemFieldChange(group.id, item.id, subItem.id, 'href', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onToggleSubItemEdit(group.id, item.id, subItem.id)
                  } else if (e.key === 'Escape') {
                    onCancelSubItemEdit(group.id, item.id, subItem.id)
                  }
                }}
              />
            ) : (
              <span className={subItem.hasChanges ? 'font-semibold' : ''}>
                {subItem.href || <span className="text-muted-foreground italic">Not set</span>}
              </span>
            )}
          </td>

          {/* Icon column Sub-Item - shows dropdown when editing */}
          <td className="py-2 px-1">
            {subItem.isEditing ? (
              <AibDropdownIcon
                value={subItem.icon}
                onValueChange={(value) => onSubItemFieldChange(group.id, item.id, subItem.id, 'icon', value)}
                options={Switchboard_Icon}
                hasError={!!validationErrors[`subitem-${subItem.id}`]?.icon}
              />
            ) : (
              <span className={subItem.hasChanges ? 'font-semibold' : ''}>
                {subItem.icon || <span className="text-muted-foreground italic">Not set</span>}
              </span>
            )}
          </td>

          {/* Sort Order column Sub-Item - shows number input when editing */}
          <td className="py-2 px-1">
            {subItem.isEditing ? (
              <Input
                type="number"
                value={subItem.sortOrder}
                onChange={(e) => onSubItemFieldChange(group.id, item.id, subItem.id, 'sortOrder', e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onToggleSubItemEdit(group.id, item.id, subItem.id)
                  } else if (e.key === 'Escape') {
                    onCancelSubItemEdit(group.id, item.id, subItem.id)
                  }
                }}
                min="0"
                className={validationErrors[`subitem-${subItem.id}`]?.sortOrder ? 'border-destructive' : ''}
              />
            ) : (
              <span className={subItem.hasChanges ? 'font-semibold' : ''}>{subItem.sortOrder}</span>
            )}
            {validationErrors[`subitem-${subItem.id}`]?.sortOrder && (
              <p className="text-sm text-destructive mt-1">{validationErrors[`subitem-${subItem.id}`].sortOrder}</p>
            )}
          </td>

          {/* Status column - shows Modified/New badges */}
          <td className="py-2 px-1">
            {subItem.hasChanges && (
              <span className="text-xs bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded">
                Modified
              </span>
            )}
            {subItem.isNew && (
              <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded ml-1">
                New
              </span>
            )}
          </td>

          {/* Actions column - Edit/Save/Cancel/Delete buttons */}
          <td className="py-2 px-1">
            <div className="flex items-center gap-1">
              {subItem.isEditing ? (
                <>
                  <AibButtonCheckW7
                    onClick={() => onToggleSubItemEdit(group.id, item.id, subItem.id)}
                  />
                  {/* AibButton for  Cancel */}
                  <AibButtonXW7
                    onClick={() => onCancelSubItemEdit(group.id, item.id, subItem.id)}
                  />
                </>
              ) : (
                <>
                  <AibButtonCheckW7
                    onClick={() => onToggleSubItemEdit(group.id, item.id, subItem.id)}
                    color="blue"
                  />
                  <AibButtonTrash2W7
                    onClick={() => onDeleteSubItem(group.id, item.id, subItem.id)}
                  />
                </>
              )}
            </div>
          </td>
        </tr>
      ))}
      {/* AibButton for  Add */}
      <tr className={HIERARCHY_ROW_STYLES.addSubItem}>
        <td colSpan={7} className="py-2 px-1">
          <AibButtonPlusSM onClick={() => onAddSubItem(group.id, item.id)} text="add Sub-Item" />
        </td>
      </tr>
    </>
  )
}
