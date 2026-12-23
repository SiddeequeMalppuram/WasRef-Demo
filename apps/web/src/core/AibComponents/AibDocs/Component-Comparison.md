# AibComponents Comparison: AibDropdown vs AibSelect vs AibCombobox

This document provides a comprehensive comparison of the three selection/dropdown components in the AibComponents library.

---

## Quick Reference Table

| Feature | AibDropdown | AibSelect | AibCombobox |
|----------|--------------|------------|--------------|
| **Primary Use Case** | Context menus and action menus | Single/multi-select from predefined options | Searchable dropdown with optional custom values |
| **Radix UI Base** | `@radix-ui/react-dropdown-menu` | `@radix-ui/react-select` | Custom implementation |
| **Search/Filter** | No | No | Yes (built-in) |
| **Custom Values** | N/A | No | Yes (via `allowCreate`) |
| **Multi-select** | N/A | Yes | Yes |
| **Keyboard Navigation** | Arrow keys, Enter, Escape | Arrow keys, Enter, Escape | Arrow keys, Enter, Escape, Tab, Backspace |
| **Accessibility** | Full ARIA support | Full ARIA support | Full ARIA support |
| **Form Integration** | N/A (actions only) | Native form behavior | Custom (needs form handling) |
| **Loading State** | Yes | Yes | Yes |
| **Error State** | Yes | Yes | Yes |
| **Submenus** | Yes | No | No |

---

## AibDropdown

### Overview
`AibDropdown` is a context menu and action menu component based on Radix UI's DropdownMenu. It's designed for actions, commands, and contextual menus rather than selection.

### Best Use Cases
- Context menus (right-click actions)
- Action menus (edit, delete, share, etc.)
- Command palettes
- Nested menu structures
- Toolbar actions
- "More options" menus

### Key Features
- **Submenus**: Unlimited nesting depth
- **Checkbox Items**: Toggleable menu items
- **Radio Groups**: Single selection within groups
- **Shortcuts**: Display keyboard shortcuts
- **Badges**: Show notification counts or labels
- **Destructive Actions**: Visual styling for dangerous actions
- **Icons**: Add icons to any menu item
- **Separators**: Visual grouping
- **Labels**: Section headers

### Example Usage

```tsx
import { 
  AibDropdown, 
  AibDropdownContent, 
  AibDropdownItem, 
  AibDropdownTrigger,
  AibDropdownSeparator,
  AibDropdownLabel 
} from '@/core/AibComponents/AibDropdown'

function ActionMenu() {
  return (
    <AibDropdown>
      <AibDropdownTrigger asChild>
        <button>Actions</button>
      </AibDropdownTrigger>
      <AibDropdownContent>
        <AibDropdownLabel>File</AibDropdownLabel>
        <AibDropdownItem icon={<FileIcon />} shortcut="Ctrl+N">
          New File
        </AibDropdownItem>
        <AibDropdownItem icon={<SaveIcon />} shortcut="Ctrl+S">
          Save
        </AibDropdownItem>
        <AibDropdownSeparator />
        <AibDropdownItem icon={<TrashIcon />} destructive>
          Delete
        </AibDropdownItem>
      </AibDropdownContent>
    </AibDropdown>
  )
}
```

### Convenience Components

#### AibDropdownMenu
Pre-configured dropdown with common menu pattern:

```tsx
<AibDropdownMenu
  vertical
  open={open}
  onOpenChange={setOpen}
>
  <AibDropdownItem>Edit</AibDropdownItem>
  <AibDropdownItem>Delete</AibDropdownItem>
</AibDropdownMenu>
```

#### AibDropdownActionMenu
Quick action menu from array of actions:

```tsx
const actions = [
  { label: 'Edit', onClick: handleEdit, icon: <EditIcon /> },
  { label: 'Delete', onClick: handleDelete, icon: <DeleteIcon />, destructive: true },
]

<AibDropdownActionMenu actions={actions} />
```

### Props Reference

| Prop | Type | Description |
|------|------|-------------|
| `open` | `boolean` | Controlled open state |
| `onOpenChange` | `(open: boolean) => void` | Open state change handler |
| `modal` | `boolean` | Modal mode behavior |
| `dir` | `'ltr' \| 'rtl'` | Text direction |

---

## AibSelect

### Overview
`AibSelect` is a comprehensive wrapper around Radix UI's Select component, designed for traditional dropdown selection from predefined options.

### Best Use Cases
- Form fields with predefined choices (e.g., country selection, status dropdowns)
- When you need native form behavior
- Simple single or multi-select scenarios
- When search/filtering is not required

### Key Features
- **Single and Multi-select**: Supports both selection modes
- **Custom Icons**: Add icons to dropdown trigger or items
- **Loading States**: Show spinner while loading options
- **Error States**: Visual feedback for validation errors
- **Empty/Error Content**: Custom content for empty or error states
- **Scroll Buttons**: Automatic scroll buttons for long lists
- **Accessibility**: Full keyboard navigation and ARIA support

### Example Usage

```tsx
import { AibSelect, AibSelectContent, AibSelectItem, AibSelectTrigger, AibSelectValue } from '@/core/AibComponents/AibSelect'

function CountrySelector() {
  return (
    <AibSelect value={country} onValueChange={setCountry}>
      <AibSelectTrigger>
        <AibSelectValue placeholder="Select country" />
      </AibSelectTrigger>
      <AibSelectContent>
        <AibSelectItem value="us">United States</AibSelectItem>
        <AibSelectItem value="uk">United Kingdom</AibSelectItem>
        <AibSelectItem value="ca">Canada</AibSelectItem>
      </AibSelectContent>
    </AibSelect>
  )
}
```

### Props Reference

| Prop | Type | Description |
|------|------|-------------|
| `value` | `string \| string[]` | Selected value(s) |
| `onValueChange` | `(value: string) => void` | Selection change handler |
| `disabled` | `boolean` | Disable the select |
| `defaultValue` | `string` | Initial selected value |

---

## AibCombobox

### Overview
`AibCombobox` is a powerful searchable dropdown component that combines selection with search capabilities. It supports creating custom values and provides extensive filtering options.

### Best Use Cases
- Large datasets requiring search/filtering
- User needs to find options quickly
- Allow users to add custom values not in the list
- Tag/multi-select with search
- Autocomplete scenarios

### Key Features
- **Search/Filter**: Built-in client-side filtering with debounced search
- **Custom Values**: Allow creating new options via `allowCreate`
- **Server-side Search**: `onSearch` callback for remote filtering
- **Multi-select with Chips**: Visual tags for selected items
- **Keyboard Navigation**: Full keyboard support including Backspace for removing items
- **Custom Filter Function**: Override default filtering logic
- **Clear Button**: Easy way to reset selection
- **Grouping**: Organize options with `AibComboboxGroup`

### Example Usage

```tsx
import { AibCombobox, ComboboxOption } from '@/core/AibComponents/AibCombobox'

const options: ComboboxOption[] = [
  { value: 'react', label: 'React', icon: <ReactIcon /> },
  { value: 'vue', label: 'Vue', icon: <VueIcon /> },
  { value: 'angular', label: 'Angular', icon: <AngularIcon /> },
]

function TechSelector() {
  const [value, setValue] = useState<string | null>(null)

  return (
    <AibCombobox
      value={value}
      onChange={setValue}
      options={options}
      placeholder="Search or select technology..."
      allowCreate
      onCreate={(name) => {
        // Create new option
        return { value: name.toLowerCase(), label: name }
      }}
    />
  )
}
```

### Props Reference

| Prop | Type | Description |
|------|------|-------------|
| `value` | `T \| T[] \| null` | Selected value(s) |
| `onChange` | `(value: T \| T[] \| null) => void` | Selection change handler |
| `options` | `ComboboxOption<T>[]` | Available options |
| `multiple` | `boolean` | Enable multi-select |
| `allowCreate` | `boolean` | Allow creating new values |
| `onCreate` | `(value: string) => T \| Promise<T>` | Handler for creating new options |
| `filterOptions` | `boolean` | Enable client-side filtering |
| `customFilter` | `(option, searchTerm) => boolean` | Custom filter function |
| `onSearch` | `(searchTerm: string) => void` | Server-side search callback |
| `searchDebounce` | `number` | Debounce delay for search (ms) |
| `loading` | `boolean` | Show loading state |
| `error` | `boolean` | Show error state |
| `placeholder` | `string` | Input placeholder text |

---

## AibDropdown

### Overview
`AibDropdown` is a context menu and action menu component based on Radix UI's DropdownMenu. It's designed for actions, commands, and contextual menus rather than selection.

### Best Use Cases
- Context menus (right-click actions)
- Action menus (edit, delete, share, etc.)
- Command palettes
- Nested menu structures
- Toolbar actions
- "More options" menus

### Key Features
- **Submenus**: Unlimited nesting depth
- **Checkbox Items**: Toggleable menu items
- **Radio Groups**: Single selection within groups
- **Shortcuts**: Display keyboard shortcuts
- **Badges**: Show notification counts or labels
- **Destructive Actions**: Visual styling for dangerous actions
- **Icons**: Add icons to any menu item
- **Separators**: Visual grouping
- **Labels**: Section headers

### Example Usage

```tsx
import { 
  AibDropdown, 
  AibDropdownContent, 
  AibDropdownItem, 
  AibDropdownTrigger,
  AibDropdownSeparator,
  AibDropdownLabel 
} from '@/core/AibComponents/AibDropdown'

function ActionMenu() {
  return (
    <AibDropdown>
      <AibDropdownTrigger asChild>
        <button>Actions</button>
      </AibDropdownTrigger>
      <AibDropdownContent>
        <AibDropdownLabel>File</AibDropdownLabel>
        <AibDropdownItem icon={<FileIcon />} shortcut="Ctrl+N">
          New File
        </AibDropdownItem>
        <AibDropdownItem icon={<SaveIcon />} shortcut="Ctrl+S">
          Save
        </AibDropdownItem>
        <AibDropdownSeparator />
        <AibDropdownItem icon={<TrashIcon />} destructive>
          Delete
        </AibDropdownItem>
      </AibDropdownContent>
    </AibDropdown>
  )
}
```

### Convenience Components

#### AibDropdownMenu
Pre-configured dropdown with common menu pattern:

```tsx
<AibDropdownMenu
  vertical
  open={open}
  onOpenChange={setOpen}
>
  <AibDropdownItem>Edit</AibDropdownItem>
  <AibDropdownItem>Delete</AibDropdownItem>
</AibDropdownMenu>
```

#### AibDropdownActionMenu
Quick action menu from array of actions:

```tsx
const actions = [
  { label: 'Edit', onClick: handleEdit, icon: <EditIcon /> },
  { label: 'Delete', onClick: handleDelete, icon: <DeleteIcon />, destructive: true },
]

<AibDropdownActionMenu actions={actions} />
```

### Props Reference

| Prop | Type | Description |
|------|------|-------------|
| `open` | `boolean` | Controlled open state |
| `onOpenChange` | `(open: boolean) => void` | Open state change handler |
| `modal` | `boolean` | Modal mode behavior |
| `dir` | `'ltr' \| 'rtl'` | Text direction |

---

## Decision Guide

### Use AibDropdown When:
✅ You need a context menu or action menu  
✅ You want nested menu structures  
✅ You need to display keyboard shortcuts  
✅ You're building a command palette  
✅ You need destructive action styling  
✅ You want to group actions with labels/separators  

### Use AibSelect When:
✅ You have a small to medium list of predefined options  
✅ You need native form behavior  
✅ Search/filtering is not required  
✅ You want a simple, familiar dropdown experience  
✅ You're building a form field  

### Use AibCombobox When:
✅ You have a large dataset requiring search  
✅ Users need to find options quickly  
✅ You want to allow custom value creation  
✅ You need multi-select with visual tags  
✅ You need server-side search/filtering  
✅ You're building an autocomplete or tag input
---

## Migration Guide

### From AibSelect to AibCombobox

If you need to add search functionality to an existing AibSelect:

```tsx
// Before (AibSelect)
<AibSelect value={value} onValueChange={setValue}>
  <AibSelectTrigger>
    <AibSelectValue placeholder="Select..." />
  </AibSelectTrigger>
  <AibSelectContent>
    {options.map(opt => (
      <AibSelectItem key={opt.value} value={opt.value}>
        {opt.label}
      </AibSelectItem>
    ))}
  </AibSelectContent>
</AibSelect>

// After (AibCombobox)
<AibCombobox
  value={value}
  onChange={setValue}
  options={options.map(opt => ({ value: opt.value, label: opt.label }))}
  placeholder="Search or select..."
/>
```

### From AibDropdown to AibSelect

If you need form behavior from an AibDropdown:

```tsx
// Before (AibDropdown)
<AibDropdown>
  <AibDropdownTrigger asChild>
    <button>{selectedLabel}</button>
  </AibDropdownTrigger>
  <AibDropdownContent>
    {options.map(opt => (
      <AibDropdownItem key={opt.value} onClick={() => setValue(opt.value)}>
        {opt.label}
      </AibDropdownItem>
    ))}
  </AibDropdownContent>
</AibDropdown>

// After (AibSelect)
<AibSelect value={value} onValueChange={setValue}>
  <AibSelectTrigger>
    <AibSelectValue placeholder="Select..." />
  </AibSelectTrigger>
  <AibSelectContent>
    {options.map(opt => (
      <AibSelectItem key={opt.value} value={opt.value}>
        {opt.label}
      </AibSelectItem>
    ))}
  </AibSelectContent>
</AibSelect>
```

---

## Performance Considerations

### AibDropdown
- **Best for**: Action menus (typically < 20 items)
- **Rendering**: All items rendered in DOM
- **Memory**: Low overhead
- **Nesting**: Each submenu adds to DOM

### AibSelect
- **Best for**: Small to medium lists (< 100 items)
- **Rendering**: All items rendered in DOM
- **Memory**: Low overhead
- **Virtualization**: Not needed for typical use cases

### AibCombobox
- **Best for**: Large lists (100+ items)
- **Rendering**: Only visible items rendered
- **Memory**: Higher due to filtering logic
- **Optimization**: Use `maxVisibleOptions` for very large lists
- **Server Search**: Use `onSearch` for datasets > 1000 items

---

## Accessibility

All three components follow WCAG 2.1 AA guidelines:

- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: Proper ARIA labels and roles
- **Focus Management**: Visible focus indicators
- **Color Contrast**: WCAG AA compliant colors
- **Touch Support**: Works with touch devices

### Keyboard Shortcuts

| Key | AibDropdown | AibSelect | AibCombobox |
|-----|--------------|------------|--------------|
| Arrow Down | Next item | Next option | Next option |
| Arrow Up | Previous item | Previous option | Previous option |
| Enter | Activate | Select | Select/Create |
| Escape | Close | Close | Close |
| Tab | Close | Close | Close/Next |
| Backspace | - | - | Remove last tag |
| Type to search | - | - | Filter items |

---

## Common Patterns

### Form Integration

```tsx
function FormExample() {
  const [formData, setFormData] = useState({
    country: '',
    city: '',
    actions: []
  })

  return (
    <form>
      {/* Simple select for country */}
      <AibSelect
        value={formData.country}
        onValueChange={(v) => setFormData({...formData, country: v})}
      >
        <AibSelectTrigger>
          <AibSelectValue placeholder="Country" />
        </AibSelectTrigger>
        <AibSelectContent>
          <AibSelectItem value="us">USA</AibSelectItem>
          <AibSelectItem value="uk">UK</AibSelectItem>
        </AibSelectContent>
      </AibSelect>

      {/* Searchable combobox for city */}
      <AibCombobox
        value={formData.city}
        onChange={(v) => setFormData({...formData, city: v})}
        options={cities}
        placeholder="Search city..."
      />
    </form>
  )
}
```

### Multi-select with Chips

```tsx
function TagSelector() {
  const [tags, setTags] = useState<string[]>([])

  return (
    <AibCombobox
      value={tags}
      onChange={setTags}
      options={availableTags}
      multiple
      placeholder="Add tags..."
    />
  )
}
```

### Action Menu with Confirmation

```tsx
function DocumentActions() {
  const handleDelete = () => {
    if (confirm('Are you sure?')) {
      deleteDocument()
    }
  }

  return (
    <AibDropdown>
      <AibDropdownTrigger asChild>
        <button>Actions</button>
      </AibDropdownTrigger>
      <AibDropdownContent>
        <AibDropdownItem icon={<EditIcon />}>Edit</AibDropdownItem>
        <AibDropdownItem icon={<ShareIcon />}>Share</AibDropdownItem>
        <AibDropdownSeparator />
        <AibDropdownItem icon={<TrashIcon />} destructive onClick={handleDelete}>
          Delete
        </AibDropdownItem>
      </AibDropdownContent>
    </AibDropdown>
  )
}
```

---

## Troubleshooting

### Common Issues

**Issue: AibCombobox not filtering**
- Check `filterOptions` prop is `true`
- Verify `customFilter` returns correct boolean
- Ensure options have proper `label` and `value` properties

**Issue: AibDropdown not closing**
- Check if you're preventing default on click handlers
- Verify no event propagation is being stopped
- Check controlled `open` prop usage

**Issue: AibSelect not updating form**
- Ensure you're using `onValueChange`, not `onChange`
- Check if form is controlled vs uncontrolled
- Verify value type matches option value type

**Issue: Keyboard navigation not working**
- Ensure no other elements are trapping focus
- Check if component is disabled
- Verify no custom key handlers are interfering

---

## Additional Resources

- [Radix UI Select](https://www.radix-ui.com/primitives/docs/components/select)
- [Radix UI Dropdown Menu](https://www.radix-ui.com/primitives/docs/components/dropdown-menu)
- [WAI-ARIA Combobox Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)
- [WAI-ARIA Menu Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menu/)

---

## Changelog

### Version History
- **v1.0.0** - Initial release with AibSelect
- **v1.1.0** - Added AibCombobox with search and multi-select
- **v1.2.0** - Added AibDropdown with submenus and action patterns
- **v1.3.0** - Enhanced all components with loading/error states
- **v1.4.0** - Added convenience components (AibDropdownMenu, AibDropdownActionMenu)
