# AibTable: Generic Editable Table Component

`AibTable` is a generic, reusable table component with built-in inline edit, add, and delete flows. It eliminates boilerplate for tables that follow an **edit → modify → save/cancel** pattern.

---

## Quick Reference

| Feature | Supported |
|---------|-----------|
| Inline editing (per row) | Yes |
| Inline adding (new row) | Yes |
| Delete with inline confirmation | Yes |
| Empty state with add button | Yes |
| Footer add button | Yes |
| Custom column renderers (view/edit/add) | Yes |
| Keyboard navigation via refs | Yes |
| Expandable rows | No |
| Immediate/auto-save pattern | No |

---

## API Reference

### `AibTableProps<T>`

Source: `AibTable.tsx:21-53`

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `columns` | `AibTableColumn<T>[]` | — | Column definitions with render functions |
| `data` | `T[]` | — | Array of row data |
| `getRowKey` | `(row: T) => string \| number` | — | Unique key extractor for each row |
| **Edit State** | | | |
| `editingKey` | `string \| number \| null` | — | Key of the row currently being edited |
| `editData` | `any` | — | Working copy of the row being edited |
| `onEditDataChange` | `(updater: (prev: any) => any) => void` | — | Updater function for edit data |
| `onStartEdit` | `(row: T) => void` | — | Called when edit button is clicked |
| `onSaveEdit` | `() => void` | — | Called when save (✓) is clicked during edit |
| `onCancelEdit` | `() => void` | — | Called when cancel (✗) is clicked during edit |
| **Add State** | | | |
| `isAdding` | `boolean` | — | Whether a new row is being added |
| `addData` | `any` | — | Working copy of the new row |
| `onAddDataChange` | `(updater: (prev: any) => any) => void` | — | Updater function for add data |
| `onStartAdd` | `() => void` | — | Called when add button is clicked |
| `onSaveNew` | `() => void` | — | Called when save (✓) is clicked during add |
| `onCancelAdd` | `() => void` | — | Called when cancel (✗) is clicked during add |
| **Delete** | | | |
| `onDeleteRow` | `(row: T) => void` | — | Called when trash icon is clicked |
| `deleteConfirmKey` | `string \| number \| null` | — | Key of the row pending delete confirmation |
| `onConfirmDelete` | `() => void` | — | Called when user confirms delete |
| `onCancelDelete` | `() => void` | — | Called when user cancels delete |
| **UI** | | | |
| `emptyMessage` | `string` | `'No items'` | Text shown when table is empty |
| `addButtonText` | `string` | `'+ Add'` | Label for the add button |
| `showFooterAdd` | `boolean` | `true` | Show add button below table when rows exist |
| `className` | `string` | — | CSS class for the outer wrapper |
| `tableClassName` | `string` | `'w-full text-xs'` | CSS class for the `<table>` element |
| `addRowClassName` | `string` | `'bg-blue-50'` | CSS class for the add row |
| **Refs** | | | |
| `editSaveButtonRef` | `Ref<HTMLButtonElement>` | — | Ref to the edit-mode save button |
| `addSaveButtonRef` | `Ref<HTMLButtonElement>` | — | Ref to the add-mode save button |

### `AibTableColumn<T>`

Source: `AibTable.tsx:11-19`

| Prop | Type | Description |
|------|------|-------------|
| `key` | `string` | Unique identifier for the column |
| `header` | `string` | Column header text |
| `headerClassName` | `string` | CSS class for the `<th>` element (default: `'text-left'`) |
| `cellClassName` | `string` | CSS class for all `<td>` elements in this column |
| `renderView` | `(row: T) => ReactNode` | Render function for view mode |
| `renderEdit` | `(editData: any, onChange: (updater: (prev: any) => any) => void) => ReactNode` | Render function for edit mode |
| `renderAdd` | `(addData: any, onChange: (updater: (prev: any) => any) => void) => ReactNode` | Render function for add mode (falls back to `renderEdit` if omitted) |

---

## How It Works

### State Management

`AibTable` is a **controlled component** — all state lives in the parent. The component itself holds no internal state. You manage:

1. Which row is being edited (`editingKey`) and the working copy of its data (`editData`)
2. Whether a new row is being added (`isAdding`) and its working data (`addData`)
3. Which row is pending delete confirmation (`deleteConfirmKey`)

### The `onChange` Updater Pattern

Both `renderEdit` and `renderAdd` receive an `onChange` callback that uses an **updater function** pattern (like React's `setState`):

```tsx
renderEdit: (editData, onChange) => (
  <AibInputProper
    value={editData.fieldName ?? ''}
    onChange={(e) => onChange((prev) => ({ ...prev, fieldName: e.target.value }))}
  />
)
```

This ensures the parent can correctly merge partial updates using the previous state.

### Built-in Action Column

`AibTable` automatically appends an **actions column** (width: 64px) at the right end of each row. The action buttons are:

| State | Buttons | Component |
|-------|---------|-----------|
| View mode | Edit (✏️), Delete (🗑️) | `AibButtonEditSM`, `AibButtonTrash2SM` |
| Edit mode | Save (✓), Cancel (✗) | `AibButtonCheckSM`, `AibButtonXSM` |
| Delete confirming | Confirm? (✓), Cancel (✗) | `AibButtonCheckSM`, `AibButtonXSM` |
| Add mode (new row) | Save (✓), Cancel (✗) | `AibButtonCheckSM`, `AibButtonXSM` |

These are rendered internally — consumers do **not** provide action buttons.

### Empty State and Footer

- **Empty state**: When `data.length === 0 && !isAdding`, renders a horizontal layout with `emptyMessage` text and an `AibButtonAddOutlineSM`.
- **Footer add button**: When `data.length > 0 && !isAdding && showFooterAdd`, renders an `AibButtonAddOutlineSM` below the table.

---

## Usage Examples

### Minimal Example: Simple Text Columns

```tsx
import { useState } from 'react'
import { AibTable, type AibTableColumn } from '@/core/AibComponents/AibTable'
import { AibInputProper } from '@/core/AibComponents/AibInput'

interface Item {
  id: number
  name: string
  description: string
}

function SimpleTable({ items, onUpdate, onCreate, onDelete }) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editData, setEditData] = useState<any>({})
  const [isAdding, setIsAdding] = useState(false)
  const [addData, setAddData] = useState<any>({})

  const columns: AibTableColumn<Item>[] = [
    {
      key: 'name',
      header: 'Name',
      renderView: (item) => item.name,
      renderEdit: (data, onChange) => (
        <AibInputProper
          className="w-full h-6 text-xs"
          value={data.name ?? ''}
          onChange={(e) => onChange((prev) => ({ ...prev, name: e.target.value }))}
        />
      ),
    },
    {
      key: 'description',
      header: 'Description',
      renderView: (item) => item.description || '-',
      renderEdit: (data, onChange) => (
        <AibInputProper
          className="w-full h-6 text-xs"
          value={data.description ?? ''}
          onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))}
        />
      ),
    },
  ]

  return (
    <AibTable<Item>
      columns={columns}
      data={items}
      getRowKey={(item) => item.id}
      editingKey={editingId}
      editData={editData}
      onEditDataChange={setEditData}
      onStartEdit={(item) => { setEditingId(item.id); setEditData({ ...item }) }}
      onSaveEdit={() => { if (editingId) onUpdate(editingId, editData); setEditingId(null); setEditData({}) }}
      onCancelEdit={() => { setEditingId(null); setEditData({}) }}
      isAdding={isAdding}
      addData={addData}
      onAddDataChange={setAddData}
      onStartAdd={() => { setIsAdding(true); setAddData({ name: '', description: '' }) }}
      onSaveNew={() => { onCreate(addData); setIsAdding(false); setAddData({}) }}
      onCancelAdd={() => { setIsAdding(false); setAddData({}) }}
      onDeleteRow={(item) => onDelete(item.id)}
      emptyMessage="No items"
      addButtonText="+ Add Item"
    />
  )
}
```

### Real-World Example: MainWorkSubExpenseView

This is a simplified version of the actual usage in `MainWorkSubExpenseView.tsx`. It demonstrates basic `AibInputProper` and `AibInputNoSpin` columns with currency formatting.

```tsx
const columns: AibTableColumn<MainWorkSubExpenseDTO>[] = [
  {
    key: 'description',
    header: 'Description',
    renderView: (expense) => expense.expDescription || '-',
    renderEdit: (editData, onChange) => (
      <AibInputProper
        className="w-full h-6 text-xs"
        placeholder="Expense Description..."
        value={editData.expDescription ?? ''}
        onChange={(e) => onChange((prev) => ({ ...prev, expDescription: e.target.value }))}
      />
    ),
  },
  {
    key: 'expense',
    header: 'Expense',
    headerClassName: 'text-right w-24',
    cellClassName: 'text-right',
    renderView: (expense) => formatDecimal(expense.work_Exp),
    renderEdit: (editData, onChange) => (
      <AibInputNoSpin
        className="w-20 h-6 text-xs text-right"
        value={editData.work_Exp ?? 0}
        onChange={(val) => onChange((prev) => ({ ...prev, work_Exp: val }))}
      />
    ),
  },
]

return (
  <AibTable<MainWorkSubExpenseDTO>
    columns={columns}
    data={filteredExpenses}
    getRowKey={(expense) => expense.idWorkSubExp}
    editingKey={expenseEditingId}
    editData={expenseEditData}
    onEditDataChange={setExpenseEditData}
    onStartEdit={handleExpenseStartEdit}
    onSaveEdit={handleExpenseSave}
    onCancelEdit={handleExpenseCancelEdit}
    isAdding={isAddingExpense}
    addData={newExpenseData}
    onAddDataChange={setNewExpenseData}
    onStartAdd={handleExpenseCreate}
    onSaveNew={handleExpenseSaveNew}
    onCancelAdd={handleExpenseCancelAdd}
    onDeleteRow={(expense) => onDeleteMainWorkSubExpense(expense.idWorkSubExp)}
    emptyMessage="No Expenses"
    addButtonText="+ Add Expense"
  />
)
```

> **Source**: `MainWorkSubExpenseView.tsx` (145 lines)

### Complex Example: MainWorkSubProductView

This example from `MainWorkSubProductView.tsx` demonstrates advanced features:

- **Custom `renderAdd`** for product search that differs from `renderEdit`
- **Delete confirmation flow** using `deleteConfirmKey`, `onConfirmDelete`, `onCancelDelete`
- **Button refs** (`editSaveButtonRef`, `addSaveButtonRef`) for keyboard navigation (Enter → focus save button)
- **Async data loading** — product options are loaded from the server via `AibComboProduct`

```tsx
<AibTable<MainMainWorkProductDTO>
  columns={columns}
  data={subProducts}
  getRowKey={(product) => product.idMainWorkProduct}
  editingKey={productEditingId}
  editData={productEditData}
  onEditDataChange={setProductEditData}
  onStartEdit={handleProductStartEdit}
  onSaveEdit={handleProductSave}
  onCancelEdit={handleProductCancelEdit}
  isAdding={isAddingProduct}
  addData={newProductData}
  onAddDataChange={setNewProductData}
  onStartAdd={handleProductCreate}
  onSaveNew={handleProductSaveNew}
  onCancelAdd={handleProductCancelAdd}
  onDeleteRow={handleDeleteMainWorkProduct}
  deleteConfirmKey={deleteConfirmId}
  onConfirmDelete={handleConfirmDelete}
  onCancelDelete={handleCancelDelete}
  emptyMessage="No products"
  addButtonText="+ Add Product"
  editSaveButtonRef={editSaveRef}
  addSaveButtonRef={newSaveRef}
/>
```

Key patterns in the column definitions:

```tsx
{
  key: 'product',
  header: 'Product',
  renderView: (product) => (
    <Badge variant="secondary" className="text-xs cursor-pointer max-w-96 truncate"
      onClick={() => handleProductStartEdit(product)}>
      {getProductLabel(product)}
    </Badge>
  ),
  renderEdit: (editData, onChange) => (
    <AibComboProduct
      value={editData.idProduct}
      options={productOptions}
      onSearch={handleProductSearch}
      onProductSelect={(data) => onChange((prev) => ({
        ...prev,
        idProduct: data.idProduct,
        pRate: data.mRate ?? 0,
        pAmount: (data.mRate ?? 0) * (prev.qty ?? 1),
      }))}
      onSelectEnter={() => setTimeout(() => editQtyRef.current?.focus(), 50)}
    />
  ),
  renderAdd: (addData, onChange) => (
    <AibComboProduct
      value={addData.idProduct > 0 ? addData.idProduct : undefined}
      options={productOptions}
      onSearch={handleProductSearch}
      onProductSelect={(data) => onChange((prev) => ({
        ...prev,
        idProduct: data.idProduct,
        pRate: data.mRate ?? 0,
        pAmount: (data.mRate ?? 0) * (prev.qty ?? 1),
      }))}
      onSelectEnter={() => setTimeout(() => newQtyRef.current?.focus(), 50)}
    />
  ),
}
```

> **Source**: `MainWorkSubProductView.tsx` (369 lines)

---

## MainWorkOrderListItem Analysis

### Current Implementation

`MainWorkOrderListItem` renders a single work order as a `<tr>` with **10 columns**: Expand, ID, IDD (Date), Customer, Status, Director, Amount (TAM), Paid, Credit, and Actions.

**Key characteristics:**

- **Immediate-save pattern**: Combobox `onChange` directly calls `onSave`. No edit → save cycle exists.
- **Always-editable fields**: Comboboxes (`AibComboboxIDD`, `AibComboCustomer`, `AibCombobox`) are always visible and interactive in every row.
- **Expandable sub-tables**: Clicking the chevron toggle reveals `WorkSubListView` and `MainMainWorkPaymentListView` in a `<tr colSpan={9}>`.
- **Computed field**: Credit = TAM − Paid, shown with color coding (red if positive, green if zero/negative).

### Feasibility: Applying AibTable to MainWorkOrderListItem

| Aspect | Current (Manual `<tr>`) | With AibTable | Impact |
|--------|------------------------|---------------|--------|
| **Editing UX** | Immediate save on combobox change | Explicit edit → modify → save/cancel | **Breaking UX change** |
| **Expand/collapse** | Built-in toggle row | No AibTable support | **Needs workaround** |
| **Column count** | 10 columns + actions | AibTable adds auto actions column | Layout differs |
| **Comboboxes** | Always visible in cells | Only visible in edit mode | **Different UX** |
| **Code complexity** | ~335 lines of JSX | ~200 lines column defs + handlers | Reduction |

### Recommendation

**AibTable is NOT recommended** for `MainWorkOrderListItem` because:

1. **Immediate-save incompatibility**: The core UX is "change a field → auto-save". AibTable requires an explicit edit → modify → save/cancel cycle. Adapting would break the current user workflow.
2. **No expandable row support**: AibTable has no mechanism for expandable sub-table rows. You'd need to render sub-tables outside the AibTable component, defeating the purpose.
3. **Always-editable intent**: The design deliberately shows comboboxes at all times so users can change fields without an extra click. Switching to AibTable's view/edit toggle adds friction.

**AibTable IS recommended for**:

- Sub-tables like Expenses, Products (already in use)
- Payment list (see migration guide below)
- Any table where explicit edit → save → cancel is the desired UX

---

## Migration Guide: MainWorkPaymentListView → AibTable

`MainWorkPaymentListView` currently uses a manual `<table>` with edit/add/delete flows that map almost 1:1 to AibTable props. This makes it an ideal migration candidate.

### State Mapping

The existing state variables already match AibTable's prop interface:

| Current State | AibTable Prop |
|--------------|---------------|
| `editingId` | `editingKey` |
| `editData` | `editData` |
| `setEditData` | `onEditDataChange` |
| `isAdding` | `isAdding` |
| `newPaymentData` | `addData` |
| `setNewPaymentData` | `onAddDataChange` |

### Step 1: Define Column Array

Replace the inline table cells with an `AibTableColumn` array:

```tsx
import { AibTable, type AibTableColumn } from '@/core/AibComponents/AibTable'
import { AibSelect, AibSelectTrigger, AibSelectValue, AibSelectContent, AibSelectItem } from '@/core/AibComponents/AibSelect'
import { AibComboboxIDD } from '@/core/AibComponents/AibCombobox'
import { AibInputNoSpin, AibInputProper } from '@/core/AibComponents/AibInput'
import { Badge } from '@/components/ui/badge'

const columns: AibTableColumn<MainMainWorkPaymentDTO>[] = [
  {
    key: 'paymentType',
    header: 'Payment Type',
    renderView: (p) => (
      <Badge variant="outline" className="text-xs">{p.paymentType || 'Cash'}</Badge>
    ),
    renderEdit: (data, onChange) => (
      <AibSelect value={data.paymentType ?? 'Cash'}
        onValueChange={(val) => onChange((prev) => ({ ...prev, paymentType: val }))}>
        <AibSelectTrigger className="w-24 h-7 text-xs">
          <AibSelectValue />
        </AibSelectTrigger>
        <AibSelectContent>
          {PAYMENT_TYPE_OPTIONS.map((opt) => (
            <AibSelectItem key={opt.value} value={opt.value}>{opt.label}</AibSelectItem>
          ))}
        </AibSelectContent>
      </AibSelect>
    ),
  },
  {
    key: 'description',
    header: 'Description',
    renderView: (p) => p.description || '_',
    renderEdit: (data, onChange) => (
      <AibInputProper className="w-40 h-7 text-xs" value={data.description ?? '_'}
        onChange={(e) => onChange((prev) => ({ ...prev, description: e.target.value }))} />
    ),
  },
  {
    key: 'idPaid',
    header: 'Paid Date',
    renderView: (p) => getIdPaidLabel(p.idPaid),
    renderEdit: (data, onChange) => (
      <AibComboboxIDD value={data.idPaid}
        onChange={(val) => onChange((prev) => ({ ...prev, idPaid: val }))}
        options={idPaidOptions} />
    ),
  },
  {
    key: 'cashIN',
    header: 'Cash IN',
    headerClassName: 'text-right',
    cellClassName: 'text-right',
    renderView: (p) => formatDecimal(p.cashIN),
    renderEdit: (data, onChange) => (
      <AibInputNoSpin value={data.cashIN ?? 0}
        onChange={(val) => onChange((prev) => ({ ...prev, cashIN: val }))} />
    ),
  },
  {
    key: 'paid',
    header: 'Paid',
    headerClassName: 'text-right',
    cellClassName: 'text-right',
    renderView: (p) => formatDecimal(p.paid),
    renderEdit: (data, onChange) => (
      <AibInputNoSpin value={data.paid ?? 0}
        onChange={(val) => onChange((prev) => ({ ...prev, paid: val }))} />
    ),
  },
  {
    key: 'cashOut',
    header: 'Cash Out',
    headerClassName: 'text-right',
    cellClassName: 'text-right',
    renderView: (p) => (
      <span className="font-semibold">{formatDecimal(p.cashIN - p.paid)}</span>
    ),
    renderEdit: (data, onChange) => (
      <span className="font-semibold">
        {formatDecimal((data.cashIN ?? 0) - (data.paid ?? 0))}
      </span>
    ),
  },
]
```

### Step 2: Replace Manual `<table>` with `<AibTable>`

Replace ~130 lines of manual table JSX with:

```tsx
<AibTable<MainMainWorkPaymentDTO>
  columns={columns}
  data={payments}
  getRowKey={(p) => p.idMainWorkPayment ?? p.idWorkPayment ?? 0}
  editingKey={editingId}
  editData={editData}
  onEditDataChange={setEditData}
  onStartEdit={handleStartEdit}
  onSaveEdit={handleSave}
  onCancelEdit={handleCancelEdit}
  isAdding={isAdding}
  addData={newPaymentData}
  onAddDataChange={setNewPaymentData}
  onStartAdd={handleStartAdd}
  onSaveNew={handleSaveNew}
  onCancelAdd={handleCancelAdd}
  onDeleteRow={(p) => onDeleteMainWorkPayment(getPaymentId(p))}
  emptyMessage="No payments found"
  addButtonText="+ Add Payment"
  editSaveButtonRef={editSaveRef}
  addSaveButtonRef={addSaveRef}
/>
```

### Step 3: Remove Unused Imports

The following imports become unnecessary after migration since AibTable handles all action buttons internally:

```diff
- import { Plus, Check, X, Trash2 } from 'lucide-react'
- import { Button } from '@/components/ui/button'
```

### Step 4: Preserve Keyboard Navigation

The existing keyboard navigation (Enter key moves focus between fields and to the save button) is preserved through AibTable's `editSaveButtonRef` and `addSaveButtonRef` props. Field-to-field focus management remains in the `renderEdit` callbacks using `onKeyDown` handlers.

### Expected Result

| Metric | Before | After |
|--------|--------|-------|
| Lines of JSX | ~130 lines of `<table>` markup | ~20 lines of `<AibTable>` props |
| Action buttons | Manual per-row Button components | Auto-rendered by AibTable |
| Empty state | Manual conditional render | Auto-rendered by AibTable |
| Delete flow | `confirm()` dialog | Inline confirmation UI |
| Net reduction | — | ~170 lines removed |

---

## Decision Guide

### Use AibTable When

- You need an **edit → modify → save/cancel** flow per row
- You want consistent action buttons (edit, save, cancel, delete) without writing them manually
- You have a sub-table or detail table within a larger form
- You want delete confirmation built into the table row
- You need an empty state with add button

### Use Manual `<table>` When

- Fields save **immediately** on change (no edit/save cycle)
- You need **expandable rows** with sub-content
- All fields are **always editable** (no view/edit toggle)
- You need a non-standard layout that AibTable's fixed column structure doesn't support

---

## Files Referenced

| File | Description |
|------|-------------|
| `AibTable.tsx` | Component source (171 lines) |
| `AibButton.tsx` | Button sub-components used internally by AibTable |
| `MainWorkSubExpenseView.tsx` | Simple usage example (145 lines) |
| `MainWorkSubProductView.tsx` | Complex usage example with delete confirmation, async search, button refs (369 lines) |
| `MainWorkOrder/MainWorkOrderModel.tsx` | Analysis target — manual `<tr>` with immediate-save comboboxes (336 lines) |
| `MainWorkSub/MainWorkPaymentModel.tsx` | Migration candidate — manual `<table>` with edit/add/delete (323 lines) |
| `Component-Comparison.md` | Style reference for this document |
