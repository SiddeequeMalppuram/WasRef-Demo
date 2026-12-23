# Global Relationship Diagram

**Generated:** 2026-11-30
**Source:** `apps/Administration/Base/BaseTables/*.sql`
**Scope:** 135 tables · 117 foreign keys · 201 triggers
**Aggregation hubs:** `Com_Main` (day-level) and `Com_MainCash` (payment/cash-level)

> The diagram shows primary foreign-key relationships and trigger delta flows. It is a navigation aid, not a substitute for the trigger SQL in `BaseTables/*.sql`.

---

<details open>
<summary><b>Top-Level - Domains to Aggregation Hubs</b></summary>

```mermaid
erDiagram
    Com_Customer ||--o{ Work_Work : "IDCustomer"
    Com_Customer ||--o{ Sale_Sale : "IDCustomer"
    Com_Customer ||--o{ Bulk_Sale : "IDCustomer"
    Com_Customer ||--o{ Quotation : "IDCustomer"
    Com_Customer ||--o{ Cap_Income : "IDCustomer"
    Com_Customer ||--o{ Cap_Credit : "IDCustomer"
    Com_Supplier ||--o{ Sale_Purchase : "IDSupplier"
    Com_Supplier ||--o{ Bulk_Purchase : "IDSupplier"
    Com_Supplier ||--o{ Purch_Bulk_Purchase : "IDSupplier legacy"
    Com_Supplier ||--o{ Exp_Daily : "IDSupplier"
    Com_Supplier ||--o{ Work_WorkExpense : "IDSupplier"
    Com_Supplier ||--o{ Cap_Asset : "IDSupplier"
    Com_Supplier ||--o{ Cap_Expense : "IDSupplier"
    Com_Supplier ||--o{ Cap_Debit : "IDSupplier"
    Com_Resources ||--o{ Exp_Employee : "IDResources"
    Com_Resources ||--o{ Exp_EmpSalary : "IDResources"
    Com_Resources ||--o{ Exp_EmpOverTime : "IDResources"
    Com_Resources ||--o{ Exp_EmpPaid : "IDResources"
    Com_Resources ||--o{ Cap_Stake : "IDResources"
    Com_Resources ||--o{ Cap_Deposit : "IDResources"
    Com_Resources ||--o{ Quotation : "IDSalesman"

    Work_Work }o--|| Com_Main : "Work_Work_On_*"
    Sale_Sale }o--|| Com_Main : "Sale_Sale_On_*"
    Bulk_Sale }o--|| Com_Main : "Bulk_Sale_On_*"
    Sale_Purchase }o--|| Com_Main : "Sale_Purchase_On_*"
    Bulk_Purchase }o--|| Com_Main : "Bulk_Purchase_On_*"
    Purch_Bulk_Purchase }o--|| Com_Main : "legacy purchase delta"
    Exp_Daily }o--|| Com_Main : "Exp_Daily_On_*"
    Exp_Monthly }o--|| Com_Main : "Exp_MonthlySub_On_*"
    Exp_Yearly }o--|| Com_Main : "Exp_YearlySub_On_*"
    Exp_Employee }o--|| Com_Main : "Exp_Employee_On_*"
    Prod_OpenStock }o--|| Com_Main : "stock delta"
    Prod_Damage }o--|| Com_Main : "stock delta"
    Prod_Correction }o--|| Com_Main : "stock delta"
    Bulk_ProdOpenStock }o--|| Com_Main : "stock delta"
    Bulk_ProdCorrection }o--|| Com_Main : "stock delta"
    Cap_Asset }o--|| Com_Main : "Cap_Asset_On_*"
    Cap_Expense }o--|| Com_Main : "Cap_Expense_On_*"
    Cap_Income }o--|| Com_Main : "Cap_Income_On_*"
    Cap_Stake }o--|| Com_Main : "Cap_Stake_On_*"
    Cap_Credit }o--|| Com_Main : "Cap_Credit_On_*"
    Cap_Debit }o--|| Com_Main : "Cap_Debit_On_*"
    Cap_Deposit }o--|| Com_Main : "Cap_Deposit_On_*"

    Work_Payment }o--|| Com_MainCash : "cash/payment delta"
    Work_WorkExpense }o--|| Com_MainCash : "expense cash delta"
    Sale_SalePayment }o--|| Com_MainCash : "cash/payment delta"
    Sale_SaleExp }o--|| Com_MainCash : "expense cash delta"
    Bulk_SalePayment }o--|| Com_MainCash : "cash/payment delta"
    Bulk_SaleExp }o--|| Com_MainCash : "expense cash delta"
    Sale_PurchPayment }o--|| Com_MainCash : "cash/payment delta"
    Sale_PurchExp }o--|| Com_MainCash : "expense cash delta"
    Bulk_PurchPayment }o--|| Com_MainCash : "cash/payment delta"
    Bulk_PurchExp }o--|| Com_MainCash : "expense cash delta"
    Exp_EmpPaid }o--|| Com_MainCash : "payment delta"
    Cap_CreditPayment }o--|| Com_MainCash : "payment delta"
    Cap_DebitPayment }o--|| Com_MainCash : "payment delta"
    Cap_Deposit }o--|| Com_MainCash : "cash delta"

    Com_Main ||--|| Com_Main : "SAT-week derived dates"
    Com_MainCash ||--|| Com_MainCash : "SAT-week derived dates"
```

</details>

---

## Domain Diagrams

<details>
<summary><b>Common and Navigation - 15 tables</b></summary>

```mermaid
erDiagram
    SwMenuGroup ||--o{ SwMenuItems : "sw_menu-group.group_ID CASCADE"
    SwMenuItems ||--o{ SwMenuItemsSub : "sw_menu-items.ItemID CASCADE"
    Auth_User {
    }
    Com_Customer ||--o{ Com_CustomerContact : "IDCustomer CASCADE"
    Com_Customer ||--o{ Com_CustomerImportSession : "Google import"
    Com_Supplier ||--o{ Com_SupplierContact : "IDSupplier CASCADE"
    Com_Status ||--o{ Sale_Sale : "IDStatus"
    Com_Status ||--o{ Bulk_Sale : "IDStatus"
    Com_Status ||--o{ Work_Work : "IDStatus"
```

</details>

<details>
<summary><b>Work - 11 tables</b></summary>

```mermaid
erDiagram
    Com_Customer ||--o{ Work_Work : "IDCustomer"
    Work_Status ||--o{ Work_Work : "IDStatus"
    Work_Stage ||--o{ Work_Work : "IDStage"
    Work_Work ||--o{ Work_WorkSub : "IDWork"
    Work_Category ||--o{ Work_WorkSub : "IDCategory"
    Work_Work ||--o{ Work_WorkExpense : "IDWork"
    Com_Supplier ||--o{ Work_WorkExpense : "IDSupplier"
    Work_Work ||--o{ Work_Product : "IDWork CASCADE"
    Prod_Product ||--o{ Work_Product : "IDProduct"
    Work_Work ||--o{ Work_Payment : "IDWork"
    Work_Payment ||--o{ Work_Cash : "IDWorkPayment CASCADE"
    Work_WorkExpense ||--o{ Work_ExpCash : "IDWorkExpense CASCADE"

    Work_Work }o--|| Com_Main : "Work_Work_On_*"
    Work_Payment }o--|| Com_MainCash : "Work_Payment_On_*"
    Work_WorkExpense }o--|| Com_MainCash : "Work_WorkExpense_On_*"
```

</details>

<details>
<summary><b>Sale - 6 tables</b></summary>

```mermaid
erDiagram
    Com_Customer ||--o{ Sale_Sale : "IDCustomer"
    Com_Status ||--o{ Sale_Sale : "IDStatus"
    Sale_Sale ||--o{ Sale_SaleSub : "IDSale CASCADE"
    Prod_Product ||--o{ Sale_SaleSub : "IDProduct"
    Sale_Sale ||--o{ Sale_SaleExp : "IDSale"
    Com_Supplier ||--o{ Sale_SaleExp : "IDSupplier"
    Sale_Sale ||--o{ Sale_SalePayment : "IDSale"
    Sale_SalePayment ||--o{ Sale_SalePaymentCash : "IDSalePayment CASCADE"
    Sale_SaleExp ||--o{ Sale_SaleExpCash : "IDSaleExpense CASCADE"

    Sale_Sale }o--|| Com_Main : "Sale_Sale_On_*"
    Sale_SaleSub }o--|| Sale_Sale : "sub rollup"
    Sale_SalePayment }o--|| Com_MainCash : "Sale_SalePayment_On_*"
    Sale_SaleExp }o--|| Com_MainCash : "Sale_SaleExp_On_*"
```

</details>

<details>
<summary><b>Bulk Sale - 6 tables</b></summary>

```mermaid
erDiagram
    Com_Customer ||--o{ Bulk_Sale : "IDCustomer"
    Com_Status ||--o{ Bulk_Sale : "IDStatus"
    Bulk_Sale ||--o{ Bulk_SaleSub : "IDBSale CASCADE"
    Bulk_ProdProduct ||--o{ Bulk_SaleSub : "IDBProduct"
    Bulk_Sale ||--o{ Bulk_SaleExp : "IDBSale"
    Com_Supplier ||--o{ Bulk_SaleExp : "IDSupplier"
    Bulk_Sale ||--o{ Bulk_SalePayment : "IDBSale"
    Bulk_SalePayment ||--o{ Bulk_SalePaymentCash : "IDBSalePayment CASCADE"
    Bulk_SaleExp ||--o{ Bulk_SaleExpCash : "IDBSaleExpense CASCADE"

    Bulk_Sale }o--|| Com_Main : "Bulk_Sale_On_*"
    Bulk_SaleSub }o--|| Bulk_Sale : "sub rollup"
    Bulk_SalePayment }o--|| Com_MainCash : "Bulk_SalePayment_On_*"
    Bulk_SaleExp }o--|| Com_MainCash : "Bulk_SaleExp_On_*"
```

</details>

<details>
<summary><b>Purchases - Sale, Bulk, and Legacy Bulk Purchase</b></summary>

```mermaid
erDiagram
    Com_Supplier ||--o{ Sale_Purchase : "IDSupplier"
    Sale_Purchase ||--o{ Sale_PurchaseSub : "IDPurchase"
    Prod_Product ||--o{ Sale_PurchaseSub : "IDProduct"
    Sale_Purchase ||--o{ Sale_PurchExp : "IDPurchase"
    Com_Supplier ||--o{ Sale_PurchExp : "IDSupplier"
    Sale_Purchase ||--o{ Sale_PurchPayment : "IDPurchase"
    Sale_PurchPayment ||--o{ Sale_PurchPaymentCash : "IDPurchPayment CASCADE"
    Sale_PurchExp ||--o{ Sale_PurchExpCash : "IDPurchExpense CASCADE"

    Com_Supplier ||--o{ Bulk_Purchase : "IDSupplier"
    Bulk_Purchase ||--o{ Bulk_PurchaseSub : "IDBPurchase"
    Bulk_ProdProduct ||--o{ Bulk_PurchaseSub : "IDBProduct"
    Bulk_Purchase ||--o{ Bulk_PurchExp : "IDBPurchase"
    Com_Supplier ||--o{ Bulk_PurchExp : "IDSupplier"
    Bulk_Purchase ||--o{ Bulk_PurchPayment : "IDBPurchase"
    Bulk_PurchPayment ||--o{ Bulk_PurchPaymentCash : "IDBPurchPayment CASCADE"
    Bulk_PurchExp ||--o{ Bulk_PurchExpCash : "IDBPurchExpense CASCADE"

    Com_Supplier ||--o{ Purch_Bulk_Purchase : "IDSupplier legacy"
    Purch_Bulk_Purchase ||--o{ Purch_Bulk_PurchaseSub : "IDPurchase CASCADE"
    Bulk_ProdProduct ||--o{ Purch_Bulk_PurchaseSub : "IDBProduct"
    Purch_Bulk_Purchase ||--o{ Purch_Bulk_Cash : "IDPurchase CASCADE"
    Purch_Bulk_Purchase ||--o{ Purch_Bulk_Payment : "IDPurchase"

    Sale_Purchase }o--|| Com_Main : "Sale_Purchase_On_*"
    Bulk_Purchase }o--|| Com_Main : "Bulk_Purchase_On_*"
    Purch_Bulk_Purchase }o--|| Com_Main : "legacy duplicate family"
    Sale_PurchPayment }o--|| Com_MainCash : "payment delta"
    Bulk_PurchPayment }o--|| Com_MainCash : "payment delta"
```

</details>

<details>
<summary><b>Expenses and Employees - 20 + 5 tables</b></summary>

```mermaid
erDiagram
    Exp_DailyCategory ||--o{ Exp_Daily : "IDCategory"
    Com_Supplier ||--o{ Exp_Daily : "IDSupplier"
    Exp_Daily ||--o{ Exp_DailySub : "IDDaily CASCADE"
    Exp_DailyDescriptionSub ||--o{ Exp_DailySub : "IDDescriptionSub"
    Exp_Daily ||--o{ Exp_DailyCash : "IDDaily CASCADE"

    Exp_MonthlyCategory ||--o{ Exp_Monthly : "IDCategory"
    Exp_Monthly ||--o{ Exp_MonthlySub : "IDMonthly CASCADE"
    Exp_MonthlyDescription ||--o{ Exp_MonthlySub : "IDDescription"
    Exp_Monthly ||--o{ Exp_MonthlyCash : "IDMonthly CASCADE"

    Exp_YearlyCategory ||--o{ Exp_Yearly : "IDCategory"
    Exp_Yearly ||--o{ Exp_YearlySub : "IDYearly CASCADE"
    Exp_YearlyDescription ||--o{ Exp_YearlySub : "IDDescription"
    Exp_Yearly ||--o{ Exp_YearlyCash : "IDYearly CASCADE"

    Com_Resources ||--o{ Exp_Employee : "IDResources"
    Com_Resources ||--o{ Exp_EmpSalary : "IDResources"
    Com_Resources ||--o{ Exp_EmpOverTime : "IDResources"
    Com_Resources ||--o{ Exp_EmpPaid : "IDResources"
    Exp_EmpPaid ||--o{ Exp_EmpCash : "log"

    Exp_Daily }o--|| Com_Main : "Exp_Daily_On_*"
    Exp_Daily }o--|| Com_MainCash : "cash delta"
    Exp_MonthlySub }o--|| Com_Main : "sub rollup"
    Exp_YearlySub }o--|| Com_Main : "sub rollup"
    Exp_Employee }o--|| Com_Main : "employee delta"
    Exp_EmpSalary }o--|| Com_Main : "salary delta"
    Exp_EmpOverTime }o--|| Com_Main : "overtime delta"
    Exp_EmpPaid }o--|| Com_Main : "paid delta"
    Exp_EmpPaid }o--|| Com_MainCash : "Emp_Paid"
```

</details>

<details>
<summary><b>Products - Standard and Bulk</b></summary>

```mermaid
erDiagram
    Prod_Category ||--o{ Prod_Item : "IDCategory"
    Prod_Item ||--o{ Prod_Product : "IDItem"
    Prod_Product ||--o{ Prod_Image : "IDProduct CASCADE"
    Prod_OpenStock ||--o{ Prod_OpenStockSub : "IDOpenStock CASCADE"
    Prod_OpenStock ||--o{ Prod_OpenStockCash : "IDOpenStock CASCADE"
    Prod_Damage ||--o{ Prod_DamageSub : "IDDamage CASCADE"
    Prod_Damage ||--o{ Prod_DamageCash : "IDDamage CASCADE"
    Prod_Correction ||--o{ Prod_CorrectionSub : "IDCorrection CASCADE"
    Prod_Correction ||--o{ Prod_CorrectionCash : "IDCorrection CASCADE"
    Prod_Product ||--o{ Prod_OpenStockSub : "IDProduct"
    Prod_Product ||--o{ Prod_DamageSub : "IDProduct"
    Prod_Product ||--o{ Prod_CorrectionSub : "IDProduct"

    Bulk_ProdCategory ||--o{ Bulk_ProdItem : "IDCategory"
    Bulk_ProdItem ||--o{ Bulk_ProdProduct : "IDItem"
    Bulk_ProdProduct ||--o{ Bulk_ProdImage : "IDBProduct CASCADE"
    Bulk_ProdOpenStock ||--o{ Bulk_ProdOpenStockSub : "IDOpenStock CASCADE"
    Bulk_ProdOpenStock ||--o{ Bulk_ProdOpenStockCash : "IDOpenStock CASCADE"
    Bulk_ProdCorrection ||--o{ Bulk_ProdCorrectionSub : "IDCorrection CASCADE"
    Bulk_ProdCorrection ||--o{ Bulk_ProdCorrectionCash : "IDCorrection CASCADE"
    Bulk_ProdProduct ||--o{ Bulk_ProdOpenStockSub : "IDBProduct"
    Bulk_ProdProduct ||--o{ Bulk_ProdCorrectionSub : "IDBProduct"

    Prod_OpenStock }o--|| Com_Main : "stock hub delta"
    Prod_Damage }o--|| Com_Main : "stock hub delta"
    Prod_Correction }o--|| Com_Main : "stock hub delta"
    Bulk_ProdOpenStock }o--|| Com_Main : "stock hub delta"
    Bulk_ProdCorrection }o--|| Com_Main : "stock hub delta"
```

</details>

<details>
<summary><b>Capital - 32 tables</b></summary>

```mermaid
erDiagram
    Cap_AssetCategory ||--o{ Cap_Asset : "IDCategory"
    Com_Supplier ||--o{ Cap_Asset : "IDSupplier"
    Cap_Asset ||--o{ Cap_AssetSub : "IDAsset CASCADE"
    Cap_AssetDescriptionSub ||--o{ Cap_AssetSub : "IDDescriptionSub"

    Cap_ExpenseCategory ||--o{ Cap_Expense : "IDCategory"
    Com_Supplier ||--o{ Cap_Expense : "IDSupplier"
    Cap_Expense ||--o{ Cap_ExpenseSub : "IDExpense CASCADE"
    Cap_ExpenseDescriptionSub ||--o{ Cap_ExpenseSub : "IDDescriptionSub"

    Cap_IncomeCategory ||--o{ Cap_Income : "IDCategory"
    Com_Customer ||--o{ Cap_Income : "IDCustomer"
    Cap_Income ||--o{ Cap_IncomeSub : "IDIncome CASCADE"
    Cap_IncomeDescriptionSub ||--o{ Cap_IncomeSub : "IDDescriptionSub"

    Com_Resources ||--o{ Cap_Stake : "IDResources"
    Com_Resources ||--o{ Cap_StakePaid : "IDResources"
    Com_Resources ||--o{ Cap_StakeInvest : "IDResources"

    Cap_CreditCategory ||--o{ Cap_Credit : "IDCategory"
    Com_Customer ||--o{ Cap_Credit : "IDCustomer"
    Cap_Credit ||--o{ Cap_CreditIncome : "IDCredit"
    Cap_Credit ||--o{ Cap_CreditPayment : "IDCredit"
    Cap_CreditPayment ||--o{ Cap_CreditPaymentCash : "IDCreditPayment CASCADE"

    Cap_DebitCategory ||--o{ Cap_Debit : "IDCategory"
    Com_Supplier ||--o{ Cap_Debit : "IDSupplier"
    Cap_Debit ||--o{ Cap_DebitExpense : "IDDebit"
    Cap_Debit ||--o{ Cap_DebitPayment : "IDDebit"
    Cap_DebitPayment ||--o{ Cap_DebitPaymentCash : "IDDebitPayment CASCADE"

    Com_Resources ||--o{ Cap_Deposit : "IDResources"
    Cap_Deposit ||--o{ Cap_DepositCash : "cash log"

    Cap_Asset }o--|| Com_Main : "Cap_Asset_On_*"
    Cap_Expense }o--|| Com_Main : "Cap_Expense_On_*"
    Cap_Income }o--|| Com_Main : "Cap_Income_On_*"
    Cap_Stake }o--|| Com_Main : "Cap_Stake_On_*"
    Cap_Credit }o--|| Com_Main : "Cap_Credit_On_*"
    Cap_Debit }o--|| Com_Main : "Cap_Debit_On_*"
    Cap_Deposit }o--|| Com_Main : "Cap_Deposit_On_*"
    Cap_CreditPayment }o--|| Com_MainCash : "Cap_CreditPayment_On_*"
    Cap_DebitPayment }o--|| Com_MainCash : "Cap_DebitPayment_On_*"
    Cap_Deposit }o--|| Com_MainCash : "Cap_Deposit_On_*"
```

</details>

<details>
<summary><b>Quotation - 4 tables</b></summary>

```mermaid
erDiagram
    Com_Customer ||--o{ Quotation : "IDCustomer"
    Com_Resources ||--o{ Quotation : "IDSalesman"
    Quotation_Status ||--o{ Quotation : "IDStatus"
    Quotation ||--o{ Quotation_Item : "IDQuotation CASCADE"
```

</details>

---

## Table Inventory

| SQL file | Tables | Foreign keys | Triggers |
|---|---:|---:|---:|
| `Auth.sql` | 1 | 0 | 0 |
| `Bulk.sql` | 6 | 9 | 12 |
| `Bulk_Prod.sql` | 10 | 9 | 20 |
| `Bulk_Purchase.sql` | 6 | 8 | 12 |
| `Cap.sql` | 32 | 26 | 51 |
| `Com.sql` | 11 | 2 | 4 |
| `Exp.sql` | 20 | 14 | 24 |
| `Prod.sql` | 15 | 10 | 27 |
| `Purch.sql` | 6 | 8 | 12 |
| `Purch_Bulk.sql` | 4 | 4 | 12 |
| `Quotation.sql` | 4 | 4 | 0 |
| `Sale.sql` | 6 | 9 | 12 |
| `Sw.sql` | 3 | 2 | 0 |
| `Work.sql` | 11 | 12 | 15 |
| **Total** | **135** | **117** | **201** |

---

## Aggregation Hub Rules

- `Com_Main` is updated by day-level transaction triggers; use `IDD`/`IDDate` as the day key.
- `Com_MainCash` is updated by payment/cash triggers; use `IDPaid`/`IDUpdate` as the cash key.
- `Com_Main` and `Com_MainCash` derive `IDWeek`, `IDMonth`, `IDDateF`, `IDDateL`, `IDQuarter`, `IDYear`, and display date/day fields from their date keys.
- Saturday is the start of `IDWeek`.
- `Purch_Bulk_*` is a legacy purchase family that coexists with `Bulk_Purchase*`. Do not aggregate both families when the same transaction is represented in both.
- Cash and payment logs are append-oriented where their trigger implementation inserts each change without relying on parent cascade deletion.

---

## Legend

| Symbol | Meaning |
|---|---|
| `||--o{` | Parent-to-many foreign-key relationship |
| `}o--||` | Trigger writes or rolls a source transaction into `Com_Main` or `Com_MainCash` |
| `CASCADE` | Child rows are removed by `ON DELETE CASCADE` |
| plain label | Foreign-key column or trigger family |

---

## Related Documents

- [Table Relationship Map](./Table-Relationship-Map.md) - detailed foreign-key and trigger catalog
