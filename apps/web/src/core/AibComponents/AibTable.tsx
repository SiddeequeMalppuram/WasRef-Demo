//#region web/src/core/AibComponents/AibTable.tsx
import type { ReactNode, Ref } from 'react'
import {
  AibButtonCheckSM,
  AibButtonXSM,
  AibButtonTrash2SM,
  AibButtonEditSM,
  AibButtonAddOutlineSM,
} from '@/core/AibComponents/AibButton'

export interface AibTableColumn<T> {
  key: string
  header: string
  headerClassName?: string
  cellClassName?: string
  renderView: (row: T) => ReactNode
  renderEdit: (editData: any, onChange: (updater: (prev: any) => any) => void) => ReactNode
  renderAdd?: (addData: any, onChange: (updater: (prev: any) => any) => void) => ReactNode
}

export interface AibTableProps<T> {
  columns: AibTableColumn<T>[]
  data: T[]
  getRowKey: (row: T) => string | number

  editingKey: string | number | null
  editData: any
  onEditDataChange: (updater: (prev: any) => any) => void
  onStartEdit: (row: T) => void
  onSaveEdit: () => void
  onCancelEdit: () => void

  isAdding: boolean
  addData: any
  onAddDataChange: (updater: (prev: any) => any) => void
  onStartAdd: () => void
  onSaveNew: () => void
  onCancelAdd: () => void

  onDeleteRow?: (row: T) => void
  deleteConfirmKey?: string | number | null
  onConfirmDelete?: () => void
  onCancelDelete?: () => void

  emptyMessage?: string
  addButtonText?: string
  showFooterAdd?: boolean
  className?: string
  tableClassName?: string
  addRowClassName?: string
  editSaveButtonRef?: Ref<HTMLButtonElement>
  addSaveButtonRef?: Ref<HTMLButtonElement>
}

export function AibTable<T>({
  columns,
  data,
  getRowKey,
  editingKey,
  editData,
  onEditDataChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  isAdding,
  addData,
  onAddDataChange,
  onStartAdd,
  onSaveNew,
  onCancelAdd,
  onDeleteRow,
  deleteConfirmKey,
  onConfirmDelete,
  onCancelDelete,
  emptyMessage = 'No items',
  addButtonText = '+ Add',
  showFooterAdd = true,
  className,
  tableClassName = 'w-full text-xs',
  addRowClassName = 'bg-blue-50',
  editSaveButtonRef,
  addSaveButtonRef,
}: AibTableProps<T>) {
  if (data.length === 0 && !isAdding) {
    return (
      <div className={`flex items-center gap-2 py-1 ${className ?? ''}`}>
        <span className="text-gray-400 text-xs">{emptyMessage}</span>
      {/* Add new row button (empty state) */}
      <AibButtonAddOutlineSM text={addButtonText} onClick={onStartAdd} />
      </div>
    )
  }

  return (
    <>
      <table className={tableClassName}>
        <thead>
          <tr className="border-b border-gray-300">
            {/* Table Headers */}
            {columns.map((col) => (
              <th key={col.key} className={`px-2 py-1 ${col.headerClassName ?? 'text-left'}`}>
                {col.header}
              </th>
            ))}
            <th className="px-2 py-1 w-16"></th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const key = getRowKey(row)
            const isEditing = editingKey === key
            const isDeleteConfirming = deleteConfirmKey != null && deleteConfirmKey === key

            return (
              <tr key={key} className="border-b border-gray-200 hover:bg-gray-100">
                {columns.map((col) => (
                  <td key={col.key} className={`px-2 py-1 ${col.cellClassName ?? ''}`}>
                    {isEditing
                      ? col.renderEdit(editData, onEditDataChange)
                      : col.renderView(row)}
                  </td>
                ))}
                <td className="px-2 py-1">
                  {isEditing ? (
                    <div className="flex gap-1">
                      {/* Save edit button */}
                      <AibButtonCheckSM ref={editSaveButtonRef} onClick={onSaveEdit} />
                      {/* Cancel edit button */}
                      <AibButtonXSM onClick={onCancelEdit} />
                    </div>
                  ) : (
                    <div className="flex gap-1">
                      {/* Edit row button */}
                      <AibButtonEditSM onClick={() => onStartEdit(row)} />
                      {onDeleteRow &&
                        (isDeleteConfirming ? (
                          <div className="flex gap-1 items-center">
                            <span className="text-xs text-red-600 whitespace-nowrap">Confirm?</span>
                            {/* Confirm delete button */}
                            <AibButtonCheckSM onClick={onConfirmDelete} />
                            {/* Cancel delete button */}
                            <AibButtonXSM onClick={onCancelDelete} />
                          </div>
                        ) : (
                          <>
                            {/* Delete row button */}
                            <AibButtonTrash2SM onClick={() => onDeleteRow(row)} />
                          </>
                        ))}
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
          {isAdding && (
            <tr className={`border-b border-gray-200 ${addRowClassName}`}>
              {columns.map((col) => (
                <td key={col.key} className={`px-2 py-1 ${col.cellClassName ?? ''}`}>
                  {(col.renderAdd ?? col.renderEdit)(addData, onAddDataChange)}
                </td>
              ))}
              <td className="px-2 py-1">
                <div className="flex gap-1">
                  {/* Save new row button */}
                  <AibButtonCheckSM ref={addSaveButtonRef} onClick={onSaveNew} />
                  {/* Cancel new row button */}
                  <AibButtonXSM onClick={onCancelAdd} />
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {showFooterAdd && data.length > 0 && !isAdding && (
        <div className="flex items-center gap-2 pt-1">
          {/* Add new row button (footer) */}
          <AibButtonAddOutlineSM text={addButtonText} onClick={onStartAdd} />
        </div>
      )}
    </>
  )
}
//#endregion
