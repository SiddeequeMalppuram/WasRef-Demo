-- Migration 0003: Views (D1-compatible)
-- Regenerated from Base/BaseViews/
-- ====== Com_IDMain.sql ======
-- Create Com_IDMain view for Work Order IDD dropdown
-- Provides IDDate with extracted Year, Month, and WDay components

DROP VIEW IF EXISTS Com_IDMain;

CREATE VIEW Com_IDMain AS
SELECT 
  IDDate,
  CAST(SUBSTR(IDDate, 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(IDDate, 5, 2) AS INTEGER) AS Month,
  IDDate AS WDay,
  SUBSTR(IDDate, 7, 2) || '/' || SUBSTR(IDDate, 5, 2) || '/' || SUBSTR(IDDate, 3, 2) AS SDate
FROM Com_Main
WHERE IDDate <= strftime('%Y%m%d', 'now')
ORDER BY IDDate DESC;

-- ====== Com_Main_Year.sql ======
-- Com_Main Year-level aggregation
-- Aggregates all 67 numeric columns from Com_Main daily-summary table
-- by Year for the Total hierarchy feature.
-- D1 does not support GENERATED ALWAYS AS — use SUBSTR + CAST for date extraction.

CREATE VIEW IF NOT EXISTS Com_Main_Year AS
SELECT
  CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,

  -- Capital (21)
  SUM(COALESCE(Cap_Debit, 0))      AS Cap_Debit,
  SUM(COALESCE(Cap_DebitExpense, 0)) AS Cap_DebitExpense,
  SUM(COALESCE(Cap_DebitPaid, 0))  AS Cap_DebitPaid,
  SUM(COALESCE(Cap_Credit, 0))     AS Cap_Credit,
  SUM(COALESCE(Cap_CreditIncome, 0)) AS Cap_CreditIncome,
  SUM(COALESCE(Cap_CreditPaid, 0)) AS Cap_CreditPaid,
  SUM(COALESCE(Cap_Asset, 0))          AS Cap_Asset,
  SUM(COALESCE(Cap_AssetVat, 0))       AS Cap_AssetVat,
  SUM(COALESCE(Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(Cap_Expense, 0))        AS Cap_Expense,
  SUM(COALESCE(Cap_ExpenseVat, 0))     AS Cap_ExpenseVat,
  SUM(COALESCE(Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(Stake_Invest, 0))       AS Stake_Invest,
  SUM(COALESCE(Stake_InvestWithdrawal, 0)) AS Stake_InvestWithdrawal,
  SUM(COALESCE(Stake_InvestorProfit, 0)) AS Stake_InvestorProfit,
  SUM(COALESCE(Stake_PartnerProfit, 0)) AS Stake_PartnerProfit,
  SUM(COALESCE(Stake_OwnerProfit, 0))  AS Stake_OwnerProfit,
  SUM(COALESCE(Stake_Paid, 0))         AS Stake_Paid,
  SUM(COALESCE(Cap_Income, 0))         AS Cap_Income,
  SUM(COALESCE(Cap_IncomeVat, 0))      AS Cap_IncomeVat,
  SUM(COALESCE(Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(Cash_DepositIN, 0))     AS Cash_DepositIN,
  SUM(COALESCE(Cash_DepositOut, 0))    AS Cash_DepositOut,

  -- Expenses (13)
  SUM(COALESCE(Exp_Daily, 0))          AS Exp_Daily,
  SUM(COALESCE(Exp_DailyVat, 0))       AS Exp_DailyVat,
  SUM(COALESCE(Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(Emp_Salary, 0))         AS Emp_Salary,
  SUM(COALESCE(Emp_OverTime, 0))       AS Emp_OverTime,
  SUM(COALESCE(Emp_Old_Balance, 0))    AS Emp_Old_Balance,
  SUM(COALESCE(Emp_Extra, 0))          AS Emp_Extra,
  SUM(COALESCE(Emp_Producer, 0))       AS Emp_Producer,
  SUM(COALESCE(Emp_Director, 0))       AS Emp_Director,
  SUM(COALESCE(Emp_Executor, 0))       AS Emp_Executor,
  SUM(COALESCE(Emp_Helper, 0))         AS Emp_Helper,
  SUM(COALESCE(Emp_Commission, 0))     AS Emp_Commission,
  SUM(COALESCE(Emp_Paid, 0))           AS Emp_Paid,
  SUM(COALESCE(Exp_Monthly, 0))        AS Exp_Monthly,
  SUM(COALESCE(Exp_MonthlyVat, 0))     AS Exp_MonthlyVat,
  SUM(COALESCE(Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(Exp_Yearly, 0))         AS Exp_Yearly,
  SUM(COALESCE(Exp_YearlyVat, 0))      AS Exp_YearlyVat,
  SUM(COALESCE(Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (6)
  SUM(COALESCE(Prod_OpenStock, 0))     AS Prod_OpenStock,
  SUM(COALESCE(Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(Prod_Damage, 0))        AS Prod_Damage,
  SUM(COALESCE(Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(Prod_Correction, 0))    AS Prod_Correction,
  SUM(COALESCE(Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Sales (20)
  SUM(COALESCE(Sale_Sale, 0))          AS Sale_Sale,
  SUM(COALESCE(Sale_SalePaid, 0))      AS Sale_SalePaid,
  SUM(COALESCE(Sale_SaleVat, 0))       AS Sale_SaleVat,
  SUM(COALESCE(Sale_SaleCost, 0))      AS Sale_SaleCost,
  SUM(COALESCE(Sale_SaleExp, 0))       AS Sale_SaleExp,
  SUM(COALESCE(Sale_SaleExpPaid, 0))   AS Sale_SaleExpPaid,
  SUM(COALESCE(Sale_Purchase, 0))     AS Sale_Purchase,
  SUM(COALESCE(Sale_PurchasePaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(Sale_PurchaseVat, 0))  AS Sale_PurchaseVat,
  SUM(COALESCE(Sale_PurchaseFOC, 0))  AS Sale_PurchaseFOC,
  SUM(COALESCE(Sale_PurchaseExp, 0))  AS Sale_PurchaseExp,
  SUM(COALESCE(Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,
  SUM(COALESCE(Bulk_Purchase, 0))      AS Bulk_Purchase,
  SUM(COALESCE(Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,
  SUM(COALESCE(Bulk_PurchaseVat, 0))      AS Bulk_PurchaseVat,

  -- Prod Bulk (4)
  SUM(COALESCE(Bulk_ProdOpenStock, 0))     AS Bulk_ProdOpenStock,
  SUM(COALESCE(Bulk_ProdOpenStockPaid, 0)) AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(Bulk_ProdCorrection, 0))    AS Bulk_ProdCorrection,
  SUM(COALESCE(Bulk_ProdCorrectionPaid, 0)) AS Bulk_ProdCorrectionPaid,

  -- Work (7)
  SUM(COALESCE(Work_Work, 0))          AS Work_Work,
  SUM(COALESCE(Work_WorkPaid, 0))      AS Work_WorkPaid,
  SUM(COALESCE(Work_WorkVat, 0))       AS Work_WorkVat,
  SUM(COALESCE(Work_WorkExp, 0))       AS Work_WorkExp,
  SUM(COALESCE(Work_WorkExpPaid, 0))   AS Work_WorkExpPaid,
  SUM(COALESCE(Work_WorkCost, 0))      AS Work_WorkCost,

  -- Bulk (7)
  SUM(COALESCE(Bulk_Sale, 0))          AS Bulk_Sale,
  SUM(COALESCE(Bulk_SalePaid, 0))      AS Bulk_SalePaid,
  SUM(COALESCE(Bulk_SaleVat, 0))       AS Bulk_SaleVat,
  SUM(COALESCE(Bulk_SaleExp, 0))       AS Bulk_SaleExp,
  SUM(COALESCE(Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(Bulk_SaleCost, 0))      AS Bulk_SaleCost

FROM Com_Main
WHERE IDDate > 0
GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER)
ORDER BY Year DESC;

-- ====== Com_Main_Month.sql ======
-- Com_Main Month-level (Year+Month) aggregation
-- Aggregates all 67 numeric columns from Com_Main daily-summary table
-- by Year+Month for the Total hierarchy feature.

CREATE VIEW IF NOT EXISTS Com_Main_Month AS
SELECT
  CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,

  -- Capital (21)
  SUM(COALESCE(Cap_Debit, 0))      AS Cap_Debit,
  SUM(COALESCE(Cap_DebitExpense, 0)) AS Cap_DebitExpense,
  SUM(COALESCE(Cap_DebitPaid, 0))  AS Cap_DebitPaid,
  SUM(COALESCE(Cap_Credit, 0))     AS Cap_Credit,
  SUM(COALESCE(Cap_CreditIncome, 0)) AS Cap_CreditIncome,
  SUM(COALESCE(Cap_CreditPaid, 0)) AS Cap_CreditPaid,
  SUM(COALESCE(Cap_Asset, 0))          AS Cap_Asset,
  SUM(COALESCE(Cap_AssetVat, 0))       AS Cap_AssetVat,
  SUM(COALESCE(Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(Cap_Expense, 0))        AS Cap_Expense,
  SUM(COALESCE(Cap_ExpenseVat, 0))     AS Cap_ExpenseVat,
  SUM(COALESCE(Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(Stake_Invest, 0))       AS Stake_Invest,
  SUM(COALESCE(Stake_InvestWithdrawal, 0)) AS Stake_InvestWithdrawal,
  SUM(COALESCE(Stake_InvestorProfit, 0)) AS Stake_InvestorProfit,
  SUM(COALESCE(Stake_PartnerProfit, 0)) AS Stake_PartnerProfit,
  SUM(COALESCE(Stake_OwnerProfit, 0))  AS Stake_OwnerProfit,
  SUM(COALESCE(Stake_Paid, 0))         AS Stake_Paid,
  SUM(COALESCE(Cap_Income, 0))         AS Cap_Income,
  SUM(COALESCE(Cap_IncomeVat, 0))      AS Cap_IncomeVat,
  SUM(COALESCE(Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(Cash_DepositIN, 0))     AS Cash_DepositIN,
  SUM(COALESCE(Cash_DepositOut, 0))    AS Cash_DepositOut,

  -- Expenses (13)
  SUM(COALESCE(Exp_Daily, 0))          AS Exp_Daily,
  SUM(COALESCE(Exp_DailyVat, 0))       AS Exp_DailyVat,
  SUM(COALESCE(Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(Emp_Salary, 0))         AS Emp_Salary,
  SUM(COALESCE(Emp_OverTime, 0))       AS Emp_OverTime,
  SUM(COALESCE(Emp_Old_Balance, 0))    AS Emp_Old_Balance,
  SUM(COALESCE(Emp_Extra, 0))          AS Emp_Extra,
  SUM(COALESCE(Emp_Producer, 0))       AS Emp_Producer,
  SUM(COALESCE(Emp_Director, 0))       AS Emp_Director,
  SUM(COALESCE(Emp_Executor, 0))       AS Emp_Executor,
  SUM(COALESCE(Emp_Helper, 0))         AS Emp_Helper,
  SUM(COALESCE(Emp_Commission, 0))     AS Emp_Commission,
  SUM(COALESCE(Emp_Paid, 0))           AS Emp_Paid,
  SUM(COALESCE(Exp_Monthly, 0))        AS Exp_Monthly,
  SUM(COALESCE(Exp_MonthlyVat, 0))     AS Exp_MonthlyVat,
  SUM(COALESCE(Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(Exp_Yearly, 0))         AS Exp_Yearly,
  SUM(COALESCE(Exp_YearlyVat, 0))      AS Exp_YearlyVat,
  SUM(COALESCE(Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (6)
  SUM(COALESCE(Prod_OpenStock, 0))     AS Prod_OpenStock,
  SUM(COALESCE(Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(Prod_Damage, 0))        AS Prod_Damage,
  SUM(COALESCE(Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(Prod_Correction, 0))    AS Prod_Correction,
  SUM(COALESCE(Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Sales (20)
  SUM(COALESCE(Sale_Sale, 0))          AS Sale_Sale,
  SUM(COALESCE(Sale_SalePaid, 0))      AS Sale_SalePaid,
  SUM(COALESCE(Sale_SaleVat, 0))       AS Sale_SaleVat,
  SUM(COALESCE(Sale_SaleCost, 0))      AS Sale_SaleCost,
  SUM(COALESCE(Sale_SaleExp, 0))       AS Sale_SaleExp,
  SUM(COALESCE(Sale_SaleExpPaid, 0))   AS Sale_SaleExpPaid,
  SUM(COALESCE(Sale_Purchase, 0))      AS Sale_Purchase,
  SUM(COALESCE(Sale_PurchasePaid, 0))  AS Sale_PurchasePaid,
  SUM(COALESCE(Sale_PurchaseVat, 0))      AS Sale_PurchaseVat,
  SUM(COALESCE(Sale_PurchaseFOC, 0))      AS Sale_PurchaseFOC,
  SUM(COALESCE(Sale_PurchaseExp, 0))      AS Sale_PurchaseExp,
  SUM(COALESCE(Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,
  SUM(COALESCE(Bulk_Purchase, 0))      AS Bulk_Purchase,
  SUM(COALESCE(Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,
  SUM(COALESCE(Bulk_PurchaseVat, 0))      AS Bulk_PurchaseVat,

  -- Prod Bulk (4)
  SUM(COALESCE(Bulk_ProdOpenStock, 0))     AS Bulk_ProdOpenStock,
  SUM(COALESCE(Bulk_ProdOpenStockPaid, 0)) AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(Bulk_ProdCorrection, 0))    AS Bulk_ProdCorrection,
  SUM(COALESCE(Bulk_ProdCorrectionPaid, 0)) AS Bulk_ProdCorrectionPaid,

  -- Work (7)
  SUM(COALESCE(Work_Work, 0))          AS Work_Work,
  SUM(COALESCE(Work_WorkPaid, 0))      AS Work_WorkPaid,
  SUM(COALESCE(Work_WorkVat, 0))       AS Work_WorkVat,
  SUM(COALESCE(Work_WorkExp, 0))       AS Work_WorkExp,
  SUM(COALESCE(Work_WorkExpPaid, 0))   AS Work_WorkExpPaid,
  SUM(COALESCE(Work_WorkCost, 0))      AS Work_WorkCost,

  -- Bulk (7)
  SUM(COALESCE(Bulk_Sale, 0))          AS Bulk_Sale,
  SUM(COALESCE(Bulk_SalePaid, 0))      AS Bulk_SalePaid,
  SUM(COALESCE(Bulk_SaleVat, 0))       AS Bulk_SaleVat,
  SUM(COALESCE(Bulk_SaleExp, 0))       AS Bulk_SaleExp,
  SUM(COALESCE(Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(Bulk_SaleCost, 0))      AS Bulk_SaleCost

FROM Com_Main
WHERE IDDate > 0
GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER),
         CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER)
ORDER BY Year DESC, Month ASC;

-- ====== Com_Main_Year_Month.sql ======
-- Migration: Create Com_Main_Year and Com_Main_Month views
-- Aggregates all 67 numeric columns from Com_Main daily-summary table
-- by Year and by Year+Month respectively, for the Total hierarchy feature.
-- D1 does not support GENERATED ALWAYS AS — use SUBSTR + CAST for date extraction.

-- ── Com_Main_Year: Year-level aggregation ──────────────────────────

DROP VIEW IF EXISTS Com_Main_Year;

CREATE VIEW Com_Main_Year AS
SELECT
  CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,

  -- ── Capital (21) ──
  SUM(COALESCE(Cap_Debit, 0))      AS Cap_Debit,
  SUM(COALESCE(Cap_DebitExpense, 0)) AS Cap_DebitExpense,
  SUM(COALESCE(Cap_DebitPaid, 0))  AS Cap_DebitPaid,
  SUM(COALESCE(Cap_Credit, 0))     AS Cap_Credit,
  SUM(COALESCE(Cap_CreditIncome, 0)) AS Cap_CreditIncome,
  SUM(COALESCE(Cap_CreditPaid, 0)) AS Cap_CreditPaid,
  SUM(COALESCE(Cap_Asset, 0))          AS Cap_Asset,
  SUM(COALESCE(Cap_AssetVat, 0))       AS Cap_AssetVat,
  SUM(COALESCE(Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(Cap_Expense, 0))        AS Cap_Expense,
  SUM(COALESCE(Cap_ExpenseVat, 0))     AS Cap_ExpenseVat,
  SUM(COALESCE(Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(Stake_Invest, 0))       AS Stake_Invest,
  SUM(COALESCE(Stake_InvestWithdrawal, 0)) AS Stake_InvestWithdrawal,
  SUM(COALESCE(Stake_InvestorProfit, 0)) AS Stake_InvestorProfit,
  SUM(COALESCE(Stake_PartnerProfit, 0)) AS Stake_PartnerProfit,
  SUM(COALESCE(Stake_OwnerProfit, 0))  AS Stake_OwnerProfit,
  SUM(COALESCE(Stake_Paid, 0))         AS Stake_Paid,
  SUM(COALESCE(Cap_Income, 0))         AS Cap_Income,
  SUM(COALESCE(Cap_IncomeVat, 0))      AS Cap_IncomeVat,
  SUM(COALESCE(Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(Cash_DepositIN, 0))     AS Cash_DepositIN,
  SUM(COALESCE(Cash_DepositOut, 0))    AS Cash_DepositOut,

  -- ── Expenses (11) ──
  SUM(COALESCE(Exp_Daily, 0))          AS Exp_Daily,
  SUM(COALESCE(Exp_DailyVat, 0))       AS Exp_DailyVat,
  SUM(COALESCE(Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(Emp_Salary, 0))         AS Emp_Salary,
  SUM(COALESCE(Emp_OverTime, 0))       AS Emp_OverTime,
  SUM(COALESCE(Emp_Old_Balance, 0))    AS Emp_Old_Balance,
  SUM(COALESCE(Emp_Extra, 0))          AS Emp_Extra,
  SUM(COALESCE(Emp_Producer, 0))       AS Emp_Producer,
  SUM(COALESCE(Emp_Director, 0))       AS Emp_Director,
  SUM(COALESCE(Emp_Executor, 0))       AS Emp_Executor,
  SUM(COALESCE(Emp_Helper, 0))         AS Emp_Helper,
  SUM(COALESCE(Emp_Commission, 0))     AS Emp_Commission,
  SUM(COALESCE(Emp_Paid, 0))           AS Emp_Paid,
  SUM(COALESCE(Exp_Monthly, 0))        AS Exp_Monthly,
  SUM(COALESCE(Exp_MonthlyVat, 0))     AS Exp_MonthlyVat,
  SUM(COALESCE(Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(Exp_Yearly, 0))         AS Exp_Yearly,
  SUM(COALESCE(Exp_YearlyVat, 0))      AS Exp_YearlyVat,
  SUM(COALESCE(Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- ── Production (6) ──
  SUM(COALESCE(Prod_OpenStock, 0))     AS Prod_OpenStock,
  SUM(COALESCE(Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(Prod_Damage, 0))        AS Prod_Damage,
  SUM(COALESCE(Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(Prod_Correction, 0))    AS Prod_Correction,
  SUM(COALESCE(Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- ── Sales (20) ──
  SUM(COALESCE(Sale_Sale, 0))          AS Sale_Sale,
  SUM(COALESCE(Sale_SalePaid, 0))      AS Sale_SalePaid,
  SUM(COALESCE(Sale_SaleVat, 0))       AS Sale_SaleVat,
  SUM(COALESCE(Sale_SaleCost, 0))      AS Sale_SaleCost,
  SUM(COALESCE(Sale_SaleExp, 0))       AS Sale_SaleExp,
  SUM(COALESCE(Sale_SaleExpPaid, 0))   AS Sale_SaleExpPaid,
  SUM(COALESCE(Sale_Purchase, 0))     AS Sale_Purchase,
  SUM(COALESCE(Sale_PurchasePaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(Sale_PurchaseVat, 0))  AS Sale_PurchaseVat,
  SUM(COALESCE(Sale_PurchaseFOC, 0))  AS Sale_PurchaseFOC,
  SUM(COALESCE(Sale_PurchaseExp, 0))  AS Sale_PurchaseExp,
  SUM(COALESCE(Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,
  SUM(COALESCE(Bulk_Purchase, 0))      AS Bulk_Purchase,
  SUM(COALESCE(Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,
  SUM(COALESCE(Bulk_PurchaseVat, 0))      AS Bulk_PurchaseVat,

  -- ── Prod Bulk (4) ──
  SUM(COALESCE(Bulk_ProdOpenStock, 0))     AS Bulk_ProdOpenStock,
  SUM(COALESCE(Bulk_ProdOpenStockPaid, 0)) AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(Bulk_ProdCorrection, 0))    AS Bulk_ProdCorrection,
  SUM(COALESCE(Bulk_ProdCorrectionPaid, 0)) AS Bulk_ProdCorrectionPaid,

  -- ── Work (7) ──
  SUM(COALESCE(Work_Work, 0))          AS Work_Work,
  SUM(COALESCE(Work_WorkPaid, 0))      AS Work_WorkPaid,
  SUM(COALESCE(Work_WorkVat, 0))       AS Work_WorkVat,
  SUM(COALESCE(Work_WorkExp, 0))       AS Work_WorkExp,
  SUM(COALESCE(Work_WorkExpPaid, 0))   AS Work_WorkExpPaid,
  SUM(COALESCE(Work_WorkCost, 0))      AS Work_WorkCost,

  -- ── Bulk (7) ──
  SUM(COALESCE(Bulk_Sale, 0))          AS Bulk_Sale,
  SUM(COALESCE(Bulk_SalePaid, 0))      AS Bulk_SalePaid,
  SUM(COALESCE(Bulk_SaleVat, 0))       AS Bulk_SaleVat,
  SUM(COALESCE(Bulk_SaleExp, 0))       AS Bulk_SaleExp,
  SUM(COALESCE(Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(Bulk_SaleCost, 0))      AS Bulk_SaleCost

FROM Com_Main
WHERE IDDate > 0
GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER)
ORDER BY Year DESC;

-- ── Com_Main_Month: Year+Month-level aggregation ───────────────────

DROP VIEW IF EXISTS Com_Main_Month;

CREATE VIEW Com_Main_Month AS
SELECT
  CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,

  -- ── Capital (21) ──
  SUM(COALESCE(Cap_Debit, 0))      AS Cap_Debit,
  SUM(COALESCE(Cap_DebitExpense, 0)) AS Cap_DebitExpense,
  SUM(COALESCE(Cap_DebitPaid, 0))  AS Cap_DebitPaid,
  SUM(COALESCE(Cap_Credit, 0))     AS Cap_Credit,
  SUM(COALESCE(Cap_CreditIncome, 0)) AS Cap_CreditIncome,
  SUM(COALESCE(Cap_CreditPaid, 0)) AS Cap_CreditPaid,
  SUM(COALESCE(Cap_Asset, 0))          AS Cap_Asset,
  SUM(COALESCE(Cap_AssetVat, 0))       AS Cap_AssetVat,
  SUM(COALESCE(Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(Cap_Expense, 0))        AS Cap_Expense,
  SUM(COALESCE(Cap_ExpenseVat, 0))     AS Cap_ExpenseVat,
  SUM(COALESCE(Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(Stake_Invest, 0))       AS Stake_Invest,
  SUM(COALESCE(Stake_InvestWithdrawal, 0)) AS Stake_InvestWithdrawal,
  SUM(COALESCE(Stake_InvestorProfit, 0)) AS Stake_InvestorProfit,
  SUM(COALESCE(Stake_PartnerProfit, 0)) AS Stake_PartnerProfit,
  SUM(COALESCE(Stake_OwnerProfit, 0))  AS Stake_OwnerProfit,
  SUM(COALESCE(Stake_Paid, 0))         AS Stake_Paid,
  SUM(COALESCE(Cap_Income, 0))         AS Cap_Income,
  SUM(COALESCE(Cap_IncomeVat, 0))      AS Cap_IncomeVat,
  SUM(COALESCE(Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(Cash_DepositIN, 0))     AS Cash_DepositIN,
  SUM(COALESCE(Cash_DepositOut, 0))    AS Cash_DepositOut,

  -- ── Expenses (11) ──
  SUM(COALESCE(Exp_Daily, 0))          AS Exp_Daily,
  SUM(COALESCE(Exp_DailyVat, 0))       AS Exp_DailyVat,
  SUM(COALESCE(Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(Emp_Salary, 0))         AS Emp_Salary,
  SUM(COALESCE(Emp_OverTime, 0))       AS Emp_OverTime,
  SUM(COALESCE(Emp_Old_Balance, 0))    AS Emp_Old_Balance,
  SUM(COALESCE(Emp_Extra, 0))          AS Emp_Extra,
  SUM(COALESCE(Emp_Producer, 0))       AS Emp_Producer,
  SUM(COALESCE(Emp_Director, 0))       AS Emp_Director,
  SUM(COALESCE(Emp_Executor, 0))       AS Emp_Executor,
  SUM(COALESCE(Emp_Helper, 0))         AS Emp_Helper,
  SUM(COALESCE(Emp_Commission, 0))     AS Emp_Commission,
  SUM(COALESCE(Emp_Paid, 0))           AS Emp_Paid,
  SUM(COALESCE(Exp_Monthly, 0))        AS Exp_Monthly,
  SUM(COALESCE(Exp_MonthlyVat, 0))     AS Exp_MonthlyVat,
  SUM(COALESCE(Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(Exp_Yearly, 0))         AS Exp_Yearly,
  SUM(COALESCE(Exp_YearlyVat, 0))      AS Exp_YearlyVat,
  SUM(COALESCE(Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- ── Production (6) ──
  SUM(COALESCE(Prod_OpenStock, 0))     AS Prod_OpenStock,
  SUM(COALESCE(Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(Prod_Damage, 0))        AS Prod_Damage,
  SUM(COALESCE(Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(Prod_Correction, 0))    AS Prod_Correction,
  SUM(COALESCE(Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- ── Sales (20) ──
  SUM(COALESCE(Sale_Sale, 0))          AS Sale_Sale,
  SUM(COALESCE(Sale_SalePaid, 0))      AS Sale_SalePaid,
  SUM(COALESCE(Sale_SaleVat, 0))       AS Sale_SaleVat,
  SUM(COALESCE(Sale_SaleCost, 0))      AS Sale_SaleCost,
  SUM(COALESCE(Sale_SaleExp, 0))       AS Sale_SaleExp,
  SUM(COALESCE(Sale_SaleExpPaid, 0))   AS Sale_SaleExpPaid,
  SUM(COALESCE(Sale_Purchase, 0))      AS Sale_Purchase,
  SUM(COALESCE(Sale_PurchasePaid, 0))  AS Sale_PurchasePaid,
  SUM(COALESCE(Sale_PurchaseVat, 0))      AS Sale_PurchaseVat,
  SUM(COALESCE(Sale_PurchaseFOC, 0))      AS Sale_PurchaseFOC,
  SUM(COALESCE(Sale_PurchaseExp, 0))      AS Sale_PurchaseExp,
  SUM(COALESCE(Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,
  SUM(COALESCE(Bulk_Purchase, 0))      AS Bulk_Purchase,
  SUM(COALESCE(Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,
  SUM(COALESCE(Bulk_PurchaseVat, 0))      AS Bulk_PurchaseVat,

  -- ── Prod Bulk (4) ──
  SUM(COALESCE(Bulk_ProdOpenStock, 0))     AS Bulk_ProdOpenStock,
  SUM(COALESCE(Bulk_ProdOpenStockPaid, 0)) AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(Bulk_ProdCorrection, 0))    AS Bulk_ProdCorrection,
  SUM(COALESCE(Bulk_ProdCorrectionPaid, 0)) AS Bulk_ProdCorrectionPaid,

  -- ── Work (7) ──
  SUM(COALESCE(Work_Work, 0))          AS Work_Work,
  SUM(COALESCE(Work_WorkPaid, 0))      AS Work_WorkPaid,
  SUM(COALESCE(Work_WorkVat, 0))       AS Work_WorkVat,
  SUM(COALESCE(Work_WorkExp, 0))       AS Work_WorkExp,
  SUM(COALESCE(Work_WorkExpPaid, 0))   AS Work_WorkExpPaid,
  SUM(COALESCE(Work_WorkCost, 0))      AS Work_WorkCost,

  -- ── Bulk (7) ──
  SUM(COALESCE(Bulk_Sale, 0))          AS Bulk_Sale,
  SUM(COALESCE(Bulk_SalePaid, 0))      AS Bulk_SalePaid,
  SUM(COALESCE(Bulk_SaleVat, 0))       AS Bulk_SaleVat,
  SUM(COALESCE(Bulk_SaleExp, 0))       AS Bulk_SaleExp,
  SUM(COALESCE(Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(Bulk_SaleCost, 0))      AS Bulk_SaleCost

FROM Com_Main
WHERE IDDate > 0
GROUP BY CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER),
         CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER)
ORDER BY Year DESC, Month ASC;

-- ====== Com_MainCash_Year.sql ======
-- Com_MainCash Year-level aggregation
-- Used by Total_Cash feature for Year aggregation
--
-- Com_MainCash is keyed by (IDPaid, IDCashier) where IDPaid = Com_Main.IDDate.
-- Aggregates across ALL cashiers per date period.
--
-- Com_Main.IDDate drives the date hierarchy (all dates from Com_Main appear;
-- missing Com_MainCash rows contribute 0 via LEFT JOIN + COALESCE).
-- Derived columns (Work_Paid, Sale_Paid, Sale_PurchasePaid, Bulk_SalePaid)
-- are computed in SQL — D1/local DEFAULT 0 values are unreliable.

CREATE VIEW IF NOT EXISTS Com_MainCash_Year AS
SELECT
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,

  -- Capital (11 stored)
  SUM(COALESCE(mc.Cap_DebitPaid, 0))      AS Cap_DebitPaid,
  SUM(COALESCE(mc.Cap_CreditCash, 0))     AS Cap_CreditCash,
  SUM(COALESCE(mc.Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(mc.Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(mc.Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(mc.Stake_InvestCash, 0))   AS Stake_InvestCash,
  SUM(COALESCE(mc.Stake_InvestPaid, 0))       AS Stake_InvestPaid,
  SUM(COALESCE(mc.Stake_Paid, 0))         AS Stake_Paid,

  -- Expenses (5 stored)
  SUM(COALESCE(mc.Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(mc.Emp_Paid, 0))             AS Emp_Paid,
  SUM(COALESCE(mc.Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(mc.Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (3 stored)
  SUM(COALESCE(mc.Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(mc.Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(mc.Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Sales (4 stored)
  SUM(COALESCE(mc.Sale_Cash, 0))          AS Sale_Cash,
  SUM(COALESCE(mc.Sale_ExpPaid, 0))       AS Sale_ExpPaid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0))     AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,

  -- Work (2 stored)
  SUM(COALESCE(mc.Work_Cash, 0))          AS Work_Cash,
  SUM(COALESCE(mc.Work_ExpPaid, 0))       AS Work_ExpPaid,

  -- Bulk (3 stored)
  SUM(COALESCE(mc.Bulk_SaleCash, 0))      AS Bulk_SaleCash,
  SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(mc.Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,

  -- Extra (6 stored)
  SUM(COALESCE(mc.ExtraSale_Cash, 0))     AS ExtraSale_Cash,
  SUM(COALESCE(mc.ExtraSale_ExpPaid, 0))  AS ExtraSale_ExpPaid,
  SUM(COALESCE(mc.ExtraWork_Cash, 0))     AS ExtraWork_Cash,
  SUM(COALESCE(mc.ExtraWork_ExpPaid, 0))  AS ExtraWork_ExpPaid,
  SUM(COALESCE(mc.ExtraBulk_SaleCash, 0)) AS ExtraBulk_SaleCash,
  SUM(COALESCE(mc.ExtraBulk_SaleExpPaid, 0)) AS ExtraBulk_SaleExpPaid,

  -- Derived columns (computed in SQL)
  SUM(COALESCE(mc.Work_Cash, 0)) + SUM(COALESCE(mc.Work_ExpPaid, 0))          AS Work_Paid,
  SUM(COALESCE(mc.Sale_Cash, 0)) + SUM(COALESCE(mc.Sale_ExpPaid, 0))          AS Sale_Paid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0)) + SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Bulk_SaleCash, 0)) + SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))  AS Bulk_SalePaid
FROM Com_Main cm
LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
WHERE cm.IDDate > 0
GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER)
ORDER BY Year DESC;

-- ====== Com_MainCash_Month.sql ======
-- Com_MainCash Month-level (Year+Month) aggregation
-- Used by Total_Cash feature for Year/Month aggregation
--
-- Com_MainCash is keyed by (IDPaid, IDCashier) where IDPaid = Com_Main.IDDate.
-- Aggregates across ALL cashiers per date period.

CREATE VIEW IF NOT EXISTS Com_MainCash_Month AS
SELECT
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,

  -- Capital (11 stored)
  SUM(COALESCE(mc.Cap_DebitPaid, 0))      AS Cap_DebitPaid,
  SUM(COALESCE(mc.Cap_CreditCash, 0))     AS Cap_CreditCash,
  SUM(COALESCE(mc.Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(mc.Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(mc.Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(mc.Stake_InvestCash, 0))   AS Stake_InvestCash,
  SUM(COALESCE(mc.Stake_InvestPaid, 0))       AS Stake_InvestPaid,
  SUM(COALESCE(mc.Stake_Paid, 0))         AS Stake_Paid,

  -- Expenses (5 stored)
  SUM(COALESCE(mc.Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(mc.Emp_Paid, 0))             AS Emp_Paid,
  SUM(COALESCE(mc.Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(mc.Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (3 stored)
  SUM(COALESCE(mc.Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(mc.Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(mc.Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Product Bulk (2 stored)
  SUM(COALESCE(mc.Bulk_ProdOpenStockPaid, 0))   AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(mc.Bulk_ProdCorrectionPaid, 0))  AS Bulk_ProdCorrectionPaid,

  -- Sales (4 stored)
  SUM(COALESCE(mc.Sale_Cash, 0))          AS Sale_Cash,
  SUM(COALESCE(mc.Sale_ExpPaid, 0))       AS Sale_ExpPaid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0))     AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,

  -- Work (2 stored)
  SUM(COALESCE(mc.Work_Cash, 0))          AS Work_Cash,
  SUM(COALESCE(mc.Work_ExpPaid, 0))       AS Work_ExpPaid,

  -- Bulk (3 stored)
  SUM(COALESCE(mc.Bulk_SaleCash, 0))      AS Bulk_SaleCash,
  SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(mc.Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,

  -- Derived columns (computed in SQL)
  SUM(COALESCE(mc.Work_Cash, 0)) + SUM(COALESCE(mc.Work_ExpPaid, 0))          AS Work_Paid,
  SUM(COALESCE(mc.Sale_Cash, 0)) + SUM(COALESCE(mc.Sale_ExpPaid, 0))          AS Sale_Paid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0)) + SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Bulk_SaleCash, 0)) + SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))  AS Bulk_SalePaid
FROM Com_Main cm
LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
WHERE cm.IDDate > 0
GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER),
         CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER)
ORDER BY Year DESC, Month ASC;

-- ====== Com_MainCash_Year_Month.sql ======
-- Com_MainCash hierarchy aggregation views
-- Used by Total_Cash feature for Year/Month aggregation
--
-- Com_MainCash is keyed by (IDPaid, IDCashier) where IDPaid = Com_Main.IDDate.
-- Views aggregate across ALL cashiers per date period.
--
-- Com_Main.IDDate drives the date hierarchy (all dates from Com_Main appear;
-- missing Com_MainCash rows contribute 0 via LEFT JOIN + COALESCE).
-- Derived columns (Work_Paid, Sale_Paid, Sale_PurchasePaid, Bulk_SalePaid)
-- are computed in SQL — D1/local DEFAULT 0 values are unreliable.

-- ── Year-level aggregation ──────────────────────────────────────────────────────
CREATE VIEW IF NOT EXISTS Com_MainCash_Year AS
SELECT
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,

  -- Capital (11 stored)
  SUM(COALESCE(mc.Cap_DebitPaid, 0))      AS Cap_DebitPaid,
  SUM(COALESCE(mc.Cap_CreditCash, 0))     AS Cap_CreditCash,
  SUM(COALESCE(mc.Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(mc.Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(mc.Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(mc.Stake_InvestCash, 0))   AS Stake_InvestCash,
  SUM(COALESCE(mc.Stake_InvestPaid, 0))       AS Stake_InvestPaid,
  SUM(COALESCE(mc.Stake_Paid, 0))         AS Stake_Paid,

  -- Expenses (5 stored)
  SUM(COALESCE(mc.Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(mc.Emp_Paid, 0))             AS Emp_Paid,
  SUM(COALESCE(mc.Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(mc.Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (3 stored)
  SUM(COALESCE(mc.Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(mc.Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(mc.Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Product Bulk (2 stored)
  SUM(COALESCE(mc.Bulk_ProdOpenStockPaid, 0))   AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(mc.Bulk_ProdCorrectionPaid, 0))  AS Bulk_ProdCorrectionPaid,

  -- Sales (4 stored; 2 derived computed below)
  SUM(COALESCE(mc.Sale_Cash, 0))          AS Sale_Cash,
  SUM(COALESCE(mc.Sale_ExpPaid, 0))       AS Sale_ExpPaid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0))     AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,

  -- Work (2 stored; 1 derived computed below)
  SUM(COALESCE(mc.Work_Cash, 0))          AS Work_Cash,
  SUM(COALESCE(mc.Work_ExpPaid, 0))       AS Work_ExpPaid,

  -- Bulk (3 stored; 1 derived computed below)
  SUM(COALESCE(mc.Bulk_SaleCash, 0))      AS Bulk_SaleCash,
  SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(mc.Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,

  -- ── Derived columns (computed in SQL) ──
  SUM(COALESCE(mc.Work_Cash, 0)) + SUM(COALESCE(mc.Work_ExpPaid, 0))          AS Work_Paid,
  SUM(COALESCE(mc.Sale_Cash, 0)) + SUM(COALESCE(mc.Sale_ExpPaid, 0))          AS Sale_Paid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0)) + SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Bulk_SaleCash, 0)) + SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))  AS Bulk_SalePaid
FROM Com_Main cm
LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
WHERE cm.IDDate > 0
GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER)
ORDER BY Year DESC;

-- ── Month-level aggregation ────────────────────────────────────────────────────
CREATE VIEW IF NOT EXISTS Com_MainCash_Month AS
SELECT
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER) AS Month,

  -- Capital (11 stored)
  SUM(COALESCE(mc.Cap_DebitPaid, 0))      AS Cap_DebitPaid,
  SUM(COALESCE(mc.Cap_CreditCash, 0))     AS Cap_CreditCash,
  SUM(COALESCE(mc.Cap_AssetPaid, 0))      AS Cap_AssetPaid,
  SUM(COALESCE(mc.Cap_ExpensePaid, 0))    AS Cap_ExpensePaid,
  SUM(COALESCE(mc.Cap_IncomePaid, 0))     AS Cap_IncomePaid,
  SUM(COALESCE(mc.Stake_InvestCash, 0))   AS Stake_InvestCash,
  SUM(COALESCE(mc.Stake_InvestPaid, 0))       AS Stake_InvestPaid,
  SUM(COALESCE(mc.Stake_Paid, 0))         AS Stake_Paid,

  -- Expenses (5 stored)
  SUM(COALESCE(mc.Exp_DailyPaid, 0))      AS Exp_DailyPaid,
  SUM(COALESCE(mc.Emp_Paid, 0))             AS Emp_Paid,
  SUM(COALESCE(mc.Exp_MonthlyPaid, 0))    AS Exp_MonthlyPaid,
  SUM(COALESCE(mc.Exp_YearlyPaid, 0))     AS Exp_YearlyPaid,

  -- Production (3 stored)
  SUM(COALESCE(mc.Prod_OpenStockPaid, 0)) AS Prod_OpenStockPaid,
  SUM(COALESCE(mc.Prod_DamagePaid, 0))    AS Prod_DamagePaid,
  SUM(COALESCE(mc.Prod_CorrectionPaid, 0)) AS Prod_CorrectionPaid,

  -- Product Bulk (2 stored)
  SUM(COALESCE(mc.Bulk_ProdOpenStockPaid, 0))   AS Bulk_ProdOpenStockPaid,
  SUM(COALESCE(mc.Bulk_ProdCorrectionPaid, 0))  AS Bulk_ProdCorrectionPaid,

  -- Sales (4 stored; 2 derived computed below)
  SUM(COALESCE(mc.Sale_Cash, 0))          AS Sale_Cash,
  SUM(COALESCE(mc.Sale_ExpPaid, 0))       AS Sale_ExpPaid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0))     AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0))  AS Sale_PurchaseExpPaid,

  -- Work (2 stored; 1 derived computed below)
  SUM(COALESCE(mc.Work_Cash, 0))          AS Work_Cash,
  SUM(COALESCE(mc.Work_ExpPaid, 0))       AS Work_ExpPaid,

  -- Bulk (3 stored; 1 derived computed below)
  SUM(COALESCE(mc.Bulk_SaleCash, 0))      AS Bulk_SaleCash,
  SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))   AS Bulk_SaleExpPaid,
  SUM(COALESCE(mc.Bulk_PurchasePaid, 0))  AS Bulk_PurchasePaid,

  -- ── Derived columns (computed in SQL) ──
  SUM(COALESCE(mc.Work_Cash, 0)) + SUM(COALESCE(mc.Work_ExpPaid, 0))          AS Work_Paid,
  SUM(COALESCE(mc.Sale_Cash, 0)) + SUM(COALESCE(mc.Sale_ExpPaid, 0))          AS Sale_Paid,
  SUM(COALESCE(mc.Sale_PurchasePaid, 0)) + SUM(COALESCE(mc.Sale_PurchaseExpPaid, 0)) AS Sale_PurchasePaid,
  SUM(COALESCE(mc.Bulk_SaleCash, 0)) + SUM(COALESCE(mc.Bulk_SaleExpPaid, 0))  AS Bulk_SalePaid
FROM Com_Main cm
LEFT JOIN Com_MainCash mc ON mc.IDPaid = cm.IDDate
WHERE cm.IDDate > 0
GROUP BY CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 1, 4) AS INTEGER),
         CAST(SUBSTR(CAST(cm.IDDate AS TEXT), 5, 2) AS INTEGER)
ORDER BY Year DESC, Month ASC;

-- ====== Order_WorkActive.sql ======
DROP VIEW IF EXISTS Order_WorkActive;

CREATE VIEW Order_WorkActive AS
SELECT * FROM Work_Work
WHERE Finalized = 0;

-- ====== Prod_Margin.sql ======
-- Create Prod_Margin view
-- Provides product listing with margin rates for work order product lookup
-- Searchable by IDP, Barcode, Description
-- Displays IDP, Description, M_Rate, P_Rate, S_Rate

DROP VIEW IF EXISTS Prod_Margin;

CREATE VIEW Prod_Margin AS
SELECT
  Prod_Product.IDProduct AS IDProduct,
  Prod_Product.IDP AS IDP,
  Prod_Product.Barcode AS Barcode,
  RTRIM(Prod_Item.Cat_PartA || ' ' || IFNULL(Prod_Item.Cat_PartB || ' ', '') || IFNULL(Prod_Product.Company || ' ', '') || IFNULL(Prod_Product.Model, '')) AS Description,
  CAST(Prod_Product.M_Rate AS NUMERIC) AS M_Rate,
  CAST(Prod_Product.P_Rate AS NUMERIC) AS P_Rate,
  CAST(Prod_Product.S_Rate AS NUMERIC) AS S_Rate
FROM Prod_Item
INNER JOIN Prod_Product
  ON Prod_Item.IDItem = Prod_Product.IDItem;

-- ====== Prod_Products.sql ======
-- Create Prod_Products view
-- Provides comprehensive product listing with computed columns,
-- combined item + product details, and various concatenated descriptions

DROP VIEW IF EXISTS Prod_Products;

CREATE VIEW Prod_Products AS
SELECT
  Prod_Product.IDProduct AS IDProduct,
  Prod_Product.IDP AS IDP,
  Prod_Product.Barcode AS Barcode,
  Prod_Item.IDItem AS IDItem,
  Prod_Item.Cat_PartA,
  Prod_Item.Cat_PartB,
  Prod_Product.Company,
  Prod_Product.Model,
  Prod_Product.Unit AS Unit,
  CAST(Prod_Product.P_Rate AS NUMERIC) AS P_Rate,
  Prod_Product.S_Rate AS S_Rate,
  Prod_Product.Vat AS Vat,
  Prod_Product.B_Qty AS B_Qty,
  Prod_Product.BP_Rate AS BP_Rate,
  Prod_Product.BS_Rate AS BS_Rate,
  Prod_Product.R_Qty AS R_Qty,
  Prod_Product.RP_Rate AS RP_Rate,
  Prod_Product.RS_Rate AS RS_Rate,
  Prod_Product.W_Qty AS W_Qty,
  Prod_Product.WP_Rate AS WP_Rate,
  Prod_Product.WS_Rate AS WS_Rate,
  Prod_Product.Req_Qty AS Req_Qty,
  Prod_Product.Order_Box AS Order_Box,
  Prod_Product.Order_Unit AS Order_Unit,
  Prod_Product.Open_Stock AS Open_Stock,
  Prod_Product.Sale AS Sale,
  Prod_Product.Purchase AS Purchase,
  Prod_Product.Damage AS Damage,
  Prod_Product.Correction AS Correction,
  Prod_Product.Stock AS Stock,
  Prod_Product.Type AS Type,
  Prod_Product.Dis AS Dis,
  Prod_Product.Seasons AS Seasons,
  Prod_Item.IDCategory AS IDCategory,
  Prod_Product.IDSupplier AS IDSupplier,
  Prod_Product.Location AS Location,
  CAST(Prod_Product.P_Rate AS NUMERIC) * Prod_Product.Open_Stock AS AmoOpStock,
  CAST(Prod_Product.P_Rate AS NUMERIC) * Prod_Product.Damage AS AmoDamage,
  CAST(Prod_Product.P_Rate AS NUMERIC) * Prod_Product.Correction AS AmoCorrection,
  CAST(Prod_Product.P_Rate AS NUMERIC) * Prod_Product.Stock AS AmoStock,
  RTRIM(IFNULL(Prod_Product.Code, '') || '-' || IFNULL(Prod_Product.Model || ' ', '') || IFNULL(Prod_Product.Company, '')) AS ProCode,
  CAST((Prod_Product.P_Rate * 0.25 + Prod_Product.P_Rate) * 100 AS INTEGER) AS PRate,
  SUBSTR(Prod_Product.IDP, 1, 4) || CAST((Prod_Product.P_Rate * 0.25 + Prod_Product.P_Rate) * 100 AS INTEGER) AS IDPPRate,
  CAST((Prod_Product.RS_Rate * 0.25 + Prod_Product.RS_Rate) * 100 AS INTEGER) AS RRate,
  SUBSTR(Prod_Product.IDP, 1, 4) || CAST((Prod_Product.RS_Rate * 0.25 + Prod_Product.RS_Rate) * 100 AS INTEGER) AS IDPRRate,
  RTRIM(Prod_Item.Cat_PartA || IFNULL(' ' || Prod_Item.Cat_PartB, '')) AS Item_Name,
  RTRIM(SUBSTR(Prod_Item.IDItem, 1, 10) || ' ' || IFNULL(Prod_Product.Company || ' ', '') || IFNULL(Prod_Product.Model, '')) AS IDlItemCompanyModel,
  RTRIM(Prod_Item.Cat_PartA || ' ' || IFNULL(Prod_Item.Cat_PartB || ' ', '') || IFNULL(Prod_Product.Company || ' ', '') || IFNULL(Prod_Product.Model, '')) AS Description,
  RTRIM(IFNULL(Prod_Product.Model || ' ', '') || Prod_Item.Cat_PartA || ' ' || IFNULL(Prod_Item.Cat_PartB || ' ', '') || ' ' || IFNULL(Prod_Product.Company, '')) AS ModelItemCompany,
  RTRIM(Prod_Item.Cat_PartA || ' ' || IFNULL(Prod_Item.Cat_PartB || ' ', '') || IFNULL(Prod_Product.Model || ' ', '') || ' ' || IFNULL(Prod_Product.Company, '')) AS ItemModelCompany,
  RTRIM(IFNULL(Prod_Product.Company || ' ', '') || IFNULL(Prod_Product.Model, '')) AS CompanyModel,
  RTRIM(IFNULL(Prod_Product.Model || ' ', '') || IFNULL(Prod_Product.Company, '')) AS ModelCompany,
  Prod_Product.UpdateID AS UpdateID
FROM Prod_Item
INNER JOIN Prod_Product
  ON Prod_Item.IDItem = Prod_Product.IDItem;

-- ====== Work_Customer.sql ======
-- Create Work_Customer view for Work Order dropdown
-- Filters customers where Work = 1 and orders by CustomerName.
-- CustomerName is computed from FirstName/LastName because D1/SQLite may not
-- populate the generated CustomerName column.

DROP VIEW IF EXISTS Work_Customer;

CREATE VIEW Work_Customer AS
SELECT 
  IDCustomer,
  COALESCE(
    NULLIF(TRIM(CustomerName), ''),
    TRIM(COALESCE(FirstName, '') || ' ' || COALESCE(LastName, ''))
  ) AS CustomerName,
  Phone1,
  Phone2,
  City,
  Address,
  LocLatitude,
  LocLongitude,
  IDDirector
FROM Com_Customer
WHERE Work = 1
ORDER BY FirstName, LastName;

-- ====== Work_IDMainFinal.sql ======
-- Migration: Create Work_IDMainFinal view
-- Replaces Com_IDMain for Work_Main feature with additional financial fields
-- Provides IDDate with extracted Year, Month, and WDay components

DROP VIEW IF EXISTS Work_IDMainFinal;

CREATE VIEW Work_IDMainFinal AS
SELECT 
  IDDate,
  CAST(SUBSTR(IDDate, 1, 4) AS INTEGER) AS Year,
  CAST(SUBSTR(IDDate, 5, 2) AS INTEGER) AS Month,
  IDDate AS WDay,
  SUBSTR(IDDate, 7, 2) || '/' || SUBSTR(IDDate, 5, 2) || '/' || SUBSTR(IDDate, 3, 2) AS SDate,
  Work_Work, Work_WorkVat, Work_WorkPaid,
  Work_WorkExp, Work_WorkExpPaid, Work_WorkCost
FROM Com_Main
WHERE IDDate <= strftime('%Y%m%d', 'now')
ORDER BY IDDate DESC;

-- ====== Work_Order.sql ======
-- Migration: Work_Order view removed
-- Work_IDMainFinal view is now used instead of Work_Order
-- The Work_Order view has been dropped and replaced with Work_IDMainFinal

DROP VIEW IF EXISTS Work_Order;

-- ====== Sw_Dashboard.sql ======
DROP VIEW IF EXISTS Sw_Dashboard;

CREATE VIEW Sw_Dashboard AS
SELECT
  g.GroupName || ' (' || g.IDGroup || ') - ' || it.ItemLabel || ' (' || it.IDItem || ') - ' || sub.Sublabel || ' (' || sub.IDSub || ')' AS "Group - Item - SubItem",
  g.GroupOrder || ' - ' || it.ItemOrder || ' - ' || sub.SubOrder AS "Order",
  g.GroupHref AS "Group-Href",
  it.ItemHref AS "Item-Href",
  sub.SubHref AS "Sub-Href",
  it.ItemIcon AS "Item-Icon",
  sub.SubIcon AS "Sub-Icon",
  CASE
    WHEN sub.IDSub IS NOT NULL THEN 3
    WHEN it.IDItem  IS NOT NULL THEN 2
    ELSE 1
  END AS MenuLevel
FROM `sw_menu-group` g
LEFT JOIN `sw_menu-items` it ON it.group_ID = g.IDGroup
LEFT JOIN `sw_menu-items-sub` sub ON sub.ItemID = it.IDItem
ORDER BY g.GroupOrder, it.ItemOrder, sub.SubOrder;
