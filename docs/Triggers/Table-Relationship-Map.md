# Table Relationship Map

**Generated:** 2026-11-30
**Source:** `apps/Administration/Base/BaseTables/*.sql` (authoritative)
**Scope:** 135 tables · 117 foreign keys · 201 triggers

---

## Overview

The database is organized as a set of **domain transaction families** (Work, Sale, Bulk_Sale, Sale_Purchase, Bulk_Purchase, Expense, Employee, Capital, Product, Bulk_Product) that all converge on two **aggregation hubs**:

- **`Com_Main`** — daily financial summary (one row per `IDDate`)
- **`Com_MainCash`** — daily cash summary (one row per `IDPaid`)

Relationships come in three flavors:

1. **Foreign keys (FK)** — declarative parent/child integrity (105 total).
2. **Trigger rollups** — `AFTER INSERT/UPDATE/DELETE` triggers that propagate deltas *upward* (sub → master → hub, or leaf → cash-log → hub). These are the "runtime" edges not encoded as FKs.
3. **Derived self-triggers** — `Com_Main_after_*` / `Com_MainCash_after_*` compute hierarchy/date columns on the hubs themselves.

```
            ┌──────────────────────────────────────────────────────────┐
            │                    AGGREGATION HUBS                      │
            │                                                          │
            │   Com_Main (IDDate)        Com_MainCash (IDPaid)         │
            │   daily financial totals   daily cash-paid totals        │
            └────────────▲───────────────────────▲─────────────────────┘
                         │ trigger deltas        │ trigger deltas
        ┌────────────────┴──────────────┐ ┌──────┴───────────────────────┐
        │  domain master tables         │ │  cash-log tables             │
        │  Work_Work · Sale_Sale        │ │  *_Payment · *_Exp           │
        │  Bulk_Sale · Sale_Purchase    │ │  *_Cash · *_ExpCash          │
        │  Bulk_Purchase · Exp_* · Cap_*│ │  Prod_*Cash · Bulk_Prod*Cash │
        └────────────────┬──────────────┘ └──────────────────────────────┘
                         │ FK (CASCADE / plain)
        ┌────────────────┴─────────────────────────────────────────────┐
        │  sub / line-item tables (Sub, SubItem, Product, Expense)     │
        └────────────────┬─────────────────────────────────────────────┘
                         │ FK
        ┌────────────────┴──────────────────────────────────────────────┐
        │  shared reference tables: Com_Customer, Com_Supplier,         │
        │  Com_Resources, Com_Status, lookups (Category/Description),   │
        │  Prod_Product, Bulk_ProdProduct                               │
        └───────────────────────────────────────────────────────────────┘
```

---

## Table Inventory (135 tables by file)

| File | Domain | Tables |
|------|--------|--------|
| `Auth.sql` | Auth | `Auth_User` |
| `Com.sql` | Common | `Com_Main`, `Com_MainCash`, `Com_PrintBarcode`, `Com_Resources`, `Com_Customer`, `Com_CustomerContact`, `Com_CustomerImportSession`, `Com_Supplier`, `Com_SupplierContact`, `Com_Value`, `Com_Status` |
| `Work.sql` | Work | `Work_Cash`, `Work_ExpCash`, `Work_Status`, `Work_Stage`, `Work_Work`, `Work_Category`, `Work_Description`, `Work_WorkSub`, `Work_WorkExpense`, `Work_Product`, `Work_Payment` |
| `Sale.sql` | Sale | `Sale_SalePaymentCash`, `Sale_SaleExpCash`, `Sale_Sale`, `Sale_SaleSub`, `Sale_SaleExp`, `Sale_SalePayment` |
| `Bulk.sql` | Bulk Sale | `Bulk_SalePaymentCash`, `Bulk_SaleExpCash`, `Bulk_Sale`, `Bulk_SaleSub`, `Bulk_SaleExp`, `Bulk_SalePayment` |
| `Purch.sql` | Purchase | `Sale_PurchPaymentCash`, `Sale_PurchExpCash`, `Sale_Purchase`, `Sale_PurchaseSub`, `Sale_PurchExp`, `Sale_PurchPayment` |
| `Bulk_Purchase.sql` | Bulk Purchase | `Bulk_PurchPaymentCash`, `Bulk_PurchExpCash`, `Bulk_Purchase`, `Bulk_PurchaseSub`, `Bulk_PurchExp`, `Bulk_PurchPayment` |
| `Purch_Bulk.sql` | Purch_Bulk (legacy) | `Purch_Bulk_Purchase`, `Purch_Bulk_Cash`, `Purch_Bulk_PurchaseSub`, `Purch_Bulk_Payment` |
| `Exp.sql` | Expense/Employee | `Exp_Daily*`, `Exp_Monthly*`, `Exp_Yearly*`, `Exp_Employee`, `Exp_EmpSalary`, `Exp_EmpOverTime`, `Exp_EmpPaid`, `Exp_EmpCash` (20) |
| `Prod.sql` | Product | `Prod_Category`, `Prod_Item`, `Prod_Product`, `Prod_Image`, `Prod_OpenStock*`, `Prod_Order*`, `Prod_Damage*`, `Prod_Correction*` (15) |
| `Bulk_Prod.sql` | Bulk Product | `Bulk_ProdCategory`, `Bulk_ProdItem`, `Bulk_ProdProduct`, `Bulk_ProdImage`, `Bulk_ProdOpenStock*`, `Bulk_ProdCorrection*` (10) |
| `Cap.sql` | Capital | `Cap_Asset*`, `Cap_Expense*`, `Cap_Income*`, `Cap_Stake*`, `Cap_Credit*`, `Cap_Debit*`, `Cap_Deposit*` (32) |
| `Quotation.sql` | Quotation | `Quotation_Settings`, `Quotation_Status`, `Quotation`, `Quotation_Item` |
| `Sw.sql` | Switchboard | `sw_menu-group`, `sw_menu-items`, `sw_menu-items-sub` |

---

## Shared Reference Tables (FK parents)

These are the "leaf" lookup/reference tables that domain tables point to:

| Reference table | Referenced by |
|-----------------|---------------|
| `Com_Customer` | `Sale_Sale`, `Bulk_Sale`, `Cap_Income`, `Cap_Credit`, `Work_Work`, `Com_CustomerContact` (CASCADE) |
| `Com_Supplier` | `Sale_SaleExp`, `Sale_Purchase`, `Sale_PurchExp`, `Bulk_SaleExp`, `Bulk_Purchase`, `Bulk_PurchExp`, `Work_WorkExpense`, `Exp_Daily`, `Cap_Asset`, `Cap_Expense`, `Cap_Debit`, `Purch_Bulk_Purchase`, `Com_SupplierContact` (CASCADE) |
| `Com_Resources` | `Exp_Employee`, `Exp_EmpSalary`, `Exp_EmpOverTime`, `Exp_EmpPaid`, `Cap_Stake`, `Cap_StakePaid`, `Cap_StakeInvest`, `Cap_Deposit` |
| `Com_Status` | `Sale_Sale`, `Bulk_Sale` |
| `Work_Status`, `Work_Stage`, `Work_Category` | `Work_Work`, `Work_WorkSub` |
| `Prod_Product` | `Sale_SaleSub`, `Sale_PurchaseSub`, `Work_Product` |
| `Bulk_ProdProduct` | `Bulk_SaleSub`, `Bulk_PurchaseSub`, `Bulk_ProdOpenStockSub`, `Bulk_ProdCorrectionSub`, `Purch_Bulk_PurchaseSub` |

---

## Global Relationship Diagram

```mermaid
erDiagram
    %% Hubs
    Com_Main ||--|| Com_Main : "after_* (derived)"
    Com_MainCash ||--|| Com_MainCash : "after_* (derived)"

    %% Shared references
    Com_Customer ||--o{ Sale_Sale : "IDCustomer"
    Com_Customer ||--o{ Work_Work : "IDCustomer"
    Com_Customer ||--o{ Bulk_Sale : "IDCustomer"
    Com_Customer ||--o{ Cap_Income : "IDCustomer"
    Com_Supplier ||--o{ Sale_Purchase : "IDSupplier"
    Com_Supplier ||--o{ Bulk_Purchase : "IDSupplier"
    Com_Supplier ||--o{ Exp_Daily : "IDSupplier"
    Com_Supplier ||--o{ Cap_Asset : "IDSupplier"
    Com_Resources ||--o{ Exp_Employee : "IDResources"
    Com_Resources ||--o{ Cap_Stake : "IDResources"

    %% Work family
    Work_Work ||--o{ Work_WorkSub : "IDWork"
    Work_Work ||--o{ Work_WorkExpense : "IDWork"
    Work_Work ||--o{ Work_Payment : "IDWork"
    Work_Work ||--o{ Work_Product : "IDWork CASCADE"
    Work_WorkSub ||--o{ Work_Cash : "via Payment/Expense"
    Work_Payment ||--o{ Work_Cash : "IDWorkPayment CASCADE"
    Work_WorkExpense ||--o{ Work_ExpCash : "IDWorkExpense CASCADE"

    %% Sale family
    Sale_Sale ||--o{ Sale_SaleSub : "IDSale CASCADE"
    Sale_Sale ||--o{ Sale_SaleExp : "IDSale"
    Sale_Sale ||--o{ Sale_SalePayment : "IDSale"
    Sale_SalePayment ||--o{ Sale_SalePaymentCash : "IDSalePayment CASCADE"
    Sale_SaleExp ||--o{ Sale_SaleExpCash : "IDSaleExpense CASCADE"

    %% Bulk Sale family
    Bulk_Sale ||--o{ Bulk_SaleSub : "IDBSale CASCADE"
    Bulk_Sale ||--o{ Bulk_SaleExp : "IDBSale"
    Bulk_Sale ||--o{ Bulk_SalePayment : "IDBSale"
    Bulk_SalePayment ||--o{ Bulk_SalePaymentCash : "IDBSalePayment CASCADE"
    Bulk_SaleExp ||--o{ Bulk_SaleExpCash : "IDBSaleExpense CASCADE"

    %% Purchase family
    Sale_Purchase ||--o{ Sale_PurchaseSub : "IDPurchase"
    Sale_Purchase ||--o{ Sale_PurchExp : "IDPurchase"
    Sale_Purchase ||--o{ Sale_PurchPayment : "IDPurchase"
    Sale_PurchPayment ||--o{ Sale_PurchPaymentCash : "IDPurchPayment CASCADE"
    Sale_PurchExp ||--o{ Sale_PurchExpCash : "IDPurchExpense CASCADE"

    %% Bulk Purchase family
    Bulk_Purchase ||--o{ Bulk_PurchaseSub : "IDBPurchase"
    Bulk_Purchase ||--o{ Bulk_PurchExp : "IDBPurchase"
    Bulk_Purchase ||--o{ Bulk_PurchPayment : "IDBPurchase"
    Bulk_PurchPayment ||--o{ Bulk_PurchPaymentCash : "IDBPurchPayment CASCADE"
    Bulk_PurchExp ||--o{ Bulk_PurchExpCash : "IDBPurchExpense CASCADE"

    %% Hubs receive trigger deltas (not FKs)
    Work_Work }o--|| Com_Main : "triggers"
    Sale_Sale }o--|| Com_Main : "triggers"
    Bulk_Sale }o--|| Com_Main : "triggers"
    Sale_Purchase }o--|| Com_Main : "triggers"
    Bulk_Purchase }o--|| Com_Main : "triggers"
    Purch_Bulk_Purchase }o--|| Com_Main : "triggers"
    Exp_Daily }o--|| Com_Main : "triggers"
    Exp_Employee }o--|| Com_Main : "triggers"
    Prod_OpenStock }o--|| Com_Main : "triggers"
    Bulk_ProdOpenStock }o--|| Com_Main : "triggers"
    Cap_Asset }o--|| Com_Main : "triggers"
    Cap_Expense }o--|| Com_Main : "triggers"
    Cap_Deposit }o--|| Com_Main : "triggers"

    Sale_SalePayment }o--|| Com_MainCash : "triggers"
    Bulk_SalePayment }o--|| Com_MainCash : "triggers"
    Sale_PurchPayment }o--|| Com_MainCash : "triggers"
    Bulk_PurchPayment }o--|| Com_MainCash : "triggers"
    Work_Payment }o--|| Com_MainCash : "triggers"
    Exp_EmpPaid }o--|| Com_MainCash : "triggers"
```

---

## Foreign-Key Relationship Map (by domain)

### Work (11 tables, 12 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Work_Work` | `IDCustomer` | `Com_Customer` | — |
| `Work_Work` | `IDStatus` | `Work_Status` | — |
| `Work_Work` | `IDStage` | `Work_Stage` | — |
| `Work_WorkSub` | `IDWork` | `Work_Work` | — |
| `Work_WorkSub` | `IDCategory` | `Work_Category` | — |
| `Work_WorkExpense` | `IDWork` | `Work_Work` | — |
| `Work_WorkExpense` | `IDSupplier` | `Com_Supplier` | — |
| `Work_Product` | `IDWork` | `Work_Work` | CASCADE |
| `Work_Product` | `IDProduct` | `Prod_Product` | — |
| `Work_Payment` | `IDWork` | `Work_Work` | — |
| `Work_Cash` | `IDWorkPayment` | `Work_Payment` | CASCADE |
| `Work_ExpCash` | `IDWorkExpense` | `Work_WorkExpense` | CASCADE |

### Sale (6 tables, 8 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Sale_Sale` | `IDCustomer` | `Com_Customer` | — |
| `Sale_Sale` | `IDStatus` | `Com_Status` | — |
| `Sale_SaleSub` | `IDSale` | `Sale_Sale` | CASCADE |
| `Sale_SaleSub` | `IDProduct` | `Prod_Product` | — |
| `Sale_SaleExp` | `IDSale` | `Sale_Sale` | — |
| `Sale_SaleExp` | `IDSupplier` | `Com_Supplier` | — |
| `Sale_SalePayment` | `IDSale` | `Sale_Sale` | — |
| `Sale_SalePaymentCash` | `IDSalePayment` | `Sale_SalePayment` | CASCADE |
| `Sale_SaleExpCash` | `IDSaleExpense` | `Sale_SaleExp` | CASCADE |

### Bulk Sale (6 tables, 8 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Bulk_Sale` | `IDCustomer` | `Com_Customer` | — |
| `Bulk_Sale` | `IDStatus` | `Com_Status` | — |
| `Bulk_SaleSub` | `IDBSale` | `Bulk_Sale` | CASCADE |
| `Bulk_SaleSub` | `IDBProduct` | `Bulk_ProdProduct` | — |
| `Bulk_SaleExp` | `IDBSale` | `Bulk_Sale` | — |
| `Bulk_SaleExp` | `IDSupplier` | `Com_Supplier` | — |
| `Bulk_SalePayment` | `IDBSale` | `Bulk_Sale` | — |
| `Bulk_SalePaymentCash` | `IDBSalePayment` | `Bulk_SalePayment` | CASCADE |
| `Bulk_SaleExpCash` | `IDBSaleExpense` | `Bulk_SaleExp` | CASCADE |

### Sale_Purchase (6 tables, 8 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Sale_Purchase` | `IDSupplier` | `Com_Supplier` | — |
| `Sale_PurchaseSub` | `IDPurchase` | `Sale_Purchase` | — |
| `Sale_PurchaseSub` | `IDProduct` | `Prod_Product` | — |
| `Sale_PurchExp` | `IDPurchase` | `Sale_Purchase` | — |
| `Sale_PurchExp` | `IDSupplier` | `Com_Supplier` | — |
| `Sale_PurchPayment` | `IDPurchase` | `Sale_Purchase` | — |
| `Sale_PurchPaymentCash` | `IDPurchPayment` | `Sale_PurchPayment` | CASCADE |
| `Sale_PurchExpCash` | `IDPurchExpense` | `Sale_PurchExp` | CASCADE |

### Bulk_Purchase (6 tables, 8 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Bulk_Purchase` | `IDSupplier` | `Com_Supplier` | — |
| `Bulk_PurchaseSub` | `IDBPurchase` | `Bulk_Purchase` | — |
| `Bulk_PurchaseSub` | `IDBProduct` | `Bulk_ProdProduct` | — |
| `Bulk_PurchExp` | `IDBPurchase` | `Bulk_Purchase` | — |
| `Bulk_PurchExp` | `IDSupplier` | `Com_Supplier` | — |
| `Bulk_PurchPayment` | `IDBPurchase` | `Bulk_Purchase` | — |
| `Bulk_PurchPaymentCash` | `IDBPurchPayment` | `Bulk_PurchPayment` | CASCADE |
| `Bulk_PurchExpCash` | `IDBPurchExpense` | `Bulk_PurchExp` | CASCADE |

### Purch_Bulk (legacy, 4 tables, 4 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Purch_Bulk_Purchase` | `IDSupplier` | `Com_Supplier` | — |
| `Purch_Bulk_Cash` | `IDPurchase` | `Purch_Bulk_Purchase` | CASCADE |
| `Purch_Bulk_PurchaseSub` | `IDPurchase` | `Purch_Bulk_Purchase` | CASCADE |
| `Purch_Bulk_PurchaseSub` | `IDBProduct` | `Bulk_ProdProduct` | — |

### Expense / Employee (20 tables, 14 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Exp_Daily` | `IDCategory` | `Exp_DailyCategory` | — |
| `Exp_Daily` | `IDSupplier` | `Com_Supplier` | — |
| `Exp_DailySub` | `IDDaily` | `Exp_Daily` | CASCADE |
| `Exp_DailySub` | `IDDescriptionSub` | `Exp_DailyDescriptionSub` | — |
| `Exp_Monthly` | `IDCategory` | `Exp_MonthlyCategory` | — |
| `Exp_MonthlySub` | `IDMonthly` | `Exp_Monthly` | CASCADE |
| `Exp_MonthlySub` | `IDDescription` | `Exp_MonthlyDescription` | — |
| `Exp_Employee` | `IDResources` | `Com_Resources` | — |
| `Exp_EmpSalary` | `IDResources` | `Com_Resources` | — |
| `Exp_EmpOverTime` | `IDResources` | `Com_Resources` | — |
| `Exp_EmpPaid` | `IDResources` | `Com_Resources` | — |
| `Exp_Yearly` | `IDCategory` | `Exp_YearlyCategory` | — |
| `Exp_YearlySub` | `IDYearly` | `Exp_Yearly` | CASCADE |
| `Exp_YearlySub` | `IDDescription` | `Exp_YearlyDescription` | — |

### Product (15 tables, 14 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Prod_OpenStockCash` | `IDOpenStock` | `Prod_OpenStock` | CASCADE |
| `Prod_OpenStockSub` | `IDOpenStock` | `Prod_OpenStock` | CASCADE |
| `Prod_OrderSub` | `IDOrder` | `Prod_Order` | CASCADE |
| `Prod_DamageCash` | `IDDamage` | `Prod_Damage` | CASCADE |
| `Prod_DamageSub` | `IDDamage` | `Prod_Damage` | CASCADE |
| `Prod_CorrectionCash` | `IDCorrection` | `Prod_Correction` | CASCADE |
| `Prod_CorrectionSub` | `IDCorrection` | `Prod_Correction` | CASCADE |

*(`Prod_Category` → `Prod_Item` → `Prod_Product` → `Prod_Image` chain uses `IDItem`/`IDProduct`; `Prod_OpenStockSub`/`Prod_DamageSub`/`Prod_CorrectionSub` also reference `Prod_Product`.)*

### Bulk Product (10 tables, 10 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Bulk_ProdOpenStockCash` | `IDOpenStock` | `Bulk_ProdOpenStock` | CASCADE |
| `Bulk_ProdOpenStockSub` | `IDOpenStock` | `Bulk_ProdOpenStock` | CASCADE |
| `Bulk_ProdOpenStockSub` | `IDBProduct` | `Bulk_ProdProduct` | — |
| `Bulk_ProdCorrectionCash` | `IDCorrection` | `Bulk_ProdCorrection` | CASCADE |
| `Bulk_ProdCorrectionSub` | `IDCorrection` | `Bulk_ProdCorrection` | CASCADE |
| `Bulk_ProdCorrectionSub` | `IDBProduct` | `Bulk_ProdProduct` | — |

### Capital (32 tables, 38 FKs)

| Child | FK Column | Parent | On Delete |
|-------|-----------|--------|-----------|
| `Cap_Asset` | `IDCategory` | `Cap_AssetCategory` | — |
| `Cap_Asset` | `IDSupplier` | `Com_Supplier` | — |
| `Cap_AssetSub` | `IDAsset` | `Cap_Asset` | CASCADE |
| `Cap_AssetSub` | `IDDescriptionSub` | `Cap_AssetDescriptionSub` | — |
| `Cap_Expense` | `IDCategory` | `Cap_ExpenseCategory` | — |
| `Cap_Expense` | `IDSupplier` | `Com_Supplier` | — |
| `Cap_ExpenseSub` | `IDExpense` | `Cap_Expense` | CASCADE |
| `Cap_ExpenseSub` | `IDDescriptionSub` | `Cap_ExpenseDescriptionSub` | — |
| `Cap_Income` | `IDCategory` | `Cap_IncomeCategory` | — |
| `Cap_Income` | `IDCustomer` | `Com_Customer` | — |
| `Cap_IncomeSub` | `IDIncome` | `Cap_Income` | CASCADE |
| `Cap_IncomeSub` | `IDDescriptionSub` | `Cap_IncomeDescriptionSub` | — |
| `Cap_Stake` | `IDResources` | `Com_Resources` | — |
| `Cap_StakePaid` | `IDResources` | `Com_Resources` | — |
| `Cap_StakeInvest` | `IDResources` | `Com_Resources` | — |
| `Cap_Credit` | `IDCategory` | `Cap_CreditCategory` | — |
| `Cap_Credit` | `IDCustomer` | `Com_Customer` | — |
| `Cap_CreditIncome` | `IDCredit` | `Cap_Credit` | — |
| `Cap_CreditPayment` | `IDCredit` | `Cap_Credit` | — |
| `Cap_CreditPaymentCash` | `IDCreditPayment` | `Cap_CreditPayment` | CASCADE |
| `Cap_Debit` | `IDCategory` | `Cap_DebitCategory` | — |
| `Cap_Debit` | `IDSupplier` | `Com_Supplier` | — |
| `Cap_DebitExpense` | `IDDebit` | `Cap_Debit` | — |
| `Cap_DebitPayment` | `IDDebit` | `Cap_Debit` | — |
| `Cap_DebitPaymentCash` | `IDDebitPayment` | `Cap_DebitPayment` | CASCADE |
| `Cap_Deposit` | `IDResources` | `Com_Resources` | — |

---

## Trigger Relationship Map (source → target)

Every domain family follows the **Day → Cash → Log** pattern. The table below lists the trigger *targets* for each source table (one row per source table; `I/U/D` = insert/update/delete triggers).

### Rollup chains (sub → master → hub)

| Source table | Trigger targets |
|--------------|-----------------|
| `Work_WorkSub` | `Work_Work` (Amount/Discount/Vat/Cost/Exp/ExpPaid) |
| `Work_Product` | `Work_Work` (Prod_Amount) + `Prod_Product` (Work stock) |
| `Work_WorkExpense` | `Work_Work` (Exp/ExpPaid) + `Work_ExpCash` log + `Com_MainCash.Work_ExpPaid` |
| `Work_Payment` | `Work_Work` (Work_Paid/CashIN) + `Work_Cash` log + `Com_MainCash.Work_Cash` |
| `Work_Work` | `Com_Main` (Work_Work/Vat/Cost/Paid/Exp/ExpPaid) |
| `Sale_SaleSub` | `Sale_Sale` (Amount/Discount/Vat/Cost) |
| `Sale_SaleExp` | `Sale_Sale` (Exp/ExpPaid) + `Sale_SaleExpCash` + `Com_MainCash.Sale_ExpPaid` |
| `Sale_SalePayment` | `Sale_Sale` (Paid/CashIN) + `Sale_SalePaymentCash` + `Com_MainCash.Sale_Cash` |
| `Sale_Sale` | `Com_Main` (Sale_Sale/Cost/Vat/Paid/Exp/ExpPaid) |
| `Bulk_SaleSub` | `Bulk_Sale` (Amount/Discount/Vat/Cost) |
| `Bulk_SaleExp` | `Bulk_Sale` + `Bulk_SaleExpCash` + `Com_MainCash.Bulk_SaleExpPaid` |
| `Bulk_SalePayment` | `Bulk_Sale` + `Bulk_SalePaymentCash` + `Com_MainCash.Bulk_SaleCash` |
| `Bulk_Sale` | `Com_Main` (Bulk_Sale/Cost/Vat/Paid/Exp/ExpPaid) |
| `Sale_PurchaseSub` | `Sale_Purchase` (Amount/Discount/Vat/FOC/Debit) + `Prod_Product` (stock) |
| `Sale_PurchExp` | `Sale_Purchase` + `Sale_PurchExpCash` + `Com_MainCash.Sale_PurchaseExpPaid` |
| `Sale_PurchPayment` | `Sale_Purchase` (Paid/Debit) + `Sale_PurchPaymentCash` + `Com_MainCash.Sale_PurchasePaid` |
| `Sale_Purchase` | `Com_Main` (Sale_Purchase/FOC/Vat/Paid/Exp/ExpPaid) |
| `Bulk_PurchaseSub` | `Bulk_Purchase` (Amount/Discount/Vat/Debit) + `Bulk_ProdProduct` (stock) |
| `Bulk_PurchExp` | `Bulk_Purchase` + `Bulk_PurchExpCash` + `Com_MainCash.Bulk_PurchaseExpPaid` |
| `Bulk_PurchPayment` | `Bulk_Purchase` (Paid/Debit) + `Bulk_PurchPaymentCash` + `Com_MainCash.Bulk_PurchasePaid` |
| `Bulk_Purchase` | `Com_Main` (Bulk_Purchase/Vat/Paid) |
| `Purch_Bulk_PurchaseSub` | `Purch_Bulk_Purchase` + `Bulk_ProdProduct` |
| `Purch_Bulk_Cash` | `Com_MainCash.Bulk_PurchasePaid` |
| `Purch_Bulk_Purchase` | `Com_Main` (Bulk_Purchase/Vat/Paid) ⚠ |
| `Exp_DailySub` | `Exp_Daily` (Amount/VAmount/Total/Balance) |
| `Exp_Daily` | `Com_Main` (Exp_Daily/Vat/Paid) + `Com_MainCash.Exp_DailyPaid` + `Exp_DailyCash` |
| `Exp_MonthlySub` | `Exp_Monthly` + `Com_Main` + `Com_MainCash` + `Exp_MonthlyCash` |
| `Exp_YearlySub` | `Exp_Yearly` + `Com_Main` + `Com_MainCash` + `Exp_YearlyCash` |
| `Exp_Employee` | `Com_Main` (Emp_Producer/Director/Executor/Helper/Commission/Extra/Old_Balance) |
| `Exp_EmpSalary` | `Com_Main` (Emp_Salary) |
| `Exp_EmpOverTime` | `Com_Main` (Emp_OverTime) |
| `Exp_EmpPaid` | `Com_Main` (Emp_Paid) + `Com_MainCash.Emp_Paid` + `Exp_EmpCash` |
| `Cap_AssetSub` | `Cap_Asset` |
| `Cap_Asset` | `Com_Main` (Cap_Asset/Vat/Paid) + `Com_MainCash.Cap_AssetPaid` + `Cap_AssetCash` |
| `Cap_ExpenseSub` | `Cap_Expense` |
| `Cap_Expense` | `Com_Main` + `Com_MainCash.Cap_ExpensePaid` + `Cap_ExpenseCash` |
| `Cap_IncomeSub` | `Cap_Income` |
| `Cap_Income` | `Com_Main` + `Com_MainCash.Cap_IncomeCash` + `Cap_IncomeCash` |
| `Cap_Stake` | `Com_Main` (Stake_InvestorProfit/PartnerProfit/OwnerProfit) |
| `Cap_StakePaid` | `Com_Main` (Stake_Paid) + `Com_MainCash.Stake_Paid` + `Cap_StakePaidCash` |
| `Cap_StakeInvest` | `Com_Main` (Stake_Invest/Withdrawal) + `Com_MainCash` + `Cap_StakeInvestCash` |
| `Cap_CreditIncome` | `Cap_Credit` |
| `Cap_Credit` | `Com_Main` (Cap_Credit/CreditIncome/CreditPaid) |
| `Cap_CreditPayment` | `Cap_Credit` + `Com_MainCash.Cap_CreditCash` + `Cap_CreditPaymentCash` |
| `Cap_DebitExpense` | `Cap_Debit` |
| `Cap_Debit` | `Com_Main` (Cap_Debit/DebitExpense/DebitPaid) |
| `Cap_DebitPayment` | `Cap_Debit` + `Com_MainCash.Cap_DebitPaid` + `Cap_DebitPaymentCash` |
| `Cap_Deposit` | `Com_Main` (Cash_DepositIN/Out) + `Com_MainCash` + `Cap_DepositCash` |
| `Prod_OpenStock` | `Com_Main` + `Prod_OpenStockCash` |
| `Prod_OpenStockCash` | `Com_MainCash.Prod_OpenStockPaid` |
| `Prod_Damage` | `Com_Main` + `Prod_DamageCash` |
| `Prod_DamageCash` | `Com_MainCash.Prod_DamagePaid` |
| `Prod_Correction` | `Com_Main` + `Prod_CorrectionCash` |
| `Prod_CorrectionCash` | `Com_MainCash.Prod_CorrectionPaid` |
| `Bulk_ProdProduct` | `Bulk_ProdProduct` (self, generated `Stock`) |
| `Bulk_ProdOpenStock` | `Com_Main` + `Bulk_ProdOpenStockCash` |
| `Bulk_ProdOpenStockCash` | `Com_MainCash.Bulk_ProdOpenStockPaid` |
| `Bulk_ProdOpenStockSub` | `Bulk_ProdOpenStock` + `Bulk_ProdProduct` (stock) |
| `Bulk_ProdCorrection` | `Com_Main` + `Bulk_ProdCorrectionCash` |
| `Bulk_ProdCorrectionCash` | `Com_MainCash.Bulk_ProdCorrectionPaid` |
| `Bulk_ProdCorrectionSub` | `Bulk_ProdCorrection` + `Bulk_ProdProduct` (stock) |

### Self / derived triggers

| Source table | Trigger targets |
|--------------|-----------------|
| `Com_Main` | `Com_Main` (12 derived cols via `after_insert`/`after_update`) |
| `Com_MainCash` | `Com_MainCash` (6 derived cols via `after_insert`/`after_update`) |
| `Prod_Product` | `Prod_Product` (self, generated `Stock` column) |
| `Bulk_ProdProduct` | `Bulk_ProdProduct` (self, generated `Stock` column) |

> ⚠️ **Dangling triggers**: `Cap_Equity_after_insert/update/delete` reference the removed `Cap_Equity` table (and write `Com_Main.Cap_Equity`, a removed column). They are no-ops and should be cleaned up.

---

## End-to-End Relationship Example (Sale + Payment)

```mermaid
flowchart LR
    subgraph "Shared refs"
        C[Com_Customer]
        S[Com_Supplier]
        ST[Com_Status]
        P[Prod_Product]
    end
    subgraph "Sale family"
        Sale[Sale_Sale]
        Sub[Sale_SaleSub]
        Exp[Sale_SaleExp]
        ExpCash[Sale_SaleExpCash]
        Pay[Sale_SalePayment]
        PayCash[Sale_SalePaymentCash]
    end
    subgraph "Hubs"
        CM[Com_Main]
        CMC[Com_MainCash]
    end

    C -->|IDCustomer FK| Sale
    ST -->|IDStatus FK| Sale
    P -->|IDProduct FK| Sub
    Sale -->|IDSale FK CASCADE| Sub
    Sale -->|IDSale FK| Exp
    Sale -->|IDSale FK| Pay
    Exp -->|IDSaleExpense FK CASCADE| ExpCash
    Pay -->|IDSalePayment FK CASCADE| PayCash

    Sale -.->|Sale_Sale_On_* trigger| CM
    Exp -.->|Sale_SaleExp_On_* trigger| ExpCash
    Exp -.->|Sale_SaleExp_On_* trigger| CMC
    Pay -.->|Sale_SalePayment_On_* trigger| PayCash
    Pay -.->|Sale_SalePayment_On_* trigger| CMC
```

**Solid arrows** = foreign keys. **Dotted arrows** = trigger deltas (runtime edges).

---

## Anti-Patterns & Gotchas

| Issue | Detail |
|-------|--------|
| **Never drop/recreate a trigger-referenced table** | `Work_WorkSub`, `Bulk_SaleSub`, cash-log tables, and the hubs are referenced by many triggers. Dropping them breaks the FK/trigger graph. |
| **FK vs trigger duality** | Most sub→master relationships are **both** FK and trigger-rollup. The FK enforces integrity; the trigger rolls numeric deltas up. Deleting a parent cascades child rows *and* fires the child `On_delete` triggers to reverse the deltas. |
| **`Bulk_Purchase` vs `Purch_Bulk_*` double-count** | Both write `Com_Main.Bulk_Purchase/Vat/Paid` and `Com_MainCash.Bulk_PurchasePaid`. Never operate both against the same day simultaneously. |
| **Dangling Cap triggers** | `Cap_Equity_after_*` reference a removed table; `Cap_AssetSub_On_delete`/`Cap_Equity_*` target removed columns. No-ops, but clean them up. |
| **Pre-create hub rows** | Inbound triggers only `UPDATE` the hub. If no `Com_Main` (`IDDate`) / `Com_MainCash` (`IDPaid`) row exists, the delta is lost. App/seed must create the day row first. |
| **`CASCADE` only on cash/log children** | Only `*Cash`/`*ExpCash`/`*Sub` leaf tables use `ON DELETE CASCADE`. Master→Exp/Payment edges are plain FKs (deltas reversed by triggers, not by cascade). |

---

## File Sources

| File | Role |
|------|------|
| `apps/Administration/Base/BaseTables/*.sql` (13 files) | **Authoritative** — tables, FKs, triggers |
| `apps/api/migrations/0001_tables.sql` | Migration — identical table/FK/trigger definitions (CI applies) |
| `apps/api/migrations/0003_views_triggers.sql` | Views aggregating `Com_Main`/`Com_MainCash` |
| `apps/api/src/db/schema/<Domain>/` | Drizzle ORM schemas (FKs only, no triggers) |

---

## Related Docs

- [Global Relationship Diagram](./Global-Relationship-Diagram.md) — expandable ER diagrams (top-level + per-domain)
- [Project AGENTS.md](../../AGENTS.md) — full project knowledge base
