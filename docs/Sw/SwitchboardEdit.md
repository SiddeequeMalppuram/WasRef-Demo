# Switchboard Edit — User Guide

> **For:** End users and administrators who want to change the left-side navigation menu without writing code.

---

## 1. What is this page?

**Switchboard Edit** is the page where you design the main navigation menu (the switchboard) that every user sees on the left side of the screen after logging in.

Think of it like editing a restaurant menu:

- **Group** = A menu book (for example: *Sales*, *Finance*, *Settings*).
- **Item** = A chapter/dish entry inside the book (for example: *Daily Sales*, *New Work Order*).
- **Sub-item** = An extra option under an item (for example: *Add Payment*, *View Details*).

On this page you can:

- Add, rename, reorder, or remove menu entries.
- Choose an icon for each entry.
- Set the web address (URL / link) each entry opens.
- Change the order of everything using **Sort Order** numbers.

Your changes are saved to the database, so every user sees the new menu immediately after you click **Save Changes**.

---

## 2. Who can use this page?

Only users with the **Admin** role can open Switchboard Edit. If you cannot see it, ask your system administrator to give you permission.

---

## 3. How to open Switchboard Edit

1. Log in to the system.
2. Look at the left sidebar navigation.
3. Find **Switchboard Edit** (usually under the *Switchboard* or *Administration* group).
4. Click it.

The page title is:

> **Edit Switchboard Groups & Items**

---

## 4. Understanding the 3 levels

The page shows one big editable table. Rows are colored by level so you can see what belongs to what.

| Level | Color (left border) | What it is | Example |
|-------|---------------------|------------|---------|
| **Group** | Gray/Slate | Top folder | *Sales*, *Work*, *Expenses* |
| **Item** | Violet/Purple | Chapter or clickable menu link | *New Work Order*, *Expense List* |
| **Sub-item** | Green | Link under an item | *Add Payment*, *View Details* |

Each row has a small arrow button on the left:

- **▶** (right arrow) = collapsed, children are hidden.
- **▼** (down arrow) = expanded, children are visible.

Click the arrow to show or hide the items inside.

---

## 5. What each column means

| Column | Meaning | Required? |
|--------|---------|-----------|
| **Label / Name** | The text the user sees in the menu. | Yes — cannot be empty. |
| **Icon** | A small picture shown next to the label. | Required for items and sub-items. Groups do not have icons. |
| **Sort Order** | A number that decides the position. Lower numbers appear first. | Yes — must be 0 or higher. |
| **Href (URL)** | The web page that opens when the user clicks the menu. | Optional, but a menu item without a link does nothing when clicked. |
| **Status** | Shows **New** or **Modified** if the row has unsaved changes. | Read-only. |
| **Actions** | Buttons to edit or delete the row. | — |

---

## 6. How to edit an existing entry

1. Find the row you want to change.
2. In the **Actions** column, click the **pencil / check** button. The row becomes editable.
3. Type the new value in the boxes.
4. When finished, click the **check** button again to confirm.

The row will show **Modified** until you save.

> **Tip:** Press `Enter` to confirm. Press `Escape` to cancel and go back to the old value.

---

## 7. Add New Group

1. Scroll to the bottom of the table.
2. Click **+ Add Group**.
3. A new gray row appears with empty boxes.
4. Type the **Name** and **Sort Order**.
5. Click the check button to confirm.
6. Click **Save Changes** at the top.

> **Tip:** Use sort orders in steps of 10 (10, 20, 30) so you can insert new groups later without renumbering everything.

---

## 8. Add New Item

1. Expand the Group where you want the item.
2. Click **+ Add Item**.
3. Fill in **Label**, **Icon**, **Href** (link), and **Sort Order**.
4. Confirm and save.

> **Tip:** The **Href** is the page that opens when a user clicks the menu item. For example, `/work-main-orders` opens the Work Orders page.

---

## 9. Add New Sub-item

1. Expand the Item where you want the sub-item.
2. Click **+ Add Sub-item**.
3. Fill in **Label**, **Icon**, **Href**, **ItemID** (which item it belongs to), and **Sort Order**.
4. Confirm and save.

> **Tip:** Sub-items appear as nested links under an item. Use them for related actions such as *Add Payment* under *Sales*.

---

## 10. Add New User

New users are created on the **Edit Users** page, not on Switchboard Edit. However, every new user must be assigned to a **Menu Group** so the correct switchboard is shown in the sidebar.

1. Open **Edit Users** (usually under *Switchboard* or *Administration*).
2. Click **+ Add Item**.
3. Fill in the user details:
   - **Username** — the login name.
   - **Full Name** — the display name.
   - **Password** — the initial password.
   - **Menu Group** — choose the switchboard group this user will see.
   - **IDLogin**, **IDCashier**, **IDDepositor**, **IDDirector**, **IDProducer** — optional resource links.
4. Click the check button to confirm the new row.
5. Click **Save Changes**.

> **Tip:** Assign a user to the `work-group` if they only need Work and Expenses menus.

---

## 11. Update User

1. Open **Edit Users**.
2. Find the user row you want to change.
3. Click the **pencil** button in the **Actions** column. The row becomes editable.
4. Change any field:
   - **Username**, **Full Name**, **Password**.
   - **Menu Group** to change which switchboard the user sees.
   - Resource links such as **IDLogin**, **IDCashier**, etc.
5. Click the **check** button to confirm.
6. Click **Save Changes**.

> **Tip:** Leave the **Password** field blank when editing an existing user if you do not want to change it.

---

## 12. How to delete an entry

1. Click the **trash can** button on the row.
2. The row disappears from the screen.
3. Click **Save Changes** to make the deletion permanent.

> **Warning:** Deleting a Group or Item also removes the entries nested beneath it from the menu. Be careful — this affects every user.

---

## 13. How to change the order

Use the **Sort Order** column.

- **Lower numbers appear first.**
- **Higher numbers appear later.**

For example:

| Entry | Sort Order | Position |
|-------|------------|----------|
| Work | 1 | First |
| Sale | 2 | Second |
| Expense | 3 | Third |

Change the numbers and click **Save Changes**. The menu order updates immediately.

---

## 14. Icons — how to pick one

Sections, items, and sub-items need an icon.

### For Items and Sub-items

Click the **Icon** dropdown in edit mode. You can choose from:

- **Aib icons** — special text-style icons made for this app, for example:
  - `AibIconSale`
  - `AibIconExp`
  - `AibIconWork`
  - `AibIconTotal`
  - `AibIconAuth`
  - `AibIconCap`
  - `AibIconCust`
  - `AibIconProd`
  - `AibIconSup`
  - `AibIconSwB`
  - `AibIconBulk`
  - `AibIconBProd`
  - `AibIconCash`

- **Standard icons**, for example:
  - `Home`
  - `Folder`
  - `FileText`
  - `Settings`
  - `Users`
  - `BarChart3`
  - `Plus`
  - `Search`

## 16. Href / URL — how to link a menu entry

The **Href** column tells the system which page to open.

Examples of correct links:

| What the user sees | Href value | Result |
|--------------------|------------|--------|
| Work Order List | `/work-main-orders` | Opens the full Work Orders page. |
| Active Work Orders | `/order-work-order` | Opens the active Work Orders page. |
| Daily Expense | `/expenses` | Opens the expense page. |

Rules:

- Start with `/` (forward slash).
- Do not use spaces.
- Use lowercase letters, numbers, and dashes (`-`).
- If you leave it empty, the menu item will be visible but clicking it does nothing.

---

## 17. Saving your changes

1. After you finish editing, click the **Save Changes** button at the top-right of the card.
2. Wait a moment. A green success message appears if everything is saved.
3. If there is an error, a red message explains the problem. Fix it and try again.

Important notes:

- **You must click Save Changes.** Editing a row only changes it on the screen, not in the database.
- If you leave the page without saving, your changes are lost.
- While there are unsaved changes, the page shows a message: **"You have unsaved changes"**.

---

## 18. Refreshing the data

Click the **Refresh** button near the Save Changes button to reload the latest menu from the server.

> **Warning:** Refreshing discards any unsaved changes on the screen. Save first.

---

## 19. Common mistakes and how to fix them

| Problem | Cause | Fix |
|---------|-------|-----|
| Red error message "Group name is required" | You left the Group Name empty. | Type a name. |
| Red error message "Item label is required" | You left the Item Label empty. | Type a label. |
| Red error message "ItemID is required" | A sub-item is not linked to an item. | Enter the correct ItemID number. |
| Red error message "Sort order must be a non-negative number" | Sort Order is negative. | Use 0 or a positive number. |
| "Save Changes" is disabled or nothing happens | There may be validation errors. | Look for red messages under each row. |
| New menu does not appear in the sidebar | You forgot to save. | Click Save Changes and refresh the page. |

---

## 20. Best practices

1. **Plan first.** Decide the menu structure on paper before editing.
2. **Use consistent names.** For example, use "New" and "List" for every module: *New Sale*, *Sale List*, *New Work*, *Work List*.
3. **Use sort orders in steps of 10.** Use 10, 20, 30 instead of 1, 2, 3. This makes it easier to insert new entries later.
4. **Do not delete standard system menus** unless you are sure users no longer need them.
5. **Always save before refreshing or leaving the page.**
6. **Test after saving.** Open the sidebar and click the new menu item to make sure the link works.

---

## 21. Quick glossary

| Term | Simple meaning |
|------|----------------|
| **Group** | Top-level folder in the sidebar. |
| **Item** | Menu entry or folder-like entry that can contain sub-items. |
| **Sub-item** | Link that appears under an item. |
| **Label / Name** | The text shown in the menu. |
| **Icon** | Small picture next to the label. |
| **Sort Order** | Number that controls the position. |
| **Href / URL** | Web address the menu opens. |
| **Status: New** | Entry has been added but not saved yet. |
| **Status: Modified** | Existing entry has been changed but not saved yet. |

---

## 22. Need help?

If something does not work:

1. Read the red error message carefully.
2. Check that all required fields have a value.
3. Click **Refresh** to see the current saved state.
4. Ask your system administrator or technical support for help.
