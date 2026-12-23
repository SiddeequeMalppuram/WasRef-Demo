-- Migration 0001: CREATE TABLE statements (D1-compatible)
-- Regenerated from Base/BaseTables/
-- ====== Sw.sql ======
-- ============================================
-- Switchboard Tables
-- ============================================

CREATE TABLE IF NOT EXISTS `sw_menu-group` (
  IDGroup integer PRIMARY KEY AUTOINCREMENT,
  GroupOrder integer NOT NULL DEFAULT 0,
  GroupName text NOT NULL,
  GroupHref text
);

CREATE TABLE IF NOT EXISTS `sw_menu-items` (
  IDItem integer PRIMARY KEY AUTOINCREMENT,
  group_ID integer NOT NULL,
  ItemOrder integer NOT NULL DEFAULT 0,
  ItemLabel text NOT NULL,
  ItemIcon text NOT NULL,
  ItemHref text,
  ItemBadge text,
  created_at text DEFAULT (datetime('now')),
  FOREIGN KEY (group_ID) REFERENCES `sw_menu-group`(IDGroup) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `sw_menu-items-sub` (
  IDSub integer PRIMARY KEY AUTOINCREMENT,
  ItemID integer NOT NULL,
  SubOrder integer NOT NULL DEFAULT 0,
  Sublabel text NOT NULL,
  Subicon text NOT NULL,
  Subhref text,
  Subbadge text,
  created_at text DEFAULT (datetime('now')),
  FOREIGN KEY (ItemID) REFERENCES `sw_menu-items`(IDItem) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS `Auth_User` (
  IDUser integer PRIMARY KEY AUTOINCREMENT,
  username text NOT NULL UNIQUE,
  password text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'user',
  IDLogin INTEGER NOT NULL DEFAULT 10,
  IDDate INTEGER DEFAULT 0,
  IDD INTEGER DEFAULT 0,
  IDPaid INTEGER DEFAULT 0,
  IDP INTEGER,
  IDProducer INTEGER NOT NULL DEFAULT 11,
  IDDirector INTEGER NOT NULL DEFAULT 10,
  IDCashier INTEGER NOT NULL DEFAULT 10,
  IDDepositor INTEGER,
  IDWork INTEGER DEFAULT 0,
  IDCustomerWork INTEGER DEFAULT 0,
  IDDSale INTEGER DEFAULT 0,
  MenuGroupID integer NOT NULL DEFAULT 1,
  created_at text DEFAULT (datetime('now')),
  updated_at text DEFAULT (datetime('now')),
  Lock INTEGER DEFAULT 0,
  IDBatch INTEGER DEFAULT 1 NOT NULL,
  CompanyName TEXT,
  TRN TEXT,
  Company_Address TEXT,
  IDPay INTEGER,
  PID INTEGER DEFAULT 0,
  IDDPurchase INTEGER DEFAULT 0,
  IDOpenStock INTEGER DEFAULT 0,
  IDCorrection INTEGER DEFAULT 0,
  IDDamage INTEGER DEFAULT 0,
  TValue INTEGER DEFAULT 0,
  SwitchIDMain INTEGER DEFAULT 0,
  Daily_DValue INTEGER DEFAULT 0,
  Asset_DValue INTEGER DEFAULT 0,
  Expense_DValue INTEGER DEFAULT 0,
  IDComSupplier INTEGER DEFAULT 0,
  IDSaleCustomer INTEGER DEFAULT 0,
  IDSaleSupplier INTEGER DEFAULT 0,
  IDProduct INTEGER DEFAULT 0,
  IDCategory INTEGER DEFAULT 0,
  IDItem INTEGER DEFAULT 0,
  Company TEXT,
  Model TEXT,
  Type TEXT,
  Code TEXT,
  Vat REAL DEFAULT 0,
  Tax INTEGER,
  FOC_Tax INTEGER,
  IN_Box INTEGER DEFAULT 1,
  RS_Qty INTEGER DEFAULT 1,
  WS_Qty INTEGER DEFAULT 1,
  IDOrder INTEGER DEFAULT 1,
  Order_Qty INTEGER DEFAULT 1,
  Req_Qty INTEGER DEFAULT 1,
  IDB01 INTEGER DEFAULT 0,
  IDB02 INTEGER DEFAULT 0,
  IDB03 INTEGER DEFAULT 0,
  IDCapAsset INTEGER DEFAULT 0,
  IDCapExpense INTEGER DEFAULT 0,
  IDCapEquity INTEGER DEFAULT 0,
  IDCapInvestor INTEGER DEFAULT 0,
  IDCapPartner INTEGER DEFAULT 0,
  IDCapDepositor INTEGER DEFAULT 0,
  IDExpDaily INTEGER DEFAULT 0,
  IDExpMonthly INTEGER DEFAULT 0,
  IDExpMonthlyPaid INTEGER DEFAULT 0,
  IDExpYearly INTEGER DEFAULT 0,
  IDSale INTEGER DEFAULT 0,
  IDSalePurchase INTEGER DEFAULT 0,
  IDWorkPurchase INTEGER DEFAULT 0,
  IDBulkSale INTEGER DEFAULT 0,
  IDDBulkPurchase INTEGER DEFAULT 0,
  IDTempSale INTEGER DEFAULT 0,
  XRate REAL DEFAULT 0,
  XFees REAL DEFAULT 0,
  PreIDD INTEGER DEFAULT 0,
  IDDFrom INTEGER DEFAULT 0,
  IDDTo INTEGER DEFAULT 0,
  Full_Back INTEGER DEFAULT 0,
  DIFF_Back INTEGER DEFAULT 0,
  LOG_Back INTEGER DEFAULT 0,
  Temp_Year TEXT,
  Temp_Quarter TEXT,
  Temp_Month TEXT,
  Temp_Date TEXT,
  CashSouObject TEXT,
  TotalSouObject TEXT
);

-- ====== Com.sql ======
-- ============================================
-- Com_Main Table � Daily financial summary
-- ============================================
-- D1-compatible version (no GENERATED ALWAYS AS).
-- The Date/SDate/Week/WDay/Month/MDay fields + hierarchy keys
-- IDWeek (YYYYMMW), IDQuarter (YYYYQ) are plain nullable columns populated by app logic.
-- ============================================
CREATE TABLE IF NOT EXISTS Com_Main (
    IDMain                         INTEGER    PRIMARY KEY AUTOINCREMENT,
    IDDate                         INTEGER    NOT NULL UNIQUE,
    IDWeek                         INTEGER,
    IDMonth                        INTEGER,
    IDDateF                        INTEGER,
    IDDateL                        INTEGER,
    IDQuarter                      INTEGER,
    IDYear                         INTEGER,
    Cap_Debit                      REAL       DEFAULT 0,
    Cap_DebitExpense               REAL       DEFAULT 0,
    Cap_DebitPaid                  REAL       DEFAULT 0,
    Cap_Credit                     REAL       DEFAULT 0,
    Cap_CreditIncome               REAL       DEFAULT 0,
    Cap_CreditPaid                 REAL       DEFAULT 0,
    Cap_Asset                      REAL       DEFAULT 0,
    Cap_AssetVat                   REAL       DEFAULT 0,
    Cap_AssetPaid                  REAL       DEFAULT 0,
    Cap_Expense                    REAL       DEFAULT 0,
    Cap_ExpenseVat                 REAL       DEFAULT 0,
    Cap_ExpensePaid                REAL       DEFAULT 0,
    Cap_Income                     REAL       DEFAULT 0,
    Cap_IncomeVat                  REAL       DEFAULT 0,
    Cap_IncomePaid                 REAL       DEFAULT 0,
    Stake_Invest                   REAL       DEFAULT 0,
    Stake_InvestWithdrawal         REAL       DEFAULT 0,
    Stake_InvestorProfit           REAL       DEFAULT 0,
    Stake_PartnerProfit            REAL       DEFAULT 0,
    Stake_OwnerProfit              REAL       DEFAULT 0,
    Stake_Paid                     REAL       DEFAULT 0,
    Cash_DepositIN                 REAL       DEFAULT 0,
    Cash_DepositOut                REAL       DEFAULT 0,
    Emp_Salary                     REAL       DEFAULT 0,
    Emp_OverTime                   REAL       DEFAULT 0,
    Emp_Old_Balance                REAL       DEFAULT 0,
    Emp_Extra                      REAL       DEFAULT 0,
    Emp_Producer                   REAL       DEFAULT 0,
    Emp_Director                   REAL       DEFAULT 0,
    Emp_Executor                   REAL       DEFAULT 0,
    Emp_Helper                     REAL       DEFAULT 0,
    Emp_Commission                 REAL       DEFAULT 0,
    Emp_Paid                       REAL       DEFAULT 0,
    Exp_Daily                      REAL       DEFAULT 0,
    Exp_DailyVat                   REAL       DEFAULT 0,
    Exp_DailyPaid                  REAL       DEFAULT 0,
    Exp_Monthly                    REAL       DEFAULT 0,
    Exp_MonthlyVat                 REAL       DEFAULT 0,
    Exp_MonthlyPaid                REAL       DEFAULT 0,
    Exp_Yearly                     REAL       DEFAULT 0,
    Exp_YearlyVat                  REAL       DEFAULT 0,
    Exp_YearlyPaid                 REAL       DEFAULT 0,
    Sale_Sale                      REAL       DEFAULT 0,
    Sale_SaleCost                  REAL       DEFAULT 0,
    Sale_SaleVat                   REAL       DEFAULT 0,
    Sale_SalePaid                  REAL       DEFAULT 0,
    Sale_SaleExp                   REAL       DEFAULT 0,
    Sale_SaleExpPaid               REAL       DEFAULT 0,
    Sale_Purchase                  REAL       DEFAULT 0,
    Sale_PurchaseFOC               REAL       DEFAULT 0,
    Sale_PurchaseVat               REAL       DEFAULT 0,
    Sale_PurchasePaid              REAL       DEFAULT 0,
    Sale_PurchaseExp               REAL       DEFAULT 0,
    Sale_PurchaseExpPaid           REAL       DEFAULT 0,
    Prod_OpenStock                 REAL       DEFAULT 0,
    Prod_OpenStockPaid             REAL       DEFAULT 0,
    Prod_Damage                    REAL       DEFAULT 0,
    Prod_DamagePaid                REAL       DEFAULT 0,
    Prod_Correction                REAL       DEFAULT 0,
    Prod_CorrectionPaid            REAL       DEFAULT 0,
    Work_Work                      REAL       DEFAULT 0,
    Work_WorkCost                  REAL       DEFAULT 0,
    Work_WorkVat                   REAL       DEFAULT 0,
    Work_WorkPaid                  REAL       DEFAULT 0,
    Work_WorkExp                   REAL       DEFAULT 0,
    Work_WorkExpPaid               REAL       DEFAULT 0,
    Bulk_Sale                      REAL       DEFAULT 0,
    Bulk_SaleCost                  REAL       DEFAULT 0,
    Bulk_SaleVat                   REAL       DEFAULT 0,
    Bulk_SalePaid                  REAL       DEFAULT 0,
    Bulk_SaleExp                   REAL       DEFAULT 0,
    Bulk_SaleExpPaid               REAL       DEFAULT 0,
    Bulk_Purchase                  REAL       DEFAULT 0,
    Bulk_PurchaseVat               REAL       DEFAULT 0,
    Bulk_PurchasePaid              REAL       DEFAULT 0,
    Bulk_ProdOpenStock             REAL       DEFAULT 0,
    Bulk_ProdOpenStockPaid         REAL       DEFAULT 0,
    Bulk_ProdCorrection            REAL       DEFAULT 0,
    Bulk_ProdCorrectionPaid        REAL       DEFAULT 0,
    Date                           TEXT,
    SDate                          TEXT,
    Week                           INTEGER,
    WDay                           TEXT,
    Month                          TEXT,
    MDay                           TEXT
);

-- -- Com_Main: IDMonth/IDYear auto-fill (derived from IDDate like views) --
CREATE UNIQUE INDEX IF NOT EXISTS idx_Com_Main_IDDate_uq ON Com_Main (IDDate);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDate    ON Com_Main (IDDate);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDWeek    ON Com_Main (IDWeek);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDMonth   ON Com_Main (IDMonth);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDQuarter ON Com_Main (IDQuarter);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDYear    ON Com_Main (IDYear);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDateF   ON Com_Main (IDDateF);
CREATE INDEX IF NOT EXISTS idx_Com_Main_IDDateL   ON Com_Main (IDDateL);

CREATE TRIGGER IF NOT EXISTS Com_Main_after_insert
AFTER INSERT ON Com_Main
BEGIN
    ------- Com_Main --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        IDWeek  = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        Date    = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4),
        SDate   = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 3, 2),
        Month   = SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4),
        MDay    = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2),
        Week    = ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2)) AS INTEGER) + 1) % 7) + 1,
        WDay    = CASE CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END
    WHERE IDMain = NEW.IDMain;
END;

CREATE TRIGGER IF NOT EXISTS Com_Main_after_update
AFTER UPDATE OF IDDate ON Com_Main
BEGIN
    ------- Com_Main --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        IDWeek  = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        Date    = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4),
        SDate   = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 3, 2),
        Month   = SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4),
        MDay    = SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2),
        Week    = ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2)) AS INTEGER) + 1) % 7) + 1,
        WDay    = CASE CAST(strftime('%w', SUBSTR(CAST(NEW.IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(NEW.IDDate AS TEXT), 7, 2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END
    WHERE IDMain = NEW.IDMain;
END;

-- ============================================
-- Com_MainCash Table � Daily cash transactions (1 row per IDPaid, hierarchy like Com_Main)
-- ============================================
CREATE TABLE IF NOT EXISTS Com_MainCash (
    IDMainCash                     INTEGER    PRIMARY KEY AUTOINCREMENT,
    IDPaid                         INTEGER    NOT NULL UNIQUE,
    IDWeek                         INTEGER,
    IDMonth                        INTEGER,
    IDDateF                        INTEGER,
    IDDateL                        INTEGER,
    IDQuarter                      INTEGER,
    IDYear                         INTEGER,
    Cap_DebitPaid                  REAL       DEFAULT 0,
    Cap_CreditCash                 REAL       DEFAULT 0,
    Cap_AssetPaid                  REAL       DEFAULT 0,
    Cap_ExpensePaid                REAL       DEFAULT 0,
    Cap_IncomeCash                 REAL       DEFAULT 0,
    Stake_InvestCash               REAL       DEFAULT 0,
    Stake_InvestPaid               REAL       DEFAULT 0,
    Stake_Paid                     REAL       DEFAULT 0,
    Cash_DepositCash               REAL       DEFAULT 0,
    Cash_DepositPaid               REAL       DEFAULT 0,
    Emp_Paid                       REAL       DEFAULT 0,
    Exp_DailyPaid                  REAL       DEFAULT 0,
    Exp_MonthlyPaid                REAL       DEFAULT 0,
    Exp_YearlyPaid                 REAL       DEFAULT 0,
    Sale_Cash                      REAL       DEFAULT 0,
    Sale_ExpPaid                   REAL       DEFAULT 0,
    Sale_PurchasePaid              REAL       DEFAULT 0,
    Sale_PurchaseExpPaid           REAL       DEFAULT 0,
    Prod_OpenStockPaid             REAL       DEFAULT 0,
    Prod_DamagePaid                REAL       DEFAULT 0,
    Prod_CorrectionPaid            REAL       DEFAULT 0,
    Work_Cash                      REAL       DEFAULT 0,
    Work_ExpPaid                   REAL       DEFAULT 0,
    Bulk_SaleCash                  REAL       DEFAULT 0,
    Bulk_SaleExpPaid               REAL       DEFAULT 0,
    Bulk_PurchasePaid              REAL       DEFAULT 0,
    Bulk_PurchaseExpPaid           REAL       DEFAULT 0,
    Bulk_ProdOpenStockPaid         REAL       DEFAULT 0,
    Bulk_ProdDamagePaid            REAL       DEFAULT 0,
    Bulk_ProdCorrectionPaid        REAL       DEFAULT 0
);

-- -- Com_MainCash: hierarchy derived from IDPaid --
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDPaid    ON Com_MainCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDWeek    ON Com_MainCash (IDWeek);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDMonth   ON Com_MainCash (IDMonth);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDDateF   ON Com_MainCash (IDDateF);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDDateL   ON Com_MainCash (IDDateL);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDQuarter ON Com_MainCash (IDQuarter);
CREATE INDEX IF NOT EXISTS idx_Com_MainCash_IDYear    ON Com_MainCash (IDYear);

CREATE TRIGGER IF NOT EXISTS Com_MainCash_after_insert
AFTER INSERT ON Com_MainCash
BEGIN
    ------- Com_MainCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET
        IDWeek  = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) AS INTEGER)
    WHERE IDMainCash = NEW.IDMainCash;
END;

CREATE TRIGGER IF NOT EXISTS Com_MainCash_after_update
AFTER UPDATE OF IDPaid ON Com_MainCash
BEGIN
    ------- Com_MainCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET
        IDWeek  = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
        IDMonth = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) AS INTEGER),
        IDDateF = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 6) || '01' AS INTEGER),
        IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
        IDQuarter = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
        IDYear  = CAST(SUBSTR(CAST(NEW.IDPaid AS TEXT), 1, 4) AS INTEGER)
    WHERE IDMainCash = NEW.IDMainCash;
END;

-- ============================================
-- Com_PrintBarcode Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_PrintBarcode` (
    IDPrint INTEGER PRIMARY KEY AUTOINCREMENT,
    IDP INTEGER,
    Qty INTEGER DEFAULT 1,
    IDB01 INTEGER DEFAULT 0,
    IDB02 INTEGER DEFAULT 0,
    IDB03 INTEGER DEFAULT 0
);

-- ============================================
-- Com_Resources Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_Resources` (
  IDResources integer PRIMARY KEY AUTOINCREMENT,
  ResourceName text NOT NULL DEFAULT '_',
  Phone1 text,
  Phone2 text,
  Address text,
  Country text,
  "IN" integer NOT NULL DEFAULT 0,
  Login integer NOT NULL DEFAULT 0,
  Password text,
  Show integer NOT NULL DEFAULT 1,
  Employee integer NOT NULL DEFAULT 0,
  salary real NOT NULL DEFAULT 0,
  allowance integer NOT NULL DEFAULT 0,
  bonus integer NOT NULL DEFAULT 0,
  AllowOverTime integer NOT NULL DEFAULT 0,
  OverTimeAmo integer NOT NULL DEFAULT 0,
  Yearly integer NOT NULL DEFAULT 0,
  Monthly integer NOT NULL DEFAULT 1,
  AllowPaid integer NOT NULL DEFAULT 1,
  AllowVisa integer NOT NULL DEFAULT 0,
  VisaAmo integer NOT NULL DEFAULT 0,
  Cashier integer NOT NULL DEFAULT 0,
  Depositor integer NOT NULL DEFAULT 0,
  Stakeholder integer NOT NULL DEFAULT 0,
  Investor integer NOT NULL DEFAULT 0,
  Owner integer NOT NULL DEFAULT 0,
  Ownership real NOT NULL DEFAULT 0,
  Partner integer NOT NULL DEFAULT 0,
  Partnership real NOT NULL DEFAULT 0,
  AllowCommission integer NOT NULL DEFAULT 0,
  Commission real NOT NULL DEFAULT 0,
  Producer integer NOT NULL DEFAULT 0,
  Director integer NOT NULL DEFAULT 0,
  Executor integer NOT NULL DEFAULT 0,
  Helper integer NOT NULL DEFAULT 0,
  UpdateID text NOT NULL DEFAULT '',
  Total real
);

-- ============================================
-- Com_CustomerGroup Lookup + Com_Customer Table
-- Google* columns link the customer to their Google Contact:
--   Google GivenName  = FirstName + LastName
--   Google FamilyName = '#' + IDCustomer
--   Google phones     = Phone1 + Phone2
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_CustomerGroup` (
  IDGroup INTEGER PRIMARY KEY AUTOINCREMENT,
  GroupName TEXT NOT NULL COLLATE NOCASE UNIQUE
);

CREATE TABLE IF NOT EXISTS `Com_Customer` (
  IDCustomer INTEGER PRIMARY KEY AUTOINCREMENT,
  IDGroup INTEGER NOT NULL DEFAULT 1,
  IDDirector INTEGER NOT NULL DEFAULT 10,
  Sale INTEGER NOT NULL DEFAULT 1,
  Work INTEGER NOT NULL DEFAULT 1,
  Parts INTEGER NOT NULL DEFAULT 1,
  Bulk INTEGER NOT NULL DEFAULT 1,
  Mark TEXT DEFAULT '2',
  FirstName TEXT NOT NULL,
  LastName TEXT,
  Address TEXT,
  Phone1 TEXT,
  Phone2 TEXT,
  City TEXT,
  Country TEXT,
  Email TEXT,
  HomePage TEXT,
  LocLatitude TEXT,
  LocLongitude TEXT,
  LocDescription TEXT,
  TRN TEXT,
  CustomerName TEXT,
  CreatedAt INTEGER DEFAULT (strftime('%s', 'now')),
  GoogleResourceName TEXT DEFAULT NULL,
  GoogleETag TEXT DEFAULT NULL,
  GoogleSyncedAt INTEGER DEFAULT 0,
  GoogleDirty INTEGER NOT NULL DEFAULT 1
);

-- ============================================
-- Com_CustomerMap Table — saved personal map landmarks
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_CustomerMap` (
  IDMap INTEGER PRIMARY KEY AUTOINCREMENT,
  MapName TEXT NOT NULL,
  Latitude TEXT NOT NULL,
  Longitude TEXT NOT NULL,
  CreatedAt INTEGER DEFAULT (strftime('%s', 'now')),
  UpdatedAt INTEGER DEFAULT (strftime('%s', 'now'))
);

-- ============================================
-- Com_CustomerContact Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_CustomerContact` (
  IDContact INTEGER PRIMARY KEY AUTOINCREMENT,
  IDCustomer INTEGER NOT NULL,
  ContactName TEXT NOT NULL,
  PhoneNumber TEXT,
  Position TEXT,
  FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer) ON DELETE CASCADE
);

-- ============================================
-- Com_CustomerImportSession Table
-- Short-lived OAuth hand-off for the Google Contacts import.
-- One row per "Import from Google" attempt; deleted once the import finishes.
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_CustomerImportSession` (
  State TEXT PRIMARY KEY,
  IDLogin INTEGER NOT NULL DEFAULT 0,
  Status TEXT NOT NULL DEFAULT 'pending',
  AccessToken TEXT,
  ErrorMessage TEXT,
  ExpiresAt INTEGER NOT NULL,
  CreatedAt INTEGER DEFAULT (strftime('%s', 'now'))
);

CREATE INDEX IF NOT EXISTS `idx_Com_CustomerImportSession_ExpiresAt`
  ON `Com_CustomerImportSession` (ExpiresAt);

-- ============================================
-- Com_Supplier Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_Supplier` (
  IDSupplier integer PRIMARY KEY AUTOINCREMENT,
  IDDirector integer NOT NULL DEFAULT 10,
  Sale integer NOT NULL DEFAULT 1,
  Work integer NOT NULL DEFAULT 1,
  Parts integer NOT NULL DEFAULT 1,
  Bulk integer NOT NULL DEFAULT 1,
  Mark TEXT DEFAULT '2',
  FirstName text NOT NULL,
  LastName text,
  Address text,
  Phone1 text,
  Phone2 text,
  Fax text,
  City text,
  Country text,
  Email text,
  HomePage text,
  LocLatitude text,
  LocLongitude text,
  LocDescription text,
  TRN text,
  UpdateID text NOT NULL,
  SupplierName text
);

-- ============================================
-- Com_SupplierContact Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_SupplierContact` (
  IDContact INTEGER PRIMARY KEY AUTOINCREMENT,
  IDSupplier INTEGER NOT NULL,
  ContactName TEXT NOT NULL,
  PhoneNumber TEXT,
  Position TEXT,
  FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier(IDSupplier) ON DELETE CASCADE
);

-- ============================================
-- Com_Value Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Com_Value` (
    IDUser INTEGER NOT NULL PRIMARY KEY,
    User TEXT,
    Lock INTEGER DEFAULT 0,
    IDLogin INTEGER DEFAULT 0,
    IDBatch INTEGER DEFAULT 1 NOT NULL,
    CompanyName TEXT,
    TRN TEXT,
    Company_Address TEXT,
    IDDate INTEGER DEFAULT 0,
    IDD INTEGER DEFAULT 0,
    IDPaid INTEGER DEFAULT 0,
    IDPay INTEGER,
    IDP INTEGER,
    PID INTEGER DEFAULT 0,
    IDCashier INTEGER DEFAULT 0,
    IDC INTEGER,
    IDResources INTEGER DEFAULT 0,
    IDDSale INTEGER DEFAULT 0,
    IDDPurchase INTEGER DEFAULT 0,
    IDOpenStock INTEGER DEFAULT 0,
    IDCorrection INTEGER DEFAULT 0,
    IDDamage INTEGER DEFAULT 0,
    TValue INTEGER DEFAULT 0,
    SwitchIDMain INTEGER DEFAULT 0,
    Daily_DValue INTEGER DEFAULT 0,
    Asset_DValue INTEGER DEFAULT 0,
    Expense_DValue INTEGER DEFAULT 0,
    IDComCustomer INTEGER DEFAULT 0,
    IDComSupplier INTEGER DEFAULT 0,
    IDSaleCustomer INTEGER DEFAULT 0,
    IDSaleSupplier INTEGER DEFAULT 0,
    IDProduct INTEGER DEFAULT 0,
    IDCategory INTEGER DEFAULT 0,
    IDItem INTEGER DEFAULT 0,
    Company TEXT,
    Model TEXT,
    Type TEXT,
    Code TEXT,
    Vat REAL DEFAULT 0,
    Tax INTEGER,
    FOC_Tax INTEGER,
    IN_Box INTEGER DEFAULT 1,
    RS_Qty INTEGER DEFAULT 1,
    WS_Qty INTEGER DEFAULT 1,
    IDOrder INTEGER DEFAULT 1,
    Order_Qty INTEGER DEFAULT 1,
    Req_Qty INTEGER DEFAULT 1,
    IDB01 INTEGER DEFAULT 0,
    IDB02 INTEGER DEFAULT 0,
    IDB03 INTEGER DEFAULT 0,
    IDCapAsset INTEGER DEFAULT 0,
    IDCapExpense INTEGER DEFAULT 0,
    IDCapEquity INTEGER DEFAULT 0,
    IDCapInvestor INTEGER DEFAULT 0,
    IDCapPartner INTEGER DEFAULT 0,
    IDCapDepositor INTEGER DEFAULT 0,
    IDExpDaily INTEGER DEFAULT 0,
    IDExpMonthly INTEGER DEFAULT 0,
    IDExpMonthlyPaid INTEGER DEFAULT 0,
    IDExpYearly INTEGER DEFAULT 0,
    IDSale INTEGER DEFAULT 0,
    IDSalePurchase INTEGER DEFAULT 0,
    IDWork INTEGER DEFAULT 0,
    IDWorkPurchase INTEGER DEFAULT 0,
    IDBulkSale INTEGER DEFAULT 0,
    IDDBulkPurchase INTEGER DEFAULT 0,
    IDTempSale INTEGER DEFAULT 0,
    XRate REAL DEFAULT 0,
    XFees REAL DEFAULT 0,
    PreIDD INTEGER DEFAULT 0,
    IDDFrom INTEGER DEFAULT 0,
    IDDTo INTEGER DEFAULT 0,
    Full_Back INTEGER DEFAULT 0,
    DIFF_Back INTEGER DEFAULT 0,
    LOG_Back INTEGER DEFAULT 0,
    Temp_Year TEXT,
    Temp_Quarter TEXT,
    Temp_Month TEXT,
    Temp_Date TEXT,
    CashSouObject TEXT,
    TotalSouObject TEXT
);

-- ====== Cap.sql ======
-- ============================================
-- Cap Tables � D1-compatible
-- ============================================

-- ============================================
-- Cap Lookup Tables
-- ============================================
CREATE TABLE IF NOT EXISTS `Cap_AssetCategory` (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS `Cap_AssetDescriptionSub` (
    IDDescriptionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    DescriptionSub   TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS `Cap_ExpenseCategory` (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS `Cap_ExpenseDescriptionSub` (
    IDDescriptionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    DescriptionSub   TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS `Cap_IncomeCategory` (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS `Cap_IncomeDescriptionSub` (
    IDDescriptionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    DescriptionSub   TEXT    NOT NULL
);

-- ============================================
-- Cap Transaction Tables
-- ============================================

CREATE TABLE IF NOT EXISTS Cap_Asset (
    IDAsset       INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory    INTEGER DEFAULT NULL,
    IDD           INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDBatch       INTEGER NOT NULL DEFAULT 1,
    IDCashier     INTEGER NOT NULL,
    IDSupplier    INTEGER NOT NULL,
    Bill_No       TEXT    DEFAULT NULL,
    VAT           REAL    DEFAULT 0.0,
    Amount        REAL    DEFAULT 0.0,
    VAmount       REAL    DEFAULT 0.0,
    Discount      REAL    DEFAULT 0.0,
    Total         REAL    DEFAULT 0.0,
    Paid          REAL    DEFAULT 0.0,
    Balance       REAL    DEFAULT 0.0,
    Finalized     INTEGER DEFAULT 0,
    FOREIGN KEY (IDCategory) REFERENCES Cap_AssetCategory (IDCategory),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Cap_AssetSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_AssetSub (
    IDAssetSub       INTEGER PRIMARY KEY AUTOINCREMENT,
    IDAsset          INTEGER NOT NULL,
    IDDescriptionSub INTEGER NOT NULL,
    Qty              INTEGER DEFAULT 1,
    Rate             REAL    DEFAULT 0.0,
    AmountSub        REAL    DEFAULT 0.0,
    VatSub           REAL    DEFAULT 0.0,
    VAmountSub       REAL    DEFAULT 0.0,
    FOREIGN KEY (IDAsset) REFERENCES Cap_Asset (IDAsset) ON DELETE CASCADE,
    FOREIGN KEY (IDDescriptionSub) REFERENCES Cap_AssetDescriptionSub (IDDescriptionSub)
);

-- ============================================
-- Cap_AssetCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_AssetCash (
    IDAssetCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDAsset     INTEGER NOT NULL,
    IDD         INTEGER NOT NULL,
    IDUpdate    INTEGER NOT NULL,
    IDPaid      INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    AssetPaid   REAL    DEFAULT 0.0
);

-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Cap_Asset_IDCategory       ON Cap_Asset (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Cap_Asset_IDD              ON Cap_Asset (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Asset_IDSupplier       ON Cap_Asset (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Cap_AssetSub_IDAsset       ON Cap_AssetSub (IDAsset);
CREATE INDEX IF NOT EXISTS idx_Cap_AssetSub_IDDescriptionSub ON Cap_AssetSub (IDDescriptionSub);
CREATE INDEX IF NOT EXISTS idx_Cap_AssetCash_IDAsset      ON Cap_AssetCash (IDAsset);
CREATE INDEX IF NOT EXISTS idx_Cap_AssetCash_IDCashier    ON Cap_AssetCash (IDCashier);

CREATE TABLE IF NOT EXISTS Cap_Expense (
    IDExpense     INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory    INTEGER DEFAULT NULL,
    IDD           INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDBatch       INTEGER NOT NULL DEFAULT 1,
    IDCashier     INTEGER NOT NULL,
    IDSupplier    INTEGER NOT NULL,
    Bill_No       TEXT    DEFAULT NULL,
    VAT           REAL    DEFAULT 0.0,
    Amount        REAL    DEFAULT 0.0,
    VAmount       REAL    DEFAULT 0.0,
    Discount      REAL    DEFAULT 0.0,
    Total         REAL    DEFAULT 0.0,
    Paid          REAL    DEFAULT 0.0,
    Balance       REAL    DEFAULT 0.0,
    Finalized     INTEGER DEFAULT 0,
    FOREIGN KEY (IDCategory) REFERENCES Cap_ExpenseCategory (IDCategory),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Cap_ExpenseSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_ExpenseSub (
    IDExpenseSub     INTEGER PRIMARY KEY AUTOINCREMENT,
    IDExpense        INTEGER NOT NULL,
    IDDescriptionSub INTEGER NOT NULL,
    Qty              INTEGER DEFAULT 1,
    Rate             REAL    DEFAULT 0.0,
    AmountSub        REAL    DEFAULT 0.0,
    VatSub           REAL    DEFAULT 0.0,
    VAmountSub       REAL    DEFAULT 0.0,
    FOREIGN KEY (IDExpense) REFERENCES Cap_Expense (IDExpense) ON DELETE CASCADE,
    FOREIGN KEY (IDDescriptionSub) REFERENCES Cap_ExpenseDescriptionSub (IDDescriptionSub)
);

-- ============================================
-- Cap_ExpenseCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_ExpenseCash (
    IDExpenseCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDExpense     INTEGER NOT NULL,
    IDD           INTEGER NOT NULL,
    IDUpdate      INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDCashier     INTEGER NOT NULL,
    ExpensePaid   REAL    DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS Cap_Income (
    IDIncome      INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory    INTEGER DEFAULT NULL,
    IDD           INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDBatch       INTEGER NOT NULL DEFAULT 1,
    IDCashier     INTEGER NOT NULL,
    IDCustomer    INTEGER NOT NULL,
    Bill_No       TEXT    DEFAULT NULL,
    VAT           REAL    DEFAULT 0.0,
    Amount        REAL    DEFAULT 0.0,
    VAmount       REAL    DEFAULT 0.0,
    Discount      REAL    DEFAULT 0.0,
    Total         REAL    DEFAULT 0.0,
    Paid          REAL    DEFAULT 0.0,
    Balance       REAL    DEFAULT 0.0,
    Finalized     INTEGER DEFAULT 0,
    FOREIGN KEY (IDCategory) REFERENCES Cap_IncomeCategory (IDCategory),
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer)
);

CREATE TABLE IF NOT EXISTS Cap_IncomeSub (
    IDIncomeSub      INTEGER PRIMARY KEY AUTOINCREMENT,
    IDIncome         INTEGER NOT NULL,
    IDDescriptionSub INTEGER NOT NULL,
    Qty              INTEGER DEFAULT 1,
    Rate             REAL    DEFAULT 0.0,
    AmountSub        REAL    DEFAULT 0.0,
    VatSub           REAL    DEFAULT 0.0,
    VAmountSub       REAL    DEFAULT 0.0,
    FOREIGN KEY (IDIncome) REFERENCES Cap_Income (IDIncome) ON DELETE CASCADE,
    FOREIGN KEY (IDDescriptionSub) REFERENCES Cap_IncomeDescriptionSub (IDDescriptionSub)
);

CREATE TABLE IF NOT EXISTS Cap_IncomeCash (
    IDIncomeCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDIncome     INTEGER NOT NULL,
    IDD          INTEGER NOT NULL,
    IDUpdate     INTEGER NOT NULL,
    IDPaid       INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    IncomePaid   REAL    DEFAULT 0.0
);

CREATE INDEX IF NOT EXISTS idx_Cap_Expense_IDCategory       ON Cap_Expense (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Cap_Expense_IDD              ON Cap_Expense (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Expense_IDSupplier       ON Cap_Expense (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Cap_ExpenseSub_IDExpense       ON Cap_ExpenseSub (IDExpense);
CREATE INDEX IF NOT EXISTS idx_Cap_ExpenseSub_IDDescriptionSub ON Cap_ExpenseSub (IDDescriptionSub);
CREATE INDEX IF NOT EXISTS idx_Cap_ExpenseCash_IDExpense      ON Cap_ExpenseCash (IDExpense);
CREATE INDEX IF NOT EXISTS idx_Cap_ExpenseCash_IDCashier    ON Cap_ExpenseCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Cap_Income_IDCategory       ON Cap_Income (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Cap_Income_IDD              ON Cap_Income (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Income_IDCustomer       ON Cap_Income (IDCustomer);
CREATE INDEX IF NOT EXISTS idx_Cap_IncomeSub_IDIncome       ON Cap_IncomeSub (IDIncome);
CREATE INDEX IF NOT EXISTS idx_Cap_IncomeSub_IDDescriptionSub ON Cap_IncomeSub (IDDescriptionSub);
CREATE INDEX IF NOT EXISTS idx_Cap_IncomeCash_IDIncome      ON Cap_IncomeCash (IDIncome);
CREATE INDEX IF NOT EXISTS idx_Cap_IncomeCash_IDCashier    ON Cap_IncomeCash (IDCashier);

CREATE TABLE IF NOT EXISTS Cap_Stake (
    IDStake        INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD            INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDResources    INTEGER NOT NULL,
    Description    TEXT DEFAULT NULL,
    InvestorProfit REAL DEFAULT 0.0,
    PartnerProfit  REAL DEFAULT 0.0,
    OwnerProfit    REAL DEFAULT 0.0,
    Finalized      INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

CREATE TABLE IF NOT EXISTS Cap_StakePaid (
    IDStakePaid  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDPaid       INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    IDResources  INTEGER NOT NULL,
    Description  TEXT DEFAULT NULL,
    Paid         REAL DEFAULT 0.0,
    Finalized    INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

CREATE TABLE IF NOT EXISTS Cap_StakePaidCash (
    IDStakePaidCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDStakePaid     INTEGER NOT NULL,
    IDD             INTEGER NOT NULL,
    IDUpdate        INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    StakePaid       REAL DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS Cap_StakeInvest (
    IDStakeInvest    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD              INTEGER NOT NULL,
    IDLogin           INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDCashier        INTEGER NOT NULL,
    IDResources      INTEGER NOT NULL,
    Description      TEXT DEFAULT NULL,
    InvestDeposit    REAL DEFAULT 0.0,
    InvestWithdrawal REAL DEFAULT 0.0,
    Finalized        INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

CREATE TABLE IF NOT EXISTS Cap_StakeInvestCash (
    IDStakeInvestCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDStakeInvest     INTEGER NOT NULL,
    IDD               INTEGER NOT NULL,
    IDUpdate          INTEGER NOT NULL,
    IDPaid            INTEGER NOT NULL,
    IDLogin           INTEGER NOT NULL,
    IDCashier         INTEGER NOT NULL,
    InvestDeposit     REAL DEFAULT 0.0,
    InvestWithdrawal  REAL DEFAULT 0.0
);

CREATE INDEX IF NOT EXISTS idx_Cap_Stake_IDD ON Cap_Stake (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Stake_IDResources ON Cap_Stake (IDResources);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaid_IDD ON Cap_StakePaid (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaid_IDPaid ON Cap_StakePaid (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaid_IDResources ON Cap_StakePaid (IDResources);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaidCash_IDStakePaid ON Cap_StakePaidCash (IDStakePaid);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaidCash_IDD ON Cap_StakePaidCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_StakePaidCash_IDPaid ON Cap_StakePaidCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvest_IDD ON Cap_StakeInvest (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvest_IDPaid ON Cap_StakeInvest (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvest_IDResources ON Cap_StakeInvest (IDResources);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvestCash_IDStakeInvest ON Cap_StakeInvestCash (IDStakeInvest);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvestCash_IDD ON Cap_StakeInvestCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_StakeInvestCash_IDPaid ON Cap_StakeInvestCash (IDPaid);

-- ============================================
-- Cap_Asset Triggers
-- NOTE: Cross-table triggers reference Com_Main, Com_MainCash, Cap_AssetCash.
--       Ensure those tables exist before loading this file.
--       Master Amount/VAmount/Total/Balance are maintained from Cap_AssetSub;
--       Com_Main.Cap_Asset = Amount - Discount + VAmount (invoice total incl VAT).
-- ============================================

--****** Trigger Cap_Asset_On_insert ******
DROP TRIGGER IF EXISTS Cap_Asset_On_insert;
DROP TRIGGER IF EXISTS Cap_Asset_after_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Asset_On_insert AFTER INSERT ON Cap_Asset FOR EACH ROW WHEN NEW.Amount > 0
BEGIN
    ------- Cap_Asset --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Asset     = Cap_Asset     + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_AssetPaid = Cap_AssetPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Cap_Asset --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_AssetPaid = Cap_AssetPaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Asset --- To Cap_AssetCash --------------------------------------
    INSERT INTO Cap_AssetCash (IDAsset, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, AssetPaid)
    SELECT NEW.IDAsset, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Cap_Asset_On_delete ******
DROP TRIGGER IF EXISTS Cap_Asset_On_delete;
DROP TRIGGER IF EXISTS Cap_Asset_after_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Asset_On_delete AFTER DELETE ON Cap_Asset FOR EACH ROW
BEGIN
    ------- Cap_Asset --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Asset     = Cap_Asset     - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_AssetPaid = Cap_AssetPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;

    ------- Cap_Asset --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_AssetPaid = Cap_AssetPaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Cap_Asset --- To Cap_AssetCash --------------------------------------
    INSERT INTO Cap_AssetCash (IDAsset, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, AssetPaid)
    VALUES (OLD.IDAsset, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid);
END;

--****** Trigger Cap_Asset_On_update ******
DROP TRIGGER IF EXISTS Cap_Asset_On_update;
DROP TRIGGER IF EXISTS Cap_Asset_after_update;
CREATE TRIGGER IF NOT EXISTS Cap_Asset_On_update AFTER UPDATE ON Cap_Asset FOR EACH ROW
BEGIN
    ------- Cap_Asset --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Asset     = Cap_Asset     - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_AssetPaid = Cap_AssetPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Asset     = Cap_Asset     + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_AssetPaid = Cap_AssetPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Cap_Asset --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_AssetPaid = Cap_AssetPaid + NEW.Paid - OLD.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Asset --- To Cap_AssetCash --------------------------------------
    INSERT INTO Cap_AssetCash (IDAsset, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, AssetPaid)
    SELECT OLD.IDAsset, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_AssetCash (IDAsset, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, AssetPaid)
    SELECT NEW.IDAsset, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Cap_AssetSub_On_insert ******
DROP TRIGGER IF EXISTS Cap_AssetSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_AssetSub_On_insert AFTER INSERT ON Cap_AssetSub FOR EACH ROW
BEGIN
    ------- Cap_AssetSub --- To Cap_Asset --------------------------------------
    UPDATE Cap_Asset SET
        Amount   = Amount   + NEW.AmountSub,
        VAmount  = VAmount  + NEW.VAmountSub
    WHERE IDAsset = NEW.IDAsset;
END;

--****** Trigger Cap_AssetSub_On_update ******
DROP TRIGGER IF EXISTS Cap_AssetSub_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_AssetSub_On_update AFTER UPDATE ON Cap_AssetSub FOR EACH ROW
BEGIN
    ------- Cap_AssetSub --- To Cap_Asset --------------------------------------
    UPDATE Cap_Asset SET
        Amount   = Amount   + (NEW.AmountSub      - OLD.AmountSub),
        VAmount  = VAmount  + (NEW.VAmountSub    - OLD.VAmountSub)
    WHERE IDAsset = NEW.IDAsset;
END;

--****** Trigger Cap_AssetSub_On_delete ******
DROP TRIGGER IF EXISTS Cap_AssetSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_AssetSub_On_delete AFTER DELETE ON Cap_AssetSub FOR EACH ROW
BEGIN
    ------- Cap_AssetSub --- To Cap_Asset --------------------------------------
    UPDATE Cap_Asset SET
        Amount   = Amount   - OLD.AmountSub,
        VAmount  = VAmount  - OLD.VAmountSub
    WHERE IDAsset = OLD.IDAsset;
END;

/*
-- ============================================
-- Cap_Equity aggregation triggers removed; Com_Main no longer stores Cap_Equity.
-- ============================================

CREATE TRIGGER IF NOT EXISTS Cap_Equity_after_delete
AFTER DELETE ON Cap_Equity
BEGIN
    ------- Cap_Equity --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cap_Equity = Cap_Equity - OLD.Amount WHERE IDDate = OLD.IDD;
END;

CREATE TRIGGER IF NOT EXISTS Cap_Equity_after_insert
AFTER INSERT ON Cap_Equity
BEGIN
    ------- Cap_Equity --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cap_Equity = Cap_Equity + NEW.Amount WHERE IDDate = NEW.IDD;
END;

CREATE TRIGGER IF NOT EXISTS Cap_Equity_after_update
AFTER UPDATE ON Cap_Equity
BEGIN

    ------- Cap_Equity --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cap_Equity = Cap_Equity - OLD.Amount WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Equity = Cap_Equity + NEW.Amount
    WHERE IDDate = NEW.IDD;
END;

*/

-- ============================================
-- Cap_Expense Triggers
-- NOTE: Cross-table triggers reference Com_Main, Com_MainCash, Cap_ExpenseCash.
--       Ensure those tables exist before loading this file.
--       Master Amount/VAmount are maintained from Cap_ExpenseSub;
--       Com_Main.Cap_Expense = Amount - Discount + VAmount (invoice total incl VAT).
-- ============================================

--****** Trigger Cap_Expense_On_insert ******
DROP TRIGGER IF EXISTS Cap_Expense_On_insert;
DROP TRIGGER IF EXISTS Cap_Expense_after_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Expense_On_insert AFTER INSERT ON Cap_Expense FOR EACH ROW WHEN NEW.Amount > 0
BEGIN
    ------- Cap_Expense --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Expense     = Cap_Expense     + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_ExpensePaid = Cap_ExpensePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Cap_Expense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_ExpensePaid = Cap_ExpensePaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Expense --- To Cap_ExpenseCash --------------------------------------
    INSERT INTO Cap_ExpenseCash (IDExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, ExpensePaid)
    SELECT NEW.IDExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Cap_Expense_On_delete ******
DROP TRIGGER IF EXISTS Cap_Expense_On_delete;
DROP TRIGGER IF EXISTS Cap_Expense_after_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Expense_On_delete AFTER DELETE ON Cap_Expense FOR EACH ROW
BEGIN
    ------- Cap_Expense --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Expense     = Cap_Expense     - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_ExpensePaid = Cap_ExpensePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;

    ------- Cap_Expense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_ExpensePaid = Cap_ExpensePaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Cap_Expense --- To Cap_ExpenseCash --------------------------------------
    INSERT INTO Cap_ExpenseCash (IDExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, ExpensePaid)
    VALUES (OLD.IDExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid);
END;

--****** Trigger Cap_Expense_On_update ******
DROP TRIGGER IF EXISTS Cap_Expense_On_update;
DROP TRIGGER IF EXISTS Cap_Expense_after_update;
CREATE TRIGGER IF NOT EXISTS Cap_Expense_On_update AFTER UPDATE ON Cap_Expense FOR EACH ROW
BEGIN
    ------- Cap_Expense --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Expense     = Cap_Expense     - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_ExpensePaid = Cap_ExpensePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Expense     = Cap_Expense     + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_ExpensePaid = Cap_ExpensePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Cap_Expense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_ExpensePaid = Cap_ExpensePaid + NEW.Paid - OLD.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Expense --- To Cap_ExpenseCash --------------------------------------
    INSERT INTO Cap_ExpenseCash (IDExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, ExpensePaid)
    SELECT OLD.IDExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_ExpenseCash (IDExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, ExpensePaid)
    SELECT NEW.IDExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Cap_ExpenseSub_On_insert ******
DROP TRIGGER IF EXISTS Cap_ExpenseSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_ExpenseSub_On_insert AFTER INSERT ON Cap_ExpenseSub FOR EACH ROW
BEGIN
    ------- Cap_ExpenseSub --- To Cap_Expense --------------------------------------
    UPDATE Cap_Expense SET
        Amount   = Amount   + NEW.AmountSub,
        VAmount  = VAmount  + NEW.VAmountSub
    WHERE IDExpense = NEW.IDExpense;
END;

--****** Trigger Cap_ExpenseSub_On_update ******
DROP TRIGGER IF EXISTS Cap_ExpenseSub_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_ExpenseSub_On_update AFTER UPDATE ON Cap_ExpenseSub FOR EACH ROW
BEGIN
    ------- Cap_ExpenseSub --- To Cap_Expense --------------------------------------
    UPDATE Cap_Expense SET
        Amount   = Amount   + (NEW.AmountSub      - OLD.AmountSub),
        VAmount  = VAmount  + (NEW.VAmountSub    - OLD.VAmountSub)
    WHERE IDExpense = NEW.IDExpense;
END;

--****** Trigger Cap_ExpenseSub_On_delete ******
DROP TRIGGER IF EXISTS Cap_ExpenseSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_ExpenseSub_On_delete AFTER DELETE ON Cap_ExpenseSub FOR EACH ROW
BEGIN
    ------- Cap_ExpenseSub --- To Cap_Expense --------------------------------------
    UPDATE Cap_Expense SET
        Amount   = Amount   - OLD.AmountSub,
        VAmount  = VAmount  - OLD.VAmountSub
    WHERE IDExpense = OLD.IDExpense;
END;

-- ============================================
-- Cap_Income Triggers
-- ============================================

DROP TRIGGER IF EXISTS Cap_Income_On_insert;
DROP TRIGGER IF EXISTS Cap_Income_after_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Income_On_insert AFTER INSERT ON Cap_Income FOR EACH ROW WHEN NEW.Amount > 0
BEGIN
    ------- Cap_Income --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Income = Cap_Income + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_IncomeVat = Cap_IncomeVat + NEW.VAmount,
        Cap_IncomePaid = Cap_IncomePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Cap_Income --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_IncomeCash = Cap_IncomeCash + NEW.Paid WHERE IDPaid = NEW.IDPaid;
    ------- Cap_Income --- To Cap_IncomeCash --------------------------------------
    INSERT INTO Cap_IncomeCash (IDIncome, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, IncomePaid)
    SELECT NEW.IDIncome, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

DROP TRIGGER IF EXISTS Cap_Income_On_delete;
DROP TRIGGER IF EXISTS Cap_Income_after_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Income_On_delete AFTER DELETE ON Cap_Income FOR EACH ROW
BEGIN
    ------- Cap_Income --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Income = Cap_Income - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_IncomeVat = Cap_IncomeVat - OLD.VAmount,
        Cap_IncomePaid = Cap_IncomePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Cap_Income --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_IncomeCash = Cap_IncomeCash - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    ------- Cap_Income --- To Cap_IncomeCash --------------------------------------
    INSERT INTO Cap_IncomeCash (IDIncome, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, IncomePaid)
    VALUES (OLD.IDIncome, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid);
END;

DROP TRIGGER IF EXISTS Cap_Income_On_update;
DROP TRIGGER IF EXISTS Cap_Income_after_update;
CREATE TRIGGER IF NOT EXISTS Cap_Income_On_update AFTER UPDATE ON Cap_Income FOR EACH ROW
BEGIN
    ------- Cap_Income --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Income = Cap_Income - OLD.Amount + OLD.Discount - OLD.VAmount,
        Cap_IncomeVat = Cap_IncomeVat - OLD.VAmount,
        Cap_IncomePaid = Cap_IncomePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Income = Cap_Income + NEW.Amount - NEW.Discount + NEW.VAmount,
        Cap_IncomeVat = Cap_IncomeVat + NEW.VAmount,
        Cap_IncomePaid = Cap_IncomePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Cap_Income --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_IncomeCash = Cap_IncomeCash + NEW.Paid - OLD.Paid WHERE IDPaid = NEW.IDPaid;
    ------- Cap_Income --- To Cap_IncomeCash --------------------------------------
    INSERT INTO Cap_IncomeCash (IDIncome, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, IncomePaid)
    SELECT OLD.IDIncome, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_IncomeCash (IDIncome, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, IncomePaid)
    SELECT NEW.IDIncome, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

DROP TRIGGER IF EXISTS Cap_IncomeSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_IncomeSub_On_insert AFTER INSERT ON Cap_IncomeSub FOR EACH ROW
BEGIN
    ------- Cap_IncomeSub --- To Cap_Income --------------------------------------
    UPDATE Cap_Income SET Amount = Amount + NEW.AmountSub, VAmount = VAmount + NEW.VAmountSub
    WHERE IDIncome = NEW.IDIncome;
END;

DROP TRIGGER IF EXISTS Cap_IncomeSub_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_IncomeSub_On_update AFTER UPDATE ON Cap_IncomeSub FOR EACH ROW
BEGIN
    ------- Cap_IncomeSub --- To Cap_Income --------------------------------------
    UPDATE Cap_Income SET Amount = Amount + NEW.AmountSub - OLD.AmountSub, VAmount = VAmount + NEW.VAmountSub - OLD.VAmountSub
    WHERE IDIncome = NEW.IDIncome;
END;

DROP TRIGGER IF EXISTS Cap_IncomeSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_IncomeSub_On_delete AFTER DELETE ON Cap_IncomeSub FOR EACH ROW
BEGIN
    ------- Cap_IncomeSub --- To Cap_Income --------------------------------------
    UPDATE Cap_Income SET Amount = Amount - OLD.AmountSub, VAmount = VAmount - OLD.VAmountSub
    WHERE IDIncome = OLD.IDIncome;
END;

-- ============================================
-- Stakeholder Triggers
-- ============================================

DROP TRIGGER IF EXISTS Cap_Stake_after_insert;
DROP TRIGGER IF EXISTS Cap_Stake_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Stake_On_insert AFTER INSERT ON Cap_Stake FOR EACH ROW
BEGIN
    ------- Cap_Stake --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_InvestorProfit = Stake_InvestorProfit + NEW.InvestorProfit,
        Stake_PartnerProfit = Stake_PartnerProfit + NEW.PartnerProfit,
        Stake_OwnerProfit = Stake_OwnerProfit + NEW.OwnerProfit
    WHERE IDDate = NEW.IDD;
END;

DROP TRIGGER IF EXISTS Cap_Stake_after_delete;
DROP TRIGGER IF EXISTS Cap_Stake_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Stake_On_delete AFTER DELETE ON Cap_Stake FOR EACH ROW
BEGIN
    ------- Cap_Stake --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_InvestorProfit = Stake_InvestorProfit - OLD.InvestorProfit,
        Stake_PartnerProfit = Stake_PartnerProfit - OLD.PartnerProfit,
        Stake_OwnerProfit = Stake_OwnerProfit - OLD.OwnerProfit
    WHERE IDDate = OLD.IDD;
END;

DROP TRIGGER IF EXISTS Cap_Stake_after_update;
DROP TRIGGER IF EXISTS Cap_Stake_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_Stake_On_update AFTER UPDATE ON Cap_Stake FOR EACH ROW
BEGIN
    ------- Cap_Stake --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_InvestorProfit = Stake_InvestorProfit - OLD.InvestorProfit,
        Stake_PartnerProfit = Stake_PartnerProfit - OLD.PartnerProfit,
        Stake_OwnerProfit = Stake_OwnerProfit - OLD.OwnerProfit
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Stake_InvestorProfit = Stake_InvestorProfit + NEW.InvestorProfit,
        Stake_PartnerProfit = Stake_PartnerProfit + NEW.PartnerProfit,
        Stake_OwnerProfit = Stake_OwnerProfit + NEW.OwnerProfit
    WHERE IDDate = NEW.IDD;
END;

DROP TRIGGER IF EXISTS Cap_StakePaid_after_insert;
DROP TRIGGER IF EXISTS Cap_StakePaid_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_StakePaid_On_insert AFTER INSERT ON Cap_StakePaid FOR EACH ROW
BEGIN
    ------- Cap_StakePaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Paid = Stake_Paid + NEW.Paid WHERE IDDate = NEW.IDD;
    ------- Cap_StakePaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_Paid = Stake_Paid + NEW.Paid WHERE IDPaid = NEW.IDPaid;
    ------- Cap_StakePaid --- To Cap_StakePaidCash --------------------------------------
    INSERT INTO Cap_StakePaidCash (IDStakePaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, StakePaid)
    SELECT NEW.IDStakePaid, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

DROP TRIGGER IF EXISTS Cap_StakePaid_after_delete;
DROP TRIGGER IF EXISTS Cap_StakePaid_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_StakePaid_On_delete AFTER DELETE ON Cap_StakePaid FOR EACH ROW
BEGIN
    ------- Cap_StakePaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Paid = Stake_Paid - OLD.Paid WHERE IDDate = OLD.IDD;
    ------- Cap_StakePaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_Paid = Stake_Paid - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    ------- Cap_StakePaid --- To Cap_StakePaidCash --------------------------------------
    INSERT INTO Cap_StakePaidCash (IDStakePaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, StakePaid)
    SELECT OLD.IDStakePaid, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid WHERE OLD.Paid <> 0;
END;

DROP TRIGGER IF EXISTS Cap_StakePaid_after_update;
DROP TRIGGER IF EXISTS Cap_StakePaid_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_StakePaid_On_update AFTER UPDATE ON Cap_StakePaid FOR EACH ROW
BEGIN
    ------- Cap_StakePaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Paid = Stake_Paid - OLD.Paid WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Stake_Paid = Stake_Paid + NEW.Paid WHERE IDDate = NEW.IDD;
    ------- Cap_StakePaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_Paid = Stake_Paid - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Stake_Paid = Stake_Paid + NEW.Paid WHERE IDPaid = NEW.IDPaid;
    ------- Cap_StakePaid --- To Cap_StakePaidCash --------------------------------------
    INSERT INTO Cap_StakePaidCash (IDStakePaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, StakePaid)
    SELECT OLD.IDStakePaid, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_StakePaidCash (IDStakePaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, StakePaid)
    SELECT NEW.IDStakePaid, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

DROP TRIGGER IF EXISTS Cap_StakeInvest_after_insert;
DROP TRIGGER IF EXISTS Cap_StakeInvest_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_StakeInvest_On_insert AFTER INSERT ON Cap_StakeInvest FOR EACH ROW
BEGIN
    ------- Cap_StakeInvest --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Invest = Stake_Invest + NEW.InvestDeposit,
        Stake_InvestWithdrawal = Stake_InvestWithdrawal + NEW.InvestWithdrawal
    WHERE IDDate = NEW.IDD;
    ------- Cap_StakeInvest --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_InvestCash = Stake_InvestCash + NEW.InvestDeposit,
        Stake_InvestPaid = Stake_InvestPaid + NEW.InvestWithdrawal
    WHERE IDPaid = NEW.IDPaid;
    ------- Cap_StakeInvest --- To Cap_StakeInvestCash --------------------------------------
    INSERT INTO Cap_StakeInvestCash (IDStakeInvest, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, InvestDeposit, InvestWithdrawal)
    SELECT NEW.IDStakeInvest, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.InvestDeposit, NEW.InvestWithdrawal
    WHERE NEW.InvestDeposit <> 0 OR NEW.InvestWithdrawal <> 0;
END;

DROP TRIGGER IF EXISTS Cap_StakeInvest_after_delete;
DROP TRIGGER IF EXISTS Cap_StakeInvest_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_StakeInvest_On_delete AFTER DELETE ON Cap_StakeInvest FOR EACH ROW
BEGIN
    ------- Cap_StakeInvest --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Invest = Stake_Invest - OLD.InvestDeposit,
        Stake_InvestWithdrawal = Stake_InvestWithdrawal - OLD.InvestWithdrawal
    WHERE IDDate = OLD.IDD;
    ------- Cap_StakeInvest --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_InvestCash = Stake_InvestCash - OLD.InvestDeposit,
        Stake_InvestPaid = Stake_InvestPaid - OLD.InvestWithdrawal
    WHERE IDPaid = OLD.IDPaid;
    ------- Cap_StakeInvest --- To Cap_StakeInvestCash --------------------------------------
    INSERT INTO Cap_StakeInvestCash (IDStakeInvest, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, InvestDeposit, InvestWithdrawal)
    SELECT OLD.IDStakeInvest, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.InvestDeposit, -OLD.InvestWithdrawal
    WHERE OLD.InvestDeposit <> 0 OR OLD.InvestWithdrawal <> 0;
END;

DROP TRIGGER IF EXISTS Cap_StakeInvest_after_update;
DROP TRIGGER IF EXISTS Cap_StakeInvest_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_StakeInvest_On_update AFTER UPDATE ON Cap_StakeInvest FOR EACH ROW
BEGIN
    ------- Cap_StakeInvest --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Stake_Invest = Stake_Invest - OLD.InvestDeposit,
        Stake_InvestWithdrawal = Stake_InvestWithdrawal - OLD.InvestWithdrawal
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Stake_Invest = Stake_Invest + NEW.InvestDeposit,
        Stake_InvestWithdrawal = Stake_InvestWithdrawal + NEW.InvestWithdrawal
    WHERE IDDate = NEW.IDD;
    ------- Cap_StakeInvest --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Stake_InvestCash = Stake_InvestCash - OLD.InvestDeposit,
        Stake_InvestPaid = Stake_InvestPaid - OLD.InvestWithdrawal
    WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Stake_InvestCash = Stake_InvestCash + NEW.InvestDeposit,
        Stake_InvestPaid = Stake_InvestPaid + NEW.InvestWithdrawal
    WHERE IDPaid = NEW.IDPaid;
    ------- Cap_StakeInvest --- To Cap_StakeInvestCash --------------------------------------
    INSERT INTO Cap_StakeInvestCash (IDStakeInvest, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, InvestDeposit, InvestWithdrawal)
    SELECT OLD.IDStakeInvest, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.InvestDeposit, -OLD.InvestWithdrawal
    WHERE NEW.InvestDeposit <> OLD.InvestDeposit OR NEW.InvestWithdrawal <> OLD.InvestWithdrawal OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_StakeInvestCash (IDStakeInvest, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, InvestDeposit, InvestWithdrawal)
    SELECT NEW.IDStakeInvest, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.InvestDeposit, NEW.InvestWithdrawal
    WHERE NEW.InvestDeposit <> OLD.InvestDeposit OR NEW.InvestWithdrawal <> OLD.InvestWithdrawal OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

-- ============================================
-- Cap_Credit Lookup Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Cap_CreditCategory` (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category TEXT NOT NULL
);

-- ============================================
-- Cap_Credit Transaction Tables (Work_* pattern: Day -> Cash -> Log)
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_Credit (
    IDCredit        INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory      INTEGER DEFAULT NULL,
    IDD             INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    IDCustomer      INTEGER NOT NULL,
    Credit          REAL    DEFAULT 0.0,
    CreditIncome    REAL    DEFAULT 0.0,
    Paid            REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCategory) REFERENCES Cap_CreditCategory (IDCategory),
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer)
);

CREATE TABLE IF NOT EXISTS Cap_CreditIncome (
    IDCreditIncome   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCredit         INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL   DEFAULT 0,
    IDCashier        INTEGER NOT NULL   DEFAULT 10,
    Description      TEXT    DEFAULT '_',
    CreditIncome     REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCredit) REFERENCES Cap_Credit (IDCredit)
);

CREATE TABLE IF NOT EXISTS Cap_CreditPayment (
    IDCreditPayment  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCredit         INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL   DEFAULT 0,
    IDCashier        INTEGER NOT NULL   DEFAULT 10,
    PaymentType      TEXT               DEFAULT 'Cash',
    Date_Schedule    INTEGER            DEFAULT 0,
    Amout_Schedule   REAL               DEFAULT 0.0,
    Description      TEXT    DEFAULT '_',
    Paid             REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCredit) REFERENCES Cap_Credit (IDCredit)
);

CREATE TABLE IF NOT EXISTS Cap_CreditPaymentCash (
    IDCreditCash     INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCreditPayment  INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDUpdate         INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL,
    IDCashier        INTEGER NOT NULL,
    Credit_Cash      REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCreditPayment) REFERENCES Cap_CreditPayment(IDCreditPayment) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_Cap_Credit_IDCategory ON Cap_Credit (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Cap_Credit_IDD ON Cap_Credit (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Credit_IDCustomer ON Cap_Credit (IDCustomer);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditIncome_IDCredit ON Cap_CreditIncome (IDCredit);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditIncome_IDD ON Cap_CreditIncome (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPayment_IDCredit ON Cap_CreditPayment (IDCredit);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPayment_IDD ON Cap_CreditPayment (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPayment_IDPaid ON Cap_CreditPayment (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPaymentCash_IDCreditPayment ON Cap_CreditPaymentCash (IDCreditPayment);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPaymentCash_IDD ON Cap_CreditPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_CreditPaymentCash_IDPaid ON Cap_CreditPaymentCash (IDPaid);

-- ============================================
-- Cap_Credit Triggers (Work_* pattern)
-- ============================================

--****** Trigger Cap_Credit_On_insert ******
DROP TRIGGER IF EXISTS Cap_Credit_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Credit_On_insert AFTER INSERT ON Cap_Credit FOR EACH ROW
BEGIN
    ------- Cap_Credit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Credit       = Cap_Credit       + NEW.Credit,
        Cap_CreditIncome = Cap_CreditIncome + NEW.CreditIncome,
        Cap_CreditPaid   = Cap_CreditPaid   + NEW.Paid
    WHERE IDDate = NEW.IDD;
END;

--****** Trigger Cap_Credit_On_delete ******
DROP TRIGGER IF EXISTS Cap_Credit_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Credit_On_delete AFTER DELETE ON Cap_Credit FOR EACH ROW
BEGIN
    ------- Cap_Credit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Credit       = Cap_Credit       - OLD.Credit,
        Cap_CreditIncome = Cap_CreditIncome - OLD.CreditIncome,
        Cap_CreditPaid   = Cap_CreditPaid   - OLD.Paid
    WHERE IDDate = OLD.IDD;
END;

--****** Trigger Cap_Credit_On_update ******
DROP TRIGGER IF EXISTS Cap_Credit_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_Credit_On_update AFTER UPDATE ON Cap_Credit FOR EACH ROW
BEGIN
    ------- Cap_Credit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Credit       = Cap_Credit       - OLD.Credit,
        Cap_CreditIncome = Cap_CreditIncome - OLD.CreditIncome,
        Cap_CreditPaid   = Cap_CreditPaid   - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Credit       = Cap_Credit       + NEW.Credit,
        Cap_CreditIncome = Cap_CreditIncome + NEW.CreditIncome,
        Cap_CreditPaid   = Cap_CreditPaid   + NEW.Paid
    WHERE IDDate = NEW.IDD;
END;

--****** Trigger Cap_CreditIncome_On_insert ******
DROP TRIGGER IF EXISTS Cap_CreditIncome_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_CreditIncome_On_insert AFTER INSERT ON Cap_CreditIncome FOR EACH ROW
BEGIN
    ------- Cap_CreditIncome --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET CreditIncome = CreditIncome + NEW.CreditIncome WHERE IDCredit = NEW.IDCredit;
END;

--****** Trigger Cap_CreditIncome_On_delete ******
DROP TRIGGER IF EXISTS Cap_CreditIncome_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_CreditIncome_On_delete AFTER DELETE ON Cap_CreditIncome FOR EACH ROW
BEGIN
    ------- Cap_CreditIncome --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET CreditIncome = CreditIncome - OLD.CreditIncome WHERE IDCredit = OLD.IDCredit;
END;

--****** Trigger Cap_CreditIncome_On_update ******
DROP TRIGGER IF EXISTS Cap_CreditIncome_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_CreditIncome_On_update AFTER UPDATE ON Cap_CreditIncome FOR EACH ROW
BEGIN
    ------- Cap_CreditIncome --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET CreditIncome = CreditIncome + NEW.CreditIncome - OLD.CreditIncome WHERE IDCredit = NEW.IDCredit;
END;

--****** Trigger Cap_CreditPayment_On_insert ******
DROP TRIGGER IF EXISTS Cap_CreditPayment_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_CreditPayment_On_insert AFTER INSERT ON Cap_CreditPayment FOR EACH ROW
BEGIN
    ------- Cap_CreditPayment --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET Paid = Paid + NEW.Paid WHERE IDCredit = NEW.IDCredit;

    ------- Cap_CreditPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_CreditCash = Cap_CreditCash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_CreditPayment --- To Cap_CreditPaymentCash --------------------------------------
    INSERT INTO Cap_CreditPaymentCash (IDCreditPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Credit_Cash)
    SELECT NEW.IDCreditPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Cap_CreditPayment_On_delete ******
DROP TRIGGER IF EXISTS Cap_CreditPayment_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_CreditPayment_On_delete AFTER DELETE ON Cap_CreditPayment FOR EACH ROW
BEGIN
    ------- Cap_CreditPayment --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET Paid = Paid - OLD.Paid WHERE IDCredit = OLD.IDCredit;

    ------- Cap_CreditPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_CreditCash = Cap_CreditCash - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Cap_CreditPayment --- To Cap_CreditPaymentCash --------------------------------------
    INSERT INTO Cap_CreditPaymentCash (IDCreditPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Credit_Cash)
    SELECT OLD.IDCreditPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid WHERE OLD.Paid <> 0;
END;

--****** Trigger Cap_CreditPayment_On_update ******
DROP TRIGGER IF EXISTS Cap_CreditPayment_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_CreditPayment_On_update AFTER UPDATE ON Cap_CreditPayment FOR EACH ROW
BEGIN
    ------- Cap_CreditPayment --- To Cap_Credit --------------------------------------
    UPDATE Cap_Credit SET Paid = Paid - OLD.Paid WHERE IDCredit = OLD.IDCredit;
    UPDATE Cap_Credit SET Paid = Paid + NEW.Paid WHERE IDCredit = NEW.IDCredit;

    ------- Cap_CreditPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_CreditCash = Cap_CreditCash - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Cap_CreditCash = Cap_CreditCash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_CreditPayment --- To Cap_CreditPaymentCash --------------------------------------
    INSERT INTO Cap_CreditPaymentCash (IDCreditPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Credit_Cash)
    SELECT OLD.IDCreditPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_CreditPaymentCash (IDCreditPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Credit_Cash)
    SELECT NEW.IDCreditPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

-- ============================================
-- Cap_Debit Lookup Table
-- ============================================
CREATE TABLE IF NOT EXISTS `Cap_DebitCategory` (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category TEXT NOT NULL
);

-- ============================================
-- Cap_Debit Transaction Tables (Work_* pattern: Day -> Cash -> Log, mirrors Cap_Credit)
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_Debit (
    IDDebit         INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory      INTEGER DEFAULT NULL,
    IDD             INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    IDSupplier      INTEGER NOT NULL,
    Debit           REAL    DEFAULT 0.0,
    DebitExpense    REAL    DEFAULT 0.0,
    Total           REAL    DEFAULT 0.0,
    Paid            REAL    DEFAULT 0.0,
    Balance         REAL    DEFAULT 0.0,
    Finalized       INTEGER DEFAULT 0,
    FOREIGN KEY (IDCategory) REFERENCES Cap_DebitCategory (IDCategory),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier(IDSupplier)
);

CREATE TABLE IF NOT EXISTS Cap_DebitExpense (
    IDDebitExpense   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDebit          INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL   DEFAULT 0,
    IDCashier        INTEGER NOT NULL   DEFAULT 10,
    Description      TEXT    DEFAULT '_',
    DebitExpense     REAL    DEFAULT 0.0,
    FOREIGN KEY (IDDebit) REFERENCES Cap_Debit (IDDebit)
);

CREATE TABLE IF NOT EXISTS Cap_DebitPayment (
    IDDebitPayment   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDebit          INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL   DEFAULT 0,
    IDCashier        INTEGER NOT NULL   DEFAULT 10,
    PaymentType      TEXT               DEFAULT 'Cash',
    Date_Schedule    INTEGER            DEFAULT 0,
    Amout_Schedule   REAL               DEFAULT 0.0,
    Description      TEXT    DEFAULT '_',
    Paid             REAL    DEFAULT 0.0,
    FOREIGN KEY (IDDebit) REFERENCES Cap_Debit (IDDebit)
);

CREATE TABLE IF NOT EXISTS Cap_DebitPaymentCash (
    IDDebitCash      INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDebitPayment   INTEGER NOT NULL,
    IDD              INTEGER NOT NULL,
    IDUpdate         INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL,
    IDCashier        INTEGER NOT NULL,
    DebitPaid        REAL    DEFAULT 0.0,
    FOREIGN KEY (IDDebitPayment) REFERENCES Cap_DebitPayment(IDDebitPayment) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_Cap_Debit_IDCategory ON Cap_Debit (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Cap_Debit_IDD ON Cap_Debit (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Debit_IDSupplier ON Cap_Debit (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitExpense_IDDebit ON Cap_DebitExpense (IDDebit);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitExpense_IDD ON Cap_DebitExpense (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPayment_IDDebit ON Cap_DebitPayment (IDDebit);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPayment_IDD ON Cap_DebitPayment (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPayment_IDPaid ON Cap_DebitPayment (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPaymentCash_IDDebitPayment ON Cap_DebitPaymentCash (IDDebitPayment);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPaymentCash_IDD ON Cap_DebitPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_DebitPaymentCash_IDPaid ON Cap_DebitPaymentCash (IDPaid);

-- ============================================
-- Cap_Debit Triggers (Work_* pattern, mirrors Cap_Credit)
-- ============================================

--****** Trigger Cap_Debit_On_insert ******
DROP TRIGGER IF EXISTS Cap_Debit_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Debit_On_insert AFTER INSERT ON Cap_Debit FOR EACH ROW
BEGIN
    ------- Cap_Debit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Debit        = Cap_Debit        + NEW.Debit,
        Cap_DebitExpense = Cap_DebitExpense + NEW.DebitExpense,
        Cap_DebitPaid    = Cap_DebitPaid    + NEW.Paid
    WHERE IDDate = NEW.IDD;
END;

--****** Trigger Cap_Debit_On_delete ******
DROP TRIGGER IF EXISTS Cap_Debit_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Debit_On_delete AFTER DELETE ON Cap_Debit FOR EACH ROW
BEGIN
    ------- Cap_Debit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Debit        = Cap_Debit        - OLD.Debit,
        Cap_DebitExpense = Cap_DebitExpense - OLD.DebitExpense,
        Cap_DebitPaid    = Cap_DebitPaid    - OLD.Paid
    WHERE IDDate = OLD.IDD;
END;

--****** Trigger Cap_Debit_On_update ******
DROP TRIGGER IF EXISTS Cap_Debit_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_Debit_On_update AFTER UPDATE ON Cap_Debit FOR EACH ROW
BEGIN
    ------- Cap_Debit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Cap_Debit        = Cap_Debit        - OLD.Debit,
        Cap_DebitExpense = Cap_DebitExpense - OLD.DebitExpense,
        Cap_DebitPaid    = Cap_DebitPaid    - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Cap_Debit        = Cap_Debit        + NEW.Debit,
        Cap_DebitExpense = Cap_DebitExpense + NEW.DebitExpense,
        Cap_DebitPaid    = Cap_DebitPaid    + NEW.Paid
    WHERE IDDate = NEW.IDD;
END;

--****** Trigger Cap_DebitExpense_On_insert ******
DROP TRIGGER IF EXISTS Cap_DebitExpense_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_DebitExpense_On_insert AFTER INSERT ON Cap_DebitExpense FOR EACH ROW
BEGIN
    ------- Cap_DebitExpense --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET DebitExpense = DebitExpense + NEW.DebitExpense WHERE IDDebit = NEW.IDDebit;
END;

--****** Trigger Cap_DebitExpense_On_delete ******
DROP TRIGGER IF EXISTS Cap_DebitExpense_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_DebitExpense_On_delete AFTER DELETE ON Cap_DebitExpense FOR EACH ROW
BEGIN
    ------- Cap_DebitExpense --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET DebitExpense = DebitExpense - OLD.DebitExpense WHERE IDDebit = OLD.IDDebit;
END;

--****** Trigger Cap_DebitExpense_On_update ******
DROP TRIGGER IF EXISTS Cap_DebitExpense_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_DebitExpense_On_update AFTER UPDATE ON Cap_DebitExpense FOR EACH ROW
BEGIN
    ------- Cap_DebitExpense --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET DebitExpense = DebitExpense + NEW.DebitExpense - OLD.DebitExpense WHERE IDDebit = NEW.IDDebit;
END;

--****** Trigger Cap_DebitPayment_On_insert ******
DROP TRIGGER IF EXISTS Cap_DebitPayment_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_DebitPayment_On_insert AFTER INSERT ON Cap_DebitPayment FOR EACH ROW
BEGIN
    ------- Cap_DebitPayment --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET Paid = Paid + NEW.Paid WHERE IDDebit = NEW.IDDebit;

    ------- Cap_DebitPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_DebitPaid = Cap_DebitPaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_DebitPayment --- To Cap_DebitPaymentCash --------------------------------------
    INSERT INTO Cap_DebitPaymentCash (IDDebitPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DebitPaid)
    SELECT NEW.IDDebitPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Cap_DebitPayment_On_delete ******
DROP TRIGGER IF EXISTS Cap_DebitPayment_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_DebitPayment_On_delete AFTER DELETE ON Cap_DebitPayment FOR EACH ROW
BEGIN
    ------- Cap_DebitPayment --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET Paid = Paid - OLD.Paid WHERE IDDebit = OLD.IDDebit;

    ------- Cap_DebitPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_DebitPaid = Cap_DebitPaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Cap_DebitPayment --- To Cap_DebitPaymentCash --------------------------------------
    INSERT INTO Cap_DebitPaymentCash (IDDebitPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DebitPaid)
    SELECT OLD.IDDebitPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid WHERE OLD.Paid <> 0;
END;

--****** Trigger Cap_DebitPayment_On_update ******
DROP TRIGGER IF EXISTS Cap_DebitPayment_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_DebitPayment_On_update AFTER UPDATE ON Cap_DebitPayment FOR EACH ROW
BEGIN
    ------- Cap_DebitPayment --- To Cap_Debit --------------------------------------
    UPDATE Cap_Debit SET Paid = Paid - OLD.Paid WHERE IDDebit = OLD.IDDebit;
    UPDATE Cap_Debit SET Paid = Paid + NEW.Paid WHERE IDDebit = NEW.IDDebit;

    ------- Cap_DebitPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cap_DebitPaid = Cap_DebitPaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Cap_DebitPaid = Cap_DebitPaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Cap_DebitPayment --- To Cap_DebitPaymentCash --------------------------------------
    INSERT INTO Cap_DebitPaymentCash (IDDebitPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DebitPaid)
    SELECT OLD.IDDebitPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_DebitPaymentCash (IDDebitPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DebitPaid)
    SELECT NEW.IDDebitPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

-- ============================================
-- Cap_Deposit Tables (Day -> Cash -> Log)
-- ============================================
CREATE TABLE IF NOT EXISTS Cap_Deposit (
    IDDeposit       INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD             INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    IDResources     INTEGER NOT NULL,
    Description     TEXT    DEFAULT NULL,
    CashOut         REAL    DEFAULT 0.0,
    CashIn          REAL    DEFAULT 0.0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

CREATE TABLE IF NOT EXISTS Cap_DepositCash (
    IDDepositCash  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDeposit      INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    CashOut        REAL    DEFAULT 0.0,
    CashIn         REAL    DEFAULT 0.0
);

CREATE INDEX IF NOT EXISTS idx_Cap_Deposit_IDD          ON Cap_Deposit (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_Deposit_IDPaid       ON Cap_Deposit (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Cap_Deposit_IDResources  ON Cap_Deposit (IDResources);
CREATE INDEX IF NOT EXISTS idx_Cap_DepositCash_IDDeposit ON Cap_DepositCash (IDDeposit);
CREATE INDEX IF NOT EXISTS idx_Cap_DepositCash_IDD      ON Cap_DepositCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Cap_DepositCash_IDPaid   ON Cap_DepositCash (IDPaid);

-- ============================================
-- Cap_Deposit Triggers (Day -> Cash -> Log)
-- ============================================

--****** Trigger Cap_Deposit_On_insert ******
DROP TRIGGER IF EXISTS Cap_Deposit_On_insert;
CREATE TRIGGER IF NOT EXISTS Cap_Deposit_On_insert AFTER INSERT ON Cap_Deposit FOR EACH ROW
BEGIN
    ------- Cap_Deposit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cash_DepositIN = Cash_DepositIN + NEW.CashIn,
        Cash_DepositOut = Cash_DepositOut + NEW.CashOut
    WHERE IDDate = NEW.IDD;

    ------- Cap_Deposit --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cash_DepositCash = Cash_DepositCash + NEW.CashIn,
        Cash_DepositPaid = Cash_DepositPaid + NEW.CashOut
    WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Deposit --- To Cap_DepositCash --------------------------------------
    INSERT INTO Cap_DepositCash (IDDeposit, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, CashOut, CashIn)
    SELECT NEW.IDDeposit, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.CashOut, NEW.CashIn
    WHERE NEW.CashIn <> 0 OR NEW.CashOut <> 0;
END;

--****** Trigger Cap_Deposit_On_delete ******
DROP TRIGGER IF EXISTS Cap_Deposit_On_delete;
CREATE TRIGGER IF NOT EXISTS Cap_Deposit_On_delete AFTER DELETE ON Cap_Deposit FOR EACH ROW
BEGIN
    ------- Cap_Deposit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cash_DepositIN = Cash_DepositIN - OLD.CashIn,
        Cash_DepositOut = Cash_DepositOut - OLD.CashOut
    WHERE IDDate = OLD.IDD;

    ------- Cap_Deposit --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cash_DepositCash = Cash_DepositCash - OLD.CashIn,
        Cash_DepositPaid = Cash_DepositPaid - OLD.CashOut
    WHERE IDPaid = OLD.IDPaid;

    ------- Cap_Deposit --- To Cap_DepositCash --------------------------------------
    INSERT INTO Cap_DepositCash (IDDeposit, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, CashOut, CashIn)
    SELECT OLD.IDDeposit, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.CashOut, -OLD.CashIn
    WHERE OLD.CashIn <> 0 OR OLD.CashOut <> 0;
END;

--****** Trigger Cap_Deposit_On_update ******
DROP TRIGGER IF EXISTS Cap_Deposit_On_update;
CREATE TRIGGER IF NOT EXISTS Cap_Deposit_On_update AFTER UPDATE ON Cap_Deposit FOR EACH ROW
BEGIN
    ------- Cap_Deposit --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Cash_DepositIN = Cash_DepositIN - OLD.CashIn,
        Cash_DepositOut = Cash_DepositOut - OLD.CashOut
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Cash_DepositIN = Cash_DepositIN + NEW.CashIn,
        Cash_DepositOut = Cash_DepositOut + NEW.CashOut
    WHERE IDDate = NEW.IDD;

    ------- Cap_Deposit --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Cash_DepositCash = Cash_DepositCash - OLD.CashIn,
        Cash_DepositPaid = Cash_DepositPaid - OLD.CashOut
    WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Cash_DepositCash = Cash_DepositCash + NEW.CashIn,
        Cash_DepositPaid = Cash_DepositPaid + NEW.CashOut
    WHERE IDPaid = NEW.IDPaid;

    ------- Cap_Deposit --- To Cap_DepositCash --------------------------------------
    INSERT INTO Cap_DepositCash (IDDeposit, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, CashOut, CashIn)
    SELECT OLD.IDDeposit, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.CashOut, -OLD.CashIn
    WHERE NEW.CashIn <> OLD.CashIn OR NEW.CashOut <> OLD.CashOut OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Cap_DepositCash (IDDeposit, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, CashOut, CashIn)
    SELECT NEW.IDDeposit, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.CashOut, NEW.CashIn
    WHERE NEW.CashIn <> OLD.CashIn OR NEW.CashOut <> OLD.CashOut OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

-- ====== Exp.sql ======
-- ============================================
-- Exp_DailyCategory Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_DailyCategory (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category   TEXT    NOT NULL
);

-- ============================================
-- Exp_DailyDescriptionSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_DailyDescriptionSub (
    IDDescriptionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    DescriptionSub   TEXT    NOT NULL
);

-- ============================================
-- Exp_Daily Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_Daily (
    IDDaily       INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCategory    INTEGER DEFAULT NULL,
    IDD           INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDBatch       INTEGER NOT NULL DEFAULT 1,
    IDCashier     INTEGER NOT NULL,
    IDSupplier    INTEGER NOT NULL,
    Bill_No       TEXT    DEFAULT NULL,
    VAT           REAL    DEFAULT 0.0,
    Amount        REAL    DEFAULT 0.0,
    VAmount       REAL    DEFAULT 0.0,
    Discount      REAL    DEFAULT 0.0,
    Total         REAL    DEFAULT 0.0,
    Paid          REAL    DEFAULT 0.0,
    Balance       REAL    DEFAULT 0.0,
    Finalized     INTEGER DEFAULT 0,
    Pending       INTEGER DEFAULT 0,
    "Return"      INTEGER DEFAULT 0,
    Pay           INTEGER DEFAULT 0,
    FOREIGN KEY (IDCategory) REFERENCES Exp_DailyCategory (IDCategory),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Exp_DailySub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_DailySub (
    IDDailySub      INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDaily         INTEGER NOT NULL,
    IDDescriptionSub INTEGER NOT NULL,
    Qty             INTEGER DEFAULT 1,
    Rate            REAL    DEFAULT 0.0,
    AmountSub       REAL    DEFAULT 0.0,
    VatSub          REAL    DEFAULT 0.0,
    VAmountSub      REAL    DEFAULT 0.0,
    FOREIGN KEY (IDDaily) REFERENCES Exp_Daily (IDDaily) ON DELETE CASCADE,
    FOREIGN KEY (IDDescriptionSub) REFERENCES Exp_DailyDescriptionSub (IDDescriptionSub)
);

-- ============================================
-- Exp_DailyCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_DailyCash (
    IDDailyCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDaily     INTEGER NOT NULL,
    IDD         INTEGER NOT NULL,
    IDUpdate    INTEGER NOT NULL,
    IDPaid      INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    DailyPaid   REAL    DEFAULT 0.0
);

-- ============================================
-- Exp_MonthlyCategory Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_MonthlyCategory (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category   TEXT    NOT NULL
);

-- ============================================
-- Exp_MonthlyDescription Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_MonthlyDescription (
    IDDescription INTEGER PRIMARY KEY AUTOINCREMENT,
    Description   TEXT    NOT NULL
);

-- ============================================
-- Exp_Monthly Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_Monthly (
    IDMonthly   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDMonth     INTEGER NOT NULL,
    IDD         INTEGER NOT NULL DEFAULT 0,
    IDCashier   INTEGER NOT NULL DEFAULT 0,
    IDPaid      INTEGER NOT NULL DEFAULT 0,
    IDLogin     INTEGER NOT NULL,
    IDCategory  INTEGER NOT NULL,
    Amount      REAL    DEFAULT 0.0,
    VAmount     REAL    DEFAULT 0.0,
    Discount    REAL    DEFAULT 0.0,
    Total       REAL    DEFAULT 0.0,
    Paid        REAL    DEFAULT 0.0,
    Balance     REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCategory) REFERENCES Exp_MonthlyCategory (IDCategory)
);

-- ============================================
-- Exp_MonthlySub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_MonthlySub (
    IDMonthlySub    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDMonthly       INTEGER NOT NULL,
    IDD             INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    IDSupplier      INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    Bill_No         TEXT    DEFAULT NULL,
    IDDescription   INTEGER NOT NULL,
    VAT             REAL    DEFAULT 0.0,
    AmountSub       REAL    DEFAULT 0.0,
    VAmountSub      REAL    DEFAULT 0.0,
    DiscountSub     REAL    DEFAULT 0.0,
    TotalSub        REAL    DEFAULT 0.0,
    PaidSub         REAL    DEFAULT 0.0,
    BalanceSub      REAL    DEFAULT 0.0,
    Finalized       INTEGER DEFAULT 0,
    FOREIGN KEY (IDMonthly) REFERENCES Exp_Monthly (IDMonthly) ON DELETE CASCADE,
    FOREIGN KEY (IDDescription) REFERENCES Exp_MonthlyDescription (IDDescription)
);

-- ============================================
-- Exp_MonthlyCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_MonthlyCash (
    IDMonthlyCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDMonthlySub  INTEGER NOT NULL,
    IDD           INTEGER NOT NULL,
    IDUpdate      INTEGER NOT NULL,
    IDPaid        INTEGER NOT NULL,
    IDLogin       INTEGER NOT NULL,
    IDCashier     INTEGER NOT NULL,
    MonthlyPaid   REAL    DEFAULT 0.0
);

-- ============================================
-- Exp_Employee Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_Employee (
    IDEmployee   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDResources  INTEGER NOT NULL,
    Description  TEXT    DEFAULT NULL,
    Producer     REAL    DEFAULT 0.0,
    Director     REAL    DEFAULT 0.0,
    Executor     REAL    DEFAULT 0.0,
    Helper       REAL    DEFAULT 0.0,
    Commission   REAL    DEFAULT 0.0,
    Extra        REAL    DEFAULT 0.0,
    Old_Balance  REAL    DEFAULT 0.0,
    Finalized    INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

-- ============================================
-- Exp_EmpSalary Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_EmpSalary (
    IDEmpSalary   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDResources  INTEGER NOT NULL,
    Description  TEXT    DEFAULT NULL,
    StartIDD     INTEGER,
    EndIDD       INTEGER,
    Days         INTEGER,
    Salary       REAL    DEFAULT 0.0,
    Finalized    INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

-- ============================================
-- Exp_EmpOverTime Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_EmpOverTime (
    IDEmpOverTime   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDResources  INTEGER NOT NULL,
    Description  TEXT    DEFAULT NULL,
    Hours        INTEGER,
    OverTime     REAL    DEFAULT 0.0,
    Finalized    INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

-- ============================================
-- Exp_EmpPaid Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_EmpPaid (
    IDEmpPaid INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDPaid       INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    IDResources  INTEGER NOT NULL,
    Description  TEXT    DEFAULT NULL,
    Paid         REAL    DEFAULT 0.0,
    Finalized    INTEGER DEFAULT 0,
    FOREIGN KEY (IDResources) REFERENCES Com_Resources (IDResources)
);

-- ============================================
-- Exp_EmpCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_EmpCash (
    IDEmpCash   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDEmpPaid   INTEGER NOT NULL,
    IDD         INTEGER NOT NULL,
    IDUpdate    INTEGER NOT NULL,
    IDPaid      INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    EmpPaid     REAL    DEFAULT 0.0
);

-- ============================================
-- Exp_YearlyCategory Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_YearlyCategory (
    IDCategory INTEGER PRIMARY KEY AUTOINCREMENT,
    Category   TEXT    NOT NULL
);

-- ============================================
-- Exp_YearlyDescription Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_YearlyDescription (
    IDDescription INTEGER PRIMARY KEY AUTOINCREMENT,
    Description   TEXT    NOT NULL
);

-- ============================================
-- Exp_Yearly Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_Yearly (
    IDYearly   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDYear     INTEGER NOT NULL,
    IDD        INTEGER NOT NULL DEFAULT 0,
    IDCashier  INTEGER NOT NULL DEFAULT 0,
    IDPaid     INTEGER NOT NULL DEFAULT 0,
    IDLogin    INTEGER NOT NULL,
    IDCategory INTEGER NOT NULL,
    Amount     REAL    DEFAULT 0.0,
    VAmount    REAL    DEFAULT 0.0,
    Discount   REAL    DEFAULT 0.0,
    Total      REAL    DEFAULT 0.0,
    Paid       REAL    DEFAULT 0.0,
    Balance    REAL    DEFAULT 0.0,
    FOREIGN KEY (IDCategory) REFERENCES Exp_YearlyCategory (IDCategory)
);
-- ============================================
-- Exp_YearlySub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_YearlySub (
    IDYearlySub    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDYearly       INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    IDSupplier     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    Bill_No        TEXT    DEFAULT NULL,
    IDDescription  INTEGER NOT NULL,
    VAT            REAL    DEFAULT 0.0,
    AmountSub      REAL    DEFAULT 0.0,
    VAmountSub     REAL    DEFAULT 0.0,
    DiscountSub    REAL    DEFAULT 0.0,
    TotalSub       REAL    DEFAULT 0.0,
    PaidSub        REAL    DEFAULT 0.0,
    BalanceSub     REAL    DEFAULT 0.0,
    Finalized      INTEGER DEFAULT 0,
    FOREIGN KEY (IDYearly) REFERENCES Exp_Yearly (IDYearly) ON DELETE CASCADE,
    FOREIGN KEY (IDDescription) REFERENCES Exp_YearlyDescription (IDDescription)
);

-- ============================================
-- Exp_YearlyCash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Exp_YearlyCash (
    IDYearlyCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDYearlySub  INTEGER NOT NULL,
    IDD          INTEGER NOT NULL,
    IDUpdate     INTEGER NOT NULL,
    IDPaid       INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    YearlyPaid   REAL    DEFAULT 0.0
);

-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Exp_Daily_IDCategory       ON Exp_Daily (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Exp_Daily_IDD              ON Exp_Daily (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_Daily_IDSupplier       ON Exp_Daily (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Exp_DailySub_IDDaily       ON Exp_DailySub (IDDaily);
CREATE INDEX IF NOT EXISTS idx_Exp_DailySub_IDDescriptionSub ON Exp_DailySub (IDDescriptionSub);
CREATE INDEX IF NOT EXISTS idx_Exp_DailyCash_IDDaily      ON Exp_DailyCash (IDDaily);
CREATE INDEX IF NOT EXISTS idx_Exp_DailyCash_IDCashier    ON Exp_DailyCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_Monthly_IDMonth        ON Exp_Monthly (IDMonth);
CREATE INDEX IF NOT EXISTS idx_Exp_Monthly_IDCategory     ON Exp_Monthly (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDMonthly       ON Exp_MonthlySub (IDMonthly);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDDescription   ON Exp_MonthlySub (IDDescription);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDD             ON Exp_MonthlySub (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDPaid          ON Exp_MonthlySub (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDCashier       ON Exp_MonthlySub (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlySub_IDSupplier      ON Exp_MonthlySub (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlyCash_IDMonthlySub ON Exp_MonthlyCash (IDMonthlySub);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlyCash_IDD          ON Exp_MonthlyCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlyCash_IDUpdate     ON Exp_MonthlyCash (IDUpdate);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlyCash_IDPaid       ON Exp_MonthlyCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_MonthlyCash_IDCashier    ON Exp_MonthlyCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_Employee_IDD            ON Exp_Employee (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_Employee_IDResources    ON Exp_Employee (IDResources);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpSalary_IDD          ON Exp_EmpSalary (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpSalary_IDResources  ON Exp_EmpSalary (IDResources);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpOverTime_IDD         ON Exp_EmpOverTime (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpOverTime_IDResources ON Exp_EmpOverTime (IDResources);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpPaid_IDD          ON Exp_EmpPaid (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpPaid_IDResources  ON Exp_EmpPaid (IDResources);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpPaid_IDPaid       ON Exp_EmpPaid (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpPaid_IDCashier    ON Exp_EmpPaid (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpCash_IDEmpPaid ON Exp_EmpCash (IDEmpPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpCash_IDD          ON Exp_EmpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpCash_IDCashier    ON Exp_EmpCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpCash_IDPaid       ON Exp_EmpCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_EmpCash_IDUpdate     ON Exp_EmpCash (IDUpdate);
CREATE INDEX IF NOT EXISTS idx_Exp_Yearly_IDCategory       ON Exp_Yearly (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Exp_Yearly_IDYear           ON Exp_Yearly (IDYear);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDYearly         ON Exp_YearlySub (IDYearly);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDDescription    ON Exp_YearlySub (IDDescription);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDD              ON Exp_YearlySub (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDPaid           ON Exp_YearlySub (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDCashier        ON Exp_YearlySub (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlySub_IDSupplier       ON Exp_YearlySub (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlyCash_IDYearlySub  ON Exp_YearlyCash (IDYearlySub);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlyCash_IDD          ON Exp_YearlyCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlyCash_IDUpdate     ON Exp_YearlyCash (IDUpdate);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlyCash_IDPaid       ON Exp_YearlyCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Exp_YearlyCash_IDCashier    ON Exp_YearlyCash (IDCashier);

-- ============================================
-- Triggers
-- NOTE: Cross-table triggers reference Com_Main, Com_MainCash.
--       Ensure those tables exist before loading this file.
-- ============================================

--****** Trigger Exp_Daily_On_insert ******
DROP TRIGGER IF EXISTS Exp_Daily_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_Daily_On_insert AFTER INSERT ON Exp_Daily FOR EACH ROW WHEN NEW.Amount > 0
BEGIN
    ------- Exp_Daily --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Daily     = Exp_Daily     + NEW.Amount - NEW.Discount,
        Exp_DailyVat  = Exp_DailyVat  + NEW.VAmount,
        Exp_DailyPaid = Exp_DailyPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Exp_Daily --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_DailyPaid = Exp_DailyPaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Exp_Daily --- To Exp_DailyCash --------------------------------------
    INSERT INTO Exp_DailyCash (IDDaily, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DailyPaid)
    SELECT NEW.IDDaily, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Exp_Daily_On_delete ******
DROP TRIGGER IF EXISTS Exp_Daily_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_Daily_On_delete AFTER DELETE ON Exp_Daily FOR EACH ROW
BEGIN
    ------- Exp_Daily --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Daily     = Exp_Daily     - OLD.Amount + OLD.Discount,
        Exp_DailyVat  = Exp_DailyVat  - OLD.VAmount,
        Exp_DailyPaid = Exp_DailyPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;

    ------- Exp_Daily --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_DailyPaid = Exp_DailyPaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Exp_Daily --- To Exp_DailyCash --------------------------------------
    INSERT INTO Exp_DailyCash (IDDaily, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DailyPaid)
    VALUES (OLD.IDDaily, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid);
END;

--****** Trigger Exp_Daily_On_update ******
DROP TRIGGER IF EXISTS Exp_Daily_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_Daily_On_update AFTER UPDATE ON Exp_Daily FOR EACH ROW
BEGIN
    ------- Exp_Daily --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Daily     = Exp_Daily     - OLD.Amount + OLD.Discount,
        Exp_DailyVat  = Exp_DailyVat  - OLD.VAmount,
        Exp_DailyPaid = Exp_DailyPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Exp_Daily     = Exp_Daily     + NEW.Amount - NEW.Discount,
        Exp_DailyVat  = Exp_DailyVat  + NEW.VAmount,
        Exp_DailyPaid = Exp_DailyPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Exp_Daily --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_DailyPaid = Exp_DailyPaid + NEW.Paid - OLD.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Exp_Daily --- To Exp_DailyCash --------------------------------------
    INSERT INTO Exp_DailyCash (IDDaily, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DailyPaid)
    SELECT OLD.IDDaily, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Exp_DailyCash (IDDaily, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, DailyPaid)
    SELECT NEW.IDDaily, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Exp_DailySub_On_insert ******
DROP TRIGGER IF EXISTS Exp_DailySub_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_DailySub_On_insert AFTER INSERT ON Exp_DailySub FOR EACH ROW
BEGIN
    ------- Exp_DailySub --- To Exp_Daily --------------------------------------
    UPDATE Exp_Daily SET
        Amount   = Amount   + NEW.AmountSub,
        VAmount  = VAmount  + NEW.VAmountSub
    WHERE IDDaily = NEW.IDDaily;
END;

--****** Trigger Exp_DailySub_On_update ******
DROP TRIGGER IF EXISTS Exp_DailySub_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_DailySub_On_update AFTER UPDATE ON Exp_DailySub FOR EACH ROW
BEGIN
    ------- Exp_DailySub --- To Exp_Daily --------------------------------------
    UPDATE Exp_Daily SET
        Amount   = Amount   + (NEW.AmountSub      - OLD.AmountSub),
        VAmount  = VAmount  + (NEW.VAmountSub    - OLD.VAmountSub)
    WHERE IDDaily = NEW.IDDaily;
END;

--****** Trigger Exp_DailySub_On_delete ******
DROP TRIGGER IF EXISTS Exp_DailySub_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_DailySub_On_delete AFTER DELETE ON Exp_DailySub FOR EACH ROW
BEGIN
    ------- Exp_DailySub --- To Exp_Daily --------------------------------------
    UPDATE Exp_Daily SET
        Amount   = Amount   - OLD.AmountSub,
        VAmount  = VAmount  - OLD.VAmountSub
    WHERE IDDaily = OLD.IDDaily;
END;

--****** Trigger Exp_MonthlySub_On_insert ******
DROP TRIGGER IF EXISTS Exp_MonthlySub_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_MonthlySub_On_insert AFTER INSERT ON Exp_MonthlySub FOR EACH ROW
BEGIN
    ------- Exp_MonthlySub --- To Exp_Monthly --------------------------------------
    UPDATE Exp_Monthly SET
        Amount   = Amount   + NEW.AmountSub,
        VAmount  = VAmount  + NEW.VAmountSub,
        Discount = Discount + NEW.DiscountSub,
        Total    = Total    + NEW.TotalSub,
        Paid     = Paid     + NEW.PaidSub,
        Balance  = Balance  + NEW.BalanceSub
    WHERE IDMonthly = NEW.IDMonthly;

    ------- Exp_MonthlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Monthly     = Exp_Monthly     + NEW.AmountSub - NEW.DiscountSub,
        Exp_MonthlyVat  = Exp_MonthlyVat  + NEW.VAmountSub,
        Exp_MonthlyPaid = Exp_MonthlyPaid + NEW.PaidSub
    WHERE IDDate = NEW.IDD;

    ------- Exp_MonthlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_MonthlyPaid = Exp_MonthlyPaid + NEW.PaidSub WHERE IDPaid = NEW.IDPaid;

    ------- Exp_MonthlySub --- To Exp_MonthlyCash --------------------------------------
    INSERT INTO Exp_MonthlyCash (IDMonthlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, MonthlyPaid)
    SELECT NEW.IDMonthlySub, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.PaidSub WHERE NEW.PaidSub <> 0;
END;

--****** Trigger Exp_MonthlySub_On_update ******
DROP TRIGGER IF EXISTS Exp_MonthlySub_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_MonthlySub_On_update AFTER UPDATE ON Exp_MonthlySub FOR EACH ROW
BEGIN
    ------- Exp_MonthlySub --- To Exp_Monthly --------------------------------------
    UPDATE Exp_Monthly SET
        Amount   = Amount   + (NEW.AmountSub   - OLD.AmountSub),
        VAmount  = VAmount  + (NEW.VAmountSub  - OLD.VAmountSub),
        Discount = Discount + (NEW.DiscountSub - OLD.DiscountSub),
        Total    = Total    + (NEW.TotalSub    - OLD.TotalSub),
        Paid     = Paid     + (NEW.PaidSub     - OLD.PaidSub),
        Balance  = Balance  + (NEW.BalanceSub  - OLD.BalanceSub)
    WHERE IDMonthly = NEW.IDMonthly;

    ------- Exp_MonthlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Monthly     = Exp_Monthly     - OLD.AmountSub + OLD.DiscountSub,
        Exp_MonthlyVat  = Exp_MonthlyVat  - OLD.VAmountSub,
        Exp_MonthlyPaid = Exp_MonthlyPaid - OLD.PaidSub
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Exp_Monthly     = Exp_Monthly     + NEW.AmountSub - NEW.DiscountSub,
        Exp_MonthlyVat  = Exp_MonthlyVat  + NEW.VAmountSub,
        Exp_MonthlyPaid = Exp_MonthlyPaid + NEW.PaidSub
    WHERE IDDate = NEW.IDD;

    ------- Exp_MonthlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_MonthlyPaid = Exp_MonthlyPaid + NEW.PaidSub - OLD.PaidSub WHERE IDPaid = NEW.IDPaid;

    ------- Exp_MonthlySub --- To Exp_MonthlyCash --------------------------------------
    INSERT INTO Exp_MonthlyCash (IDMonthlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, MonthlyPaid)
    SELECT OLD.IDMonthlySub, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.PaidSub
    WHERE NEW.PaidSub <> OLD.PaidSub OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Exp_MonthlyCash (IDMonthlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, MonthlyPaid)
    SELECT NEW.IDMonthlySub, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.PaidSub
    WHERE NEW.PaidSub <> OLD.PaidSub OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Exp_MonthlySub_On_delete ******
DROP TRIGGER IF EXISTS Exp_MonthlySub_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_MonthlySub_On_delete AFTER DELETE ON Exp_MonthlySub FOR EACH ROW
BEGIN
    ------- Exp_MonthlySub --- To Exp_Monthly --------------------------------------
    UPDATE Exp_Monthly SET
        Amount   = Amount   - OLD.AmountSub,
        VAmount  = VAmount  - OLD.VAmountSub,
        Discount = Discount - OLD.DiscountSub,
        Total    = Total    - OLD.TotalSub,
        Paid     = Paid     - OLD.PaidSub,
        Balance  = Balance  - OLD.BalanceSub
    WHERE IDMonthly = OLD.IDMonthly;

    ------- Exp_MonthlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Monthly     = Exp_Monthly     - OLD.AmountSub + OLD.DiscountSub,
        Exp_MonthlyVat  = Exp_MonthlyVat  - OLD.VAmountSub,
        Exp_MonthlyPaid = Exp_MonthlyPaid - OLD.PaidSub
    WHERE IDDate = OLD.IDD;

    ------- Exp_MonthlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_MonthlyPaid = Exp_MonthlyPaid - OLD.PaidSub WHERE IDPaid = OLD.IDPaid;

    ------- Exp_MonthlySub --- To Exp_MonthlyCash --------------------------------------
    INSERT INTO Exp_MonthlyCash (IDMonthlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, MonthlyPaid)
    VALUES (OLD.IDMonthlySub, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.PaidSub);
END;

-- Exp_Employee: 7 commission components ? Com_Main per-day delta
--****** Trigger Exp_Employee_On_insert ******
DROP TRIGGER IF EXISTS Exp_Employee_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_Employee_On_insert AFTER INSERT ON Exp_Employee FOR EACH ROW
BEGIN
    ------- Exp_Employee --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Emp_Producer    = Emp_Producer    + NEW.Producer,
        Emp_Director    = Emp_Director    + NEW.Director,
        Emp_Executor    = Emp_Executor    + NEW.Executor,
        Emp_Helper      = Emp_Helper      + NEW.Helper,
        Emp_Commission  = Emp_Commission  + NEW.Commission,
        Emp_Extra       = Emp_Extra       + NEW.Extra,
        Emp_Old_Balance = Emp_Old_Balance + NEW.Old_Balance
    WHERE IDDate = NEW.IDD;
END;

--****** Trigger Exp_Employee_On_delete ******
DROP TRIGGER IF EXISTS Exp_Employee_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_Employee_On_delete AFTER DELETE ON Exp_Employee FOR EACH ROW
BEGIN
    ------- Exp_Employee --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Emp_Producer    = Emp_Producer    - OLD.Producer,
        Emp_Director    = Emp_Director    - OLD.Director,
        Emp_Executor    = Emp_Executor    - OLD.Executor,
        Emp_Helper      = Emp_Helper      - OLD.Helper,
        Emp_Commission  = Emp_Commission  - OLD.Commission,
        Emp_Extra       = Emp_Extra       - OLD.Extra,
        Emp_Old_Balance = Emp_Old_Balance - OLD.Old_Balance
    WHERE IDDate = OLD.IDD;
END;

--****** Trigger Exp_Employee_On_update ******
DROP TRIGGER IF EXISTS Exp_Employee_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_Employee_On_update AFTER UPDATE ON Exp_Employee FOR EACH ROW
BEGIN
    ------- Exp_Employee --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Emp_Producer    = Emp_Producer    - OLD.Producer,
        Emp_Director    = Emp_Director    - OLD.Director,
        Emp_Executor    = Emp_Executor    - OLD.Executor,
        Emp_Helper      = Emp_Helper      - OLD.Helper,
        Emp_Commission  = Emp_Commission  - OLD.Commission,
        Emp_Extra       = Emp_Extra       - OLD.Extra,
        Emp_Old_Balance = Emp_Old_Balance - OLD.Old_Balance
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Emp_Producer    = Emp_Producer    + NEW.Producer,
        Emp_Director    = Emp_Director    + NEW.Director,
        Emp_Executor    = Emp_Executor    + NEW.Executor,
        Emp_Helper      = Emp_Helper      + NEW.Helper,
        Emp_Commission  = Emp_Commission  + NEW.Commission,
        Emp_Extra       = Emp_Extra       + NEW.Extra,
        Emp_Old_Balance = Emp_Old_Balance + NEW.Old_Balance
    WHERE IDDate = NEW.IDD;
END;

-- Exp_EmpSalary ? Com_Main (per-day Emp_Salary delta)
--****** Trigger Exp_EmpSalary_On_insert ******
DROP TRIGGER IF EXISTS Exp_EmpSalary_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_EmpSalary_On_insert AFTER INSERT ON Exp_EmpSalary FOR EACH ROW
BEGIN
    ------- Exp_EmpSalary --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Salary = Emp_Salary + NEW.Salary WHERE IDDate = NEW.IDD;
END;

--****** Trigger Exp_EmpSalary_On_delete ******
DROP TRIGGER IF EXISTS Exp_EmpSalary_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_EmpSalary_On_delete AFTER DELETE ON Exp_EmpSalary FOR EACH ROW
BEGIN
    ------- Exp_EmpSalary --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Salary = Emp_Salary - OLD.Salary WHERE IDDate = OLD.IDD;
END;

--****** Trigger Exp_EmpSalary_On_update ******
DROP TRIGGER IF EXISTS Exp_EmpSalary_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_EmpSalary_On_update AFTER UPDATE ON Exp_EmpSalary FOR EACH ROW
BEGIN
    ------- Exp_EmpSalary --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Salary = Emp_Salary - OLD.Salary WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Emp_Salary = Emp_Salary + NEW.Salary WHERE IDDate = NEW.IDD;
END;

-- Exp_EmpOverTime ? Com_Main (per-day Emp_OverTime delta)
--****** Trigger Exp_EmpOverTime_On_insert ******
DROP TRIGGER IF EXISTS Exp_EmpOverTime_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_EmpOverTime_On_insert AFTER INSERT ON Exp_EmpOverTime FOR EACH ROW
BEGIN
    ------- Exp_EmpOverTime --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_OverTime = Emp_OverTime + NEW.OverTime WHERE IDDate = NEW.IDD;
END;

--****** Trigger Exp_EmpOverTime_On_delete ******
DROP TRIGGER IF EXISTS Exp_EmpOverTime_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_EmpOverTime_On_delete AFTER DELETE ON Exp_EmpOverTime FOR EACH ROW
BEGIN
    ------- Exp_EmpOverTime --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_OverTime = Emp_OverTime - OLD.OverTime WHERE IDDate = OLD.IDD;
END;

--****** Trigger Exp_EmpOverTime_On_update ******
DROP TRIGGER IF EXISTS Exp_EmpOverTime_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_EmpOverTime_On_update AFTER UPDATE ON Exp_EmpOverTime FOR EACH ROW
BEGIN
    ------- Exp_EmpOverTime --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_OverTime = Emp_OverTime - OLD.OverTime WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Emp_OverTime = Emp_OverTime + NEW.OverTime WHERE IDDate = NEW.IDD;
END;

--****** Trigger Exp_EmpPaid_Cash_On_update ******
DROP TRIGGER IF EXISTS Exp_EmpPaid_Cash_On_update;
--****** Trigger Exp_EmpPaid_Cash_On_delete ******
DROP TRIGGER IF EXISTS Exp_EmpPaid_Cash_On_delete;

--****** Trigger Exp_EmpPaid_On_insert ******
DROP TRIGGER IF EXISTS Exp_EmpPaid_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_EmpPaid_On_insert AFTER INSERT ON Exp_EmpPaid FOR EACH ROW
BEGIN
    ------- Exp_EmpPaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Paid = Emp_Paid + NEW.Paid WHERE IDDate = NEW.IDD;

    ------- Exp_EmpPaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Emp_Paid = Emp_Paid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Exp_EmpPaid --- To Exp_EmpCash --------------------------------------
    INSERT INTO Exp_EmpCash (IDEmpPaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, EmpPaid)
    SELECT NEW.IDEmpPaid, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid WHERE NEW.Paid <> 0;
END;

--****** Trigger Exp_EmpPaid_On_delete ******
DROP TRIGGER IF EXISTS Exp_EmpPaid_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_EmpPaid_On_delete AFTER DELETE ON Exp_EmpPaid FOR EACH ROW
BEGIN
    ------- Exp_EmpPaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Paid = Emp_Paid - OLD.Paid WHERE IDDate = OLD.IDD;

    ------- Exp_EmpPaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Emp_Paid = Emp_Paid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Exp_EmpPaid --- To Exp_EmpCash --------------------------------------
    INSERT INTO Exp_EmpCash (IDEmpPaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, EmpPaid)
    SELECT OLD.IDEmpPaid, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid WHERE OLD.Paid <> 0;
END;

--****** Trigger Exp_EmpPaid_On_update ******
DROP TRIGGER IF EXISTS Exp_EmpPaid_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_EmpPaid_On_update AFTER UPDATE ON Exp_EmpPaid FOR EACH ROW
BEGIN
    ------- Exp_EmpPaid --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Emp_Paid = Emp_Paid - OLD.Paid WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET Emp_Paid = Emp_Paid + NEW.Paid WHERE IDDate = NEW.IDD;

    ------- Exp_EmpPaid --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Emp_Paid = Emp_Paid + NEW.Paid - OLD.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Exp_EmpPaid --- To Exp_EmpCash --------------------------------------
    INSERT INTO Exp_EmpCash (IDEmpPaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, EmpPaid)
    SELECT OLD.IDEmpPaid, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Exp_EmpCash (IDEmpPaid, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, EmpPaid)
    SELECT NEW.IDEmpPaid, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Exp_YearlySub_On_insert ******
DROP TRIGGER IF EXISTS Exp_YearlySub_On_insert;
CREATE TRIGGER IF NOT EXISTS Exp_YearlySub_On_insert AFTER INSERT ON Exp_YearlySub FOR EACH ROW
BEGIN
    ------- Exp_YearlySub --- To Exp_Yearly --------------------------------------
    UPDATE Exp_Yearly SET
        Amount   = Amount   + NEW.AmountSub,
        VAmount  = VAmount  + NEW.VAmountSub,
        Discount = Discount + NEW.DiscountSub,
        Total    = Total    + NEW.TotalSub,
        Paid     = Paid     + NEW.PaidSub,
        Balance  = Balance  + NEW.BalanceSub
    WHERE IDYearly = NEW.IDYearly;

    ------- Exp_YearlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Yearly     = Exp_Yearly     + NEW.AmountSub - NEW.DiscountSub,
        Exp_YearlyVat  = Exp_YearlyVat  + NEW.VAmountSub,
        Exp_YearlyPaid = Exp_YearlyPaid + NEW.PaidSub
    WHERE IDDate = NEW.IDD;

    ------- Exp_YearlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_YearlyPaid = Exp_YearlyPaid + NEW.PaidSub WHERE IDPaid = NEW.IDPaid;

    ------- Exp_YearlySub --- To Exp_YearlyCash --------------------------------------
    INSERT INTO Exp_YearlyCash (IDYearlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid)
    SELECT NEW.IDYearlySub, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.PaidSub WHERE NEW.PaidSub <> 0;
END;

--****** Trigger Exp_YearlySub_On_update ******
DROP TRIGGER IF EXISTS Exp_YearlySub_On_update;
CREATE TRIGGER IF NOT EXISTS Exp_YearlySub_On_update AFTER UPDATE ON Exp_YearlySub FOR EACH ROW
BEGIN
    ------- Exp_YearlySub --- To Exp_Yearly --------------------------------------
    UPDATE Exp_Yearly SET
        Amount   = Amount   + (NEW.AmountSub   - OLD.AmountSub),
        VAmount  = VAmount  + (NEW.VAmountSub  - OLD.VAmountSub),
        Discount = Discount + (NEW.DiscountSub - OLD.DiscountSub),
        Total    = Total    + (NEW.TotalSub    - OLD.TotalSub),
        Paid     = Paid     + (NEW.PaidSub     - OLD.PaidSub),
        Balance  = Balance  + (NEW.BalanceSub  - OLD.BalanceSub)
    WHERE IDYearly = NEW.IDYearly;

    ------- Exp_YearlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Yearly     = Exp_Yearly     - OLD.AmountSub + OLD.DiscountSub,
        Exp_YearlyVat  = Exp_YearlyVat  - OLD.VAmountSub,
        Exp_YearlyPaid = Exp_YearlyPaid - OLD.PaidSub
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Exp_Yearly     = Exp_Yearly     + NEW.AmountSub - NEW.DiscountSub,
        Exp_YearlyVat  = Exp_YearlyVat  + NEW.VAmountSub,
        Exp_YearlyPaid = Exp_YearlyPaid + NEW.PaidSub
    WHERE IDDate = NEW.IDD;

    ------- Exp_YearlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_YearlyPaid = Exp_YearlyPaid + NEW.PaidSub - OLD.PaidSub WHERE IDPaid = NEW.IDPaid;

    ------- Exp_YearlySub --- To Exp_YearlyCash --------------------------------------
    INSERT INTO Exp_YearlyCash (IDYearlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid)
    SELECT OLD.IDYearlySub, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.PaidSub
    WHERE NEW.PaidSub <> OLD.PaidSub OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Exp_YearlyCash (IDYearlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid)
    SELECT NEW.IDYearlySub, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.PaidSub
    WHERE NEW.PaidSub <> OLD.PaidSub OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Exp_YearlySub_On_delete ******
DROP TRIGGER IF EXISTS Exp_YearlySub_On_delete;
CREATE TRIGGER IF NOT EXISTS Exp_YearlySub_On_delete AFTER DELETE ON Exp_YearlySub FOR EACH ROW
BEGIN
    ------- Exp_YearlySub --- To Exp_Yearly --------------------------------------
    UPDATE Exp_Yearly SET
        Amount   = Amount   - OLD.AmountSub,
        VAmount  = VAmount  - OLD.VAmountSub,
        Discount = Discount - OLD.DiscountSub,
        Total    = Total    - OLD.TotalSub,
        Paid     = Paid     - OLD.PaidSub,
        Balance  = Balance  - OLD.BalanceSub
    WHERE IDYearly = OLD.IDYearly;

    ------- Exp_YearlySub --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Exp_Yearly     = Exp_Yearly     - OLD.AmountSub + OLD.DiscountSub,
        Exp_YearlyVat  = Exp_YearlyVat  - OLD.VAmountSub,
        Exp_YearlyPaid = Exp_YearlyPaid - OLD.PaidSub
    WHERE IDDate = OLD.IDD;

    ------- Exp_YearlySub --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Exp_YearlyPaid = Exp_YearlyPaid - OLD.PaidSub WHERE IDPaid = OLD.IDPaid;

    ------- Exp_YearlySub --- To Exp_YearlyCash --------------------------------------
    INSERT INTO Exp_YearlyCash (IDYearlySub, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, YearlyPaid)
    VALUES (OLD.IDYearlySub, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.PaidSub);
END;

-- ====== Prod.sql ======
-- Prod_Category
CREATE TABLE IF NOT EXISTS `Prod_Category` (
    `IDCategory`   INTEGER        PRIMARY KEY AUTOINCREMENT,
    `CategoryName` TEXT           NULL,
    `OrdNo`        INTEGER        NULL
);

-- Prod_Item
CREATE TABLE IF NOT EXISTS `Prod_Item` (
    `IDItem`     INTEGER        PRIMARY KEY AUTOINCREMENT,
    `Cat_PartA`  TEXT           NULL,
    `Cat_PartB`  TEXT           NULL,
    `IDCategory` INTEGER        NULL,
    `Item`       TEXT           ,
    FOREIGN KEY (`IDCategory`) REFERENCES `Prod_Category` (`IDCategory`)
);

-- Prod_Product
CREATE TABLE IF NOT EXISTS `Prod_Product` (
    `IDProduct`  INTEGER        PRIMARY KEY AUTOINCREMENT,
    `IDP`        INTEGER        NOT NULL,
    `Barcode`    TEXT           NULL,
    `IDItem`     INTEGER        NOT NULL,
    `Type`       TEXT           NULL,
    `Company`    TEXT           NULL,
    `Code`       TEXT           NULL,
    `Model`      TEXT           NULL,
    `Vat`        REAL           DEFAULT (0) NULL,
    `Unit`       REAL           DEFAULT (1) NULL,
    `P_Rate`     REAL           DEFAULT (0) NULL,
    `Margin`     REAL           DEFAULT (0) NULL,
    `M_Rate`     REAL           DEFAULT (0) NULL,
    `S_Rate`     REAL           DEFAULT (0) NULL,
    `B_Qty`      REAL           DEFAULT (0) NULL,
    `BP_Rate`    REAL           DEFAULT (0) NULL,
    `BS_Rate`    REAL           DEFAULT (0) NULL,
    `R_Qty`      REAL           DEFAULT (0) NULL,
    `RS_Rate`    REAL           DEFAULT (0) NULL,
    `W_Qty`      REAL           DEFAULT (0) NULL,
    `WS_Rate`    REAL           DEFAULT (0) NULL,
    `Req_Qty`    INTEGER        DEFAULT (5) NULL,
    `Order_Box`  REAL           DEFAULT (1) NULL,
    `Open_Stock` REAL           DEFAULT (0) NULL,
    `Purchase`   REAL           DEFAULT (0) NULL,
    `Sale`       REAL           DEFAULT (0) NULL,
    `Work`       REAL           DEFAULT (0) NULL,
    `Damage`     REAL           DEFAULT (0) NULL,
    `Correction` REAL           DEFAULT (0) NULL,
    `Dis`        INTEGER        DEFAULT (0) NULL,
    `Seasons`    INTEGER        DEFAULT (0) NULL,
    `Location`   TEXT           NULL,
    `IDSupplier` INTEGER        DEFAULT (1) NULL,
    `RP_Rate`    REAL           ,
    `WP_Rate`    REAL           ,
    `Order_Unit` REAL           ,
    `Stock`      REAL           ,
    FOREIGN KEY (`IDItem`) REFERENCES `Prod_Item` (`IDItem`)
);

-- Prod_Image
CREATE TABLE IF NOT EXISTS `Prod_Image` (
    `IDImage`   INTEGER        PRIMARY KEY AUTOINCREMENT,
    `IDProduct` INTEGER        NOT NULL,
    `Image1`    BLOB           NULL,
    `Image2`    BLOB           NULL,
    FOREIGN KEY (`IDProduct`) REFERENCES `Prod_Product` (`IDProduct`) ON DELETE CASCADE
);

-- ============================================
-- Prod_OpenStock Table
-- ============================================
CREATE TABLE IF NOT EXISTS Prod_OpenStock (
    IDOpenStock INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD         INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    IDSupplier  INTEGER NOT NULL,
    Bill_No     TEXT    DEFAULT NULL,
    TAM         REAL    DEFAULT 0.0,
    Discount    REAL    DEFAULT 0.0,
    Paid        REAL    DEFAULT 0.0,
    Lock        INTEGER DEFAULT 0,
    Pending     INTEGER DEFAULT 0,
    "Return"    INTEGER DEFAULT 0,
    Pay         INTEGER DEFAULT 0,
    Vat         REAL    DEFAULT NULL,
    VAmount     REAL    DEFAULT 0.0,
    FOCAmount   REAL    DEFAULT 0.0,
    OAmount     REAL,
    OVAmount    REAL,
    Balance     REAL
);
-- Prod_OpenStock triggers
CREATE TRIGGER IF NOT EXISTS Prod_OpenStock_after_delete
AFTER DELETE ON Prod_OpenStock
BEGIN
    ------- Prod_OpenStock --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Prod_OpenStock     = Prod_OpenStock     - (OLD.TAM - OLD.Discount),
        Prod_OpenStockPaid = Prod_OpenStockPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Prod_OpenStock --- To Prod_OpenStockCash --------------------------------------
    DELETE FROM Prod_OpenStockCash WHERE IDOpenStock = OLD.IDOpenStock;
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStock_after_insert
AFTER INSERT ON Prod_OpenStock
BEGIN
    ------- Prod_OpenStock --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Prod_OpenStock     = Prod_OpenStock     + (NEW.TAM - NEW.Discount),
        Prod_OpenStockPaid = Prod_OpenStockPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Prod_OpenStock --- To Prod_OpenStockCash --------------------------------------
    INSERT INTO Prod_OpenStockCash (IDOpenStock, IDLogin, IDCashier, IDPaid, OStock_Paid)
    SELECT NEW.IDOpenStock, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Prod_OpenStockCash
        WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStock_after_update
AFTER UPDATE ON Prod_OpenStock
BEGIN

    ------- Prod_OpenStock --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Prod_OpenStock = Prod_OpenStock - (OLD.TAM - OLD.Discount),
        Prod_OpenStockPaid = Prod_OpenStockPaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Prod_OpenStock = Prod_OpenStock + (NEW.TAM - NEW.Discount),
        Prod_OpenStockPaid = Prod_OpenStockPaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;
    ------- Prod_OpenStock --- To Prod_OpenStockCash --------------------------------------
    UPDATE Prod_OpenStockCash SET OStock_Paid = OStock_Paid + NEW.Paid - OLD.Paid
    WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier;
    INSERT INTO Prod_OpenStockCash (IDOpenStock, IDLogin, IDCashier, IDPaid, OStock_Paid)
    SELECT NEW.IDOpenStock, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid - OLD.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Prod_OpenStockCash
        WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

-- Prod_OpenStockCash Table
CREATE TABLE IF NOT EXISTS Prod_OpenStockCash (
    IDOpenStockCash  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDOpenStock      INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL,
    IDCashier        INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    OStock_Paid      REAL    DEFAULT 0.0,
    OStock_ExpPaid   REAL    DEFAULT 0.0,
    FOREIGN KEY (IDOpenStock) REFERENCES Prod_OpenStock (IDOpenStock) ON DELETE CASCADE
);

-- Prod_OpenStockCash triggers
CREATE TRIGGER IF NOT EXISTS Prod_OpenStockCash_after_delete
AFTER DELETE ON Prod_OpenStockCash
BEGIN
    ------- Prod_OpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_OpenStockPaid = Prod_OpenStockPaid + OLD.OStock_Paid
    WHERE IDPaid = OLD.IDPaid AND IDCashier = OLD.IDCashier;
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStockCash_after_insert
AFTER INSERT ON Prod_OpenStockCash
BEGIN
    ------- Prod_OpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_OpenStockPaid = Prod_OpenStockPaid - NEW.OStock_Paid
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_OpenStockPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.OStock_Paid);
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStockCash_after_update
AFTER UPDATE ON Prod_OpenStockCash
BEGIN
    ------- Prod_OpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_OpenStockPaid = Prod_OpenStockPaid - (NEW.OStock_Paid - OLD.OStock_Paid)
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_OpenStockPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.OStock_Paid);
END;

-- Prod_OpenStockSub Table
CREATE TABLE IF NOT EXISTS Prod_OpenStockSub (
    IDOpenStockSub INTEGER PRIMARY KEY AUTOINCREMENT,
    IDOpenStock    INTEGER NOT NULL,
    IDProduct      INTEGER NOT NULL,
    Qty_Box        REAL    DEFAULT NULL,
    Qty_Unit       REAL    DEFAULT NULL,
    Rate_Box       REAL    DEFAULT 0.0,
    Amount         REAL    DEFAULT 0.0,
    Discount       REAL    DEFAULT 0.0,
    VAT            REAL    DEFAULT 0.0,
    VAmountSub     REAL    DEFAULT 0.0,
    FOCAmountSub   REAL    DEFAULT 0.0,
    Type           TEXT    DEFAULT NULL,
    IDSupplier     INTEGER DEFAULT NULL,
    P_Rate         REAL    DEFAULT 0.0,
    S_Rate         REAL    DEFAULT 0.0,
    B_Qty          REAL    DEFAULT 0.0,
    BS_Rate        REAL    DEFAULT 0.0,
    R_Qty          REAL    DEFAULT 0.0,
    RS_Rate        REAL    DEFAULT 0.0,
    Ret_Qty        REAL    DEFAULT 0.0,
    FOC            INTEGER DEFAULT 0,
    FOREIGN KEY (IDOpenStock) REFERENCES Prod_OpenStock (IDOpenStock) ON DELETE CASCADE
);

-- Prod_OpenStockSub triggers
CREATE TRIGGER IF NOT EXISTS Prod_OpenStockSub_after_delete
AFTER DELETE ON Prod_OpenStockSub
BEGIN
    ------- Prod_OpenStockSub --- To Prod_OpenStock --------------------------------------
    UPDATE Prod_OpenStock SET TAM = TAM - OLD.Amount, VAmount = VAmount - OLD.VAmountSub, FOCAmount = FOCAmount - OLD.FOCAmountSub
    WHERE IDOpenStock = OLD.IDOpenStock;
    ------- Prod_OpenStockSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Open_Stock = Open_Stock - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStockSub_after_insert
AFTER INSERT ON Prod_OpenStockSub
BEGIN
    ------- Prod_OpenStockSub --- To Prod_OpenStock --------------------------------------
    UPDATE Prod_OpenStock SET TAM = TAM + NEW.Amount, VAmount = VAmount + NEW.VAmountSub, FOCAmount = FOCAmount + NEW.FOCAmountSub
    WHERE IDOpenStock = NEW.IDOpenStock;
    ------- Prod_OpenStockSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET
        Open_Stock = Open_Stock + NEW.Qty_Unit, B_Qty = NEW.B_Qty, BP_Rate = NEW.Rate_Box,
        BS_Rate = NEW.BS_Rate, P_Rate = NEW.P_Rate, S_Rate = NEW.S_Rate,
        R_Qty = NEW.R_Qty, RS_Rate = NEW.RS_Rate, Type = NEW.Type, IDSupplier = NEW.IDSupplier
    WHERE IDProduct = NEW.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_OpenStockSub_after_update
AFTER UPDATE ON Prod_OpenStockSub
BEGIN
    ------- Prod_OpenStockSub --- To Prod_OpenStock --------------------------------------
    UPDATE Prod_OpenStock SET
        TAM = TAM + (NEW.Amount - OLD.Amount), VAmount = VAmount + (NEW.VAmountSub - OLD.VAmountSub),
        FOCAmount = FOCAmount + (NEW.FOCAmountSub - OLD.FOCAmountSub)
    WHERE IDOpenStock = NEW.IDOpenStock;
    ------- Prod_OpenStockSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET
        Open_Stock = Open_Stock + NEW.Qty_Unit, B_Qty = NEW.B_Qty, BP_Rate = NEW.Rate_Box,
        BS_Rate = NEW.BS_Rate, P_Rate = NEW.P_Rate, S_Rate = NEW.S_Rate,
        R_Qty = NEW.R_Qty, RS_Rate = NEW.RS_Rate, Type = NEW.Type, IDSupplier = NEW.IDSupplier
    WHERE IDProduct = NEW.IDProduct;
    UPDATE Prod_Product SET Open_Stock = Open_Stock - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

-- Prod_Order Table
CREATE TABLE IF NOT EXISTS Prod_Order (
    IDOrder        INTEGER PRIMARY KEY AUTOINCREMENT,
    Project_No     TEXT    DEFAULT NULL,
    VatNo          TEXT    DEFAULT NULL,
    IDSupplier     INTEGER NOT NULL,
    Supplier_VatNo TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Description    TEXT    DEFAULT NULL,
    TAM            REAL    DEFAULT 0.0,
    Paid           REAL    DEFAULT 0.0,
    Balance        REAL
);
-- Prod_OrderSub Table
CREATE TABLE IF NOT EXISTS Prod_OrderSub (
    IDOrderSub  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDOrder     INTEGER NOT NULL,
    IDProduct   INTEGER NOT NULL,
    IDP         INTEGER NOT NULL,
    Description TEXT    DEFAULT NULL,
    Type        TEXT    DEFAULT NULL,
    P_Rate      REAL    DEFAULT 0.0,
    B_Qty       REAL    DEFAULT 0.0,
    BP_Rate     REAL    DEFAULT 0.0,
    Order_Box   REAL    DEFAULT 0.0,
    Order_Unit  REAL    ,
    Amount      REAL    ,
    FOREIGN KEY (IDOrder) REFERENCES Prod_Order (IDOrder) ON DELETE CASCADE
);

-- Prod_Damage Table
CREATE TABLE IF NOT EXISTS Prod_Damage (
    IDDamage    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD         INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    IDSupplier  INTEGER NOT NULL,
    Bill_No     TEXT    DEFAULT NULL,
    Description TEXT    DEFAULT NULL,
    TAM         REAL    DEFAULT 0.0,
    Discount    REAL    DEFAULT 0.0,
    Vat         REAL    DEFAULT NULL,
    VAmount     REAL    DEFAULT 0.0,
    FOCAmount   REAL    DEFAULT 0.0,
    Paid        REAL    DEFAULT 0.0,
    Lock        INTEGER DEFAULT 0,
    Pending     INTEGER DEFAULT 0,
    "Return"    INTEGER DEFAULT 0,
    Pay         INTEGER DEFAULT 0,
    DAmount     REAL,
    DVAmount    REAL,
    Balance     REAL
);
-- Prod_Damage triggers
CREATE TRIGGER IF NOT EXISTS Prod_Damage_after_delete
AFTER DELETE ON Prod_Damage
BEGIN
    ------- Prod_Damage --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Prod_Damage = Prod_Damage - (OLD.TAM - OLD.Discount), Prod_DamagePaid = Prod_DamagePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Prod_Damage --- To Prod_DamageCash --------------------------------------
    DELETE FROM Prod_DamageCash WHERE IDDamage = OLD.IDDamage;
END;

CREATE TRIGGER IF NOT EXISTS Prod_Damage_after_insert
AFTER INSERT ON Prod_Damage
BEGIN
    ------- Prod_Damage --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Prod_Damage = Prod_Damage + (NEW.TAM - NEW.Discount), Prod_DamagePaid = Prod_DamagePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Prod_Damage --- To Prod_DamageCash --------------------------------------
    INSERT INTO Prod_DamageCash (IDDamage, IDLogin, IDCashier, IDPaid, Damage_Paid)
    SELECT NEW.IDDamage, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid
    WHERE NOT EXISTS (SELECT 1 FROM Prod_DamageCash WHERE IDDamage = NEW.IDDamage AND IDPaid = 1 AND IDCashier = NEW.IDCashier);
END;

CREATE TRIGGER IF NOT EXISTS Prod_Damage_after_update
AFTER UPDATE ON Prod_Damage
BEGIN

    ------- Prod_Damage --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Prod_Damage = Prod_Damage - (OLD.TAM - OLD.Discount),
        Prod_DamagePaid = Prod_DamagePaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Prod_Damage = Prod_Damage + (NEW.TAM - NEW.Discount),
        Prod_DamagePaid = Prod_DamagePaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;
    ------- Prod_Damage --- To Prod_DamageCash --------------------------------------
    UPDATE Prod_DamageCash SET Damage_Paid = Damage_Paid + NEW.Paid - OLD.Paid
    WHERE IDDamage = NEW.IDDamage AND IDPaid = 1 AND IDCashier = NEW.IDCashier;
    INSERT INTO Prod_DamageCash (IDDamage, IDLogin, IDCashier, IDPaid, Damage_Paid)
    SELECT NEW.IDDamage, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid - OLD.Paid
    WHERE NOT EXISTS (SELECT 1 FROM Prod_DamageCash WHERE IDDamage = NEW.IDDamage AND IDPaid = 1 AND IDCashier = NEW.IDCashier);
END;

-- Prod_DamageCash Table
CREATE TABLE IF NOT EXISTS Prod_DamageCash (
    IDDamageCash   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDamage       INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    Damage_Paid    REAL    DEFAULT 0.0,
    Damage_ExpPaid REAL    DEFAULT NULL,
    FOREIGN KEY (IDDamage) REFERENCES Prod_Damage (IDDamage) ON DELETE CASCADE
);

-- Prod_DamageCash triggers
CREATE TRIGGER IF NOT EXISTS Prod_DamageCash_after_delete
AFTER DELETE ON Prod_DamageCash
BEGIN
    ------- Prod_DamageCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_DamagePaid = Prod_DamagePaid + OLD.Damage_Paid
    WHERE IDPaid = OLD.IDPaid AND IDCashier = OLD.IDCashier;
END;

CREATE TRIGGER IF NOT EXISTS Prod_DamageCash_after_insert
AFTER INSERT ON Prod_DamageCash
BEGIN
    ------- Prod_DamageCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_DamagePaid = Prod_DamagePaid - NEW.Damage_Paid
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_DamagePaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Damage_Paid);
END;

CREATE TRIGGER IF NOT EXISTS Prod_DamageCash_after_update
AFTER UPDATE ON Prod_DamageCash
BEGIN
    ------- Prod_DamageCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_DamagePaid = Prod_DamagePaid - (NEW.Damage_Paid - OLD.Damage_Paid)
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_DamagePaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Damage_Paid);
END;

-- Prod_DamageSub Table
CREATE TABLE IF NOT EXISTS Prod_DamageSub (
    IDDamageSub  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDDamage     INTEGER NOT NULL,
    IDProduct    INTEGER NOT NULL,
    Qty_Box      REAL    DEFAULT NULL,
    Qty_Unit     REAL    DEFAULT NULL,
    Rate_Box     REAL    DEFAULT 0.0,
    Discount     REAL    DEFAULT 0.0,
    Amount       REAL    DEFAULT 0.0,
    VAT          REAL    DEFAULT 0.0,
    VAmountSub   REAL    DEFAULT 0.0,
    FOCAmountSub REAL    DEFAULT 0.0,
    Type         TEXT    DEFAULT NULL,
    IDSupplier   INTEGER DEFAULT NULL,
    P_Rate       REAL    DEFAULT 0.0,
    S_Rate       REAL    DEFAULT 0.0,
    B_Qty        REAL    DEFAULT 0.0,
    BS_Rate      REAL    DEFAULT 0.0,
    R_Qty        REAL    DEFAULT 0.0,
    RS_Rate      REAL    DEFAULT 0.0,
    Ret_Qty      REAL    DEFAULT 0.0,
    FOC          INTEGER DEFAULT 0,
    FOREIGN KEY (IDDamage) REFERENCES Prod_Damage (IDDamage) ON DELETE CASCADE
);

-- Prod_DamageSub triggers
CREATE TRIGGER IF NOT EXISTS Prod_DamageSub_after_delete
AFTER DELETE ON Prod_DamageSub
BEGIN
    ------- Prod_DamageSub --- To Prod_Damage --------------------------------------
    UPDATE Prod_Damage SET TAM = TAM - OLD.Amount, VAmount = VAmount - OLD.VAmountSub, FOCAmount = FOCAmount - OLD.FOCAmountSub
    WHERE IDDamage = OLD.IDDamage;
    ------- Prod_DamageSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Damage = Damage - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_DamageSub_after_insert
AFTER INSERT ON Prod_DamageSub
BEGIN
    ------- Prod_DamageSub --- To Prod_Damage --------------------------------------
    UPDATE Prod_Damage SET TAM = TAM + NEW.Amount, VAmount = VAmount + NEW.VAmountSub, FOCAmount = FOCAmount + NEW.FOCAmountSub
    WHERE IDDamage = NEW.IDDamage;
    ------- Prod_DamageSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Damage = Damage + NEW.Qty_Unit WHERE IDProduct = NEW.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_DamageSub_after_update
AFTER UPDATE ON Prod_DamageSub
BEGIN
    ------- Prod_DamageSub --- To Prod_Damage --------------------------------------
    UPDATE Prod_Damage SET TAM = TAM + (NEW.Amount - OLD.Amount), VAmount = VAmount + (NEW.VAmountSub - OLD.VAmountSub), FOCAmount = FOCAmount + (NEW.FOCAmountSub - OLD.FOCAmountSub)
    WHERE IDDamage = NEW.IDDamage;
    ------- Prod_DamageSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Damage = Damage + NEW.Qty_Unit WHERE IDProduct = NEW.IDProduct;
    UPDATE Prod_Product SET Damage = Damage - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

-- Prod_Correction Table
CREATE TABLE IF NOT EXISTS Prod_Correction (
    IDCorrection INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    IDSupplier   INTEGER NOT NULL,
    Bill_No      TEXT    DEFAULT NULL,
    Description  TEXT    DEFAULT NULL,
    TAM          REAL    DEFAULT 0.0,
    Discount     REAL    DEFAULT 0.0,
    Vat          REAL    DEFAULT NULL,
    VAmount      REAL    DEFAULT 0.0,
    FOCAmount    REAL    DEFAULT 0.0,
    Paid         REAL    DEFAULT 0.0,
    Lock         INTEGER DEFAULT 0,
    Pending      INTEGER DEFAULT 0,
    "Return"     INTEGER DEFAULT 0,
    Pay          INTEGER DEFAULT 0,
    CAmount      REAL,
    CVAmount     REAL,
    Balance      REAL
);
-- Prod_Correction triggers
CREATE TRIGGER IF NOT EXISTS Prod_Correction_after_delete
AFTER DELETE ON Prod_Correction
BEGIN
    ------- Prod_Correction --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Prod_Correction = Prod_Correction - (OLD.TAM - OLD.Discount), Prod_CorrectionPaid = Prod_CorrectionPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Prod_Correction --- To Prod_CorrectionCash --------------------------------------
    DELETE FROM Prod_CorrectionCash WHERE IDCorrection = OLD.IDCorrection;
END;

CREATE TRIGGER IF NOT EXISTS Prod_Correction_after_insert
AFTER INSERT ON Prod_Correction
BEGIN
    ------- Prod_Correction --- To Com_Main --------------------------------------
    UPDATE Com_Main SET Prod_Correction = Prod_Correction + (NEW.TAM - NEW.Discount), Prod_CorrectionPaid = Prod_CorrectionPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Prod_Correction --- To Prod_CorrectionCash --------------------------------------
    INSERT INTO Prod_CorrectionCash (IDCorrection, IDLogin, IDCashier, IDPaid, Correction_Paid)
    SELECT NEW.IDCorrection, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid
    WHERE NOT EXISTS (SELECT 1 FROM Prod_CorrectionCash WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier);
END;

CREATE TRIGGER IF NOT EXISTS Prod_Correction_after_update
AFTER UPDATE ON Prod_Correction
BEGIN

    ------- Prod_Correction --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Prod_Correction = Prod_Correction - (OLD.TAM - OLD.Discount),
        Prod_CorrectionPaid = Prod_CorrectionPaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Prod_Correction = Prod_Correction + (NEW.TAM - NEW.Discount),
        Prod_CorrectionPaid = Prod_CorrectionPaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;
    ------- Prod_Correction --- To Prod_CorrectionCash --------------------------------------
    UPDATE Prod_CorrectionCash SET Correction_Paid = Correction_Paid + NEW.Paid - OLD.Paid
    WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier;
    INSERT INTO Prod_CorrectionCash (IDCorrection, IDLogin, IDCashier, IDPaid, Correction_Paid)
    SELECT NEW.IDCorrection, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid - OLD.Paid
    WHERE NOT EXISTS (SELECT 1 FROM Prod_CorrectionCash WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier);
END;

-- Prod_CorrectionCash Table
CREATE TABLE IF NOT EXISTS Prod_CorrectionCash (
    IDCorrectionCash   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCorrection       INTEGER NOT NULL,
    IDLogin            INTEGER NOT NULL,
    IDCashier          INTEGER NOT NULL,
    IDPaid             INTEGER NOT NULL,
    Correction_Paid    REAL    DEFAULT 0.0,
    Correction_ExpPaid REAL    DEFAULT NULL,
    FOREIGN KEY (IDCorrection) REFERENCES Prod_Correction (IDCorrection) ON DELETE CASCADE
);

-- Prod_CorrectionCash triggers
CREATE TRIGGER IF NOT EXISTS Prod_CorrectionCash_after_delete
AFTER DELETE ON Prod_CorrectionCash
BEGIN
    ------- Prod_CorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_CorrectionPaid = Prod_CorrectionPaid + OLD.Correction_Paid
    WHERE IDPaid = OLD.IDPaid AND IDCashier = OLD.IDCashier;
END;

CREATE TRIGGER IF NOT EXISTS Prod_CorrectionCash_after_insert
AFTER INSERT ON Prod_CorrectionCash
BEGIN
    ------- Prod_CorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_CorrectionPaid = Prod_CorrectionPaid - NEW.Correction_Paid
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_CorrectionPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Correction_Paid);
END;

CREATE TRIGGER IF NOT EXISTS Prod_CorrectionCash_after_update
AFTER UPDATE ON Prod_CorrectionCash
BEGIN
    ------- Prod_CorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Prod_CorrectionPaid = Prod_CorrectionPaid - (NEW.Correction_Paid - OLD.Correction_Paid)
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Prod_CorrectionPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Correction_Paid);
END;

-- Prod_CorrectionSub Table
CREATE TABLE IF NOT EXISTS Prod_CorrectionSub (
    IDCorrectionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCorrection    INTEGER NOT NULL,
    IDProduct       INTEGER NOT NULL,
    Qty_Box         REAL    DEFAULT NULL,
    Qty_Unit        REAL    DEFAULT NULL,
    Rate_Box        REAL    DEFAULT 0.0,
    Discount        REAL    DEFAULT 0.0,
    Amount          REAL    DEFAULT 0.0,
    VAT             REAL    DEFAULT 0.0,
    VAmountSub      REAL    DEFAULT 0.0,
    FOCAmountSub    REAL    DEFAULT 0.0,
    Type            TEXT    DEFAULT NULL,
    IDSupplier      INTEGER DEFAULT NULL,
    P_Rate          REAL    DEFAULT 0.0,
    S_Rate          REAL    DEFAULT 0.0,
    B_Qty           REAL    DEFAULT 0.0,
    BS_Rate         REAL    DEFAULT 0.0,
    R_Qty           REAL    DEFAULT 0.0,
    RS_Rate         REAL    DEFAULT 0.0,
    Ret_Qty         REAL    DEFAULT 0.0,
    FOC             INTEGER DEFAULT 0,
    FOREIGN KEY (IDCorrection) REFERENCES Prod_Correction (IDCorrection) ON DELETE CASCADE
);

-- Prod_CorrectionSub triggers
CREATE TRIGGER IF NOT EXISTS Prod_CorrectionSub_after_delete
AFTER DELETE ON Prod_CorrectionSub
BEGIN
    ------- Prod_CorrectionSub --- To Prod_Correction --------------------------------------
    UPDATE Prod_Correction SET TAM = TAM - OLD.Amount, VAmount = VAmount - OLD.VAmountSub, FOCAmount = FOCAmount - OLD.FOCAmountSub
    WHERE IDCorrection = OLD.IDCorrection;
    ------- Prod_CorrectionSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Correction = Correction - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_CorrectionSub_after_insert
AFTER INSERT ON Prod_CorrectionSub
BEGIN
    ------- Prod_CorrectionSub --- To Prod_Correction --------------------------------------
    UPDATE Prod_Correction SET TAM = TAM + NEW.Amount, VAmount = VAmount + NEW.VAmountSub, FOCAmount = FOCAmount + NEW.FOCAmountSub
    WHERE IDCorrection = NEW.IDCorrection;
    ------- Prod_CorrectionSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Correction = Correction + NEW.Qty_Unit WHERE IDProduct = NEW.IDProduct;
END;

CREATE TRIGGER IF NOT EXISTS Prod_CorrectionSub_after_update
AFTER UPDATE ON Prod_CorrectionSub
BEGIN
    ------- Prod_CorrectionSub --- To Prod_Correction --------------------------------------
    UPDATE Prod_Correction SET TAM = TAM + (NEW.Amount - OLD.Amount), VAmount = VAmount + (NEW.VAmountSub - OLD.VAmountSub), FOCAmount = FOCAmount + (NEW.FOCAmountSub - OLD.FOCAmountSub)
    WHERE IDCorrection = NEW.IDCorrection;
    ------- Prod_CorrectionSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET Correction = Correction + NEW.Qty_Unit WHERE IDProduct = NEW.IDProduct;
    UPDATE Prod_Product SET Correction = Correction - OLD.Qty_Unit WHERE IDProduct = OLD.IDProduct;
END;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_Prod_Item_IDCategory       ON Prod_Item (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Prod_Product_IDItem        ON Prod_Product (IDItem);
CREATE INDEX IF NOT EXISTS idx_Prod_Product_Barcode       ON Prod_Product (Barcode);
CREATE INDEX IF NOT EXISTS idx_Prod_Product_IDSupplier     ON Prod_Product (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Prod_Image_IDProduct        ON Prod_Image (IDProduct);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStock_IDD          ON Prod_OpenStock (IDD);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStock_IDSupplier   ON Prod_OpenStock (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStockCash_IDOpenStock ON Prod_OpenStockCash (IDOpenStock);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStockCash_IDPaid    ON Prod_OpenStockCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStockCash_IDCashier ON Prod_OpenStockCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStockSub_IDOpenStock ON Prod_OpenStockSub (IDOpenStock);
CREATE INDEX IF NOT EXISTS idx_Prod_OpenStockSub_IDProduct  ON Prod_OpenStockSub (IDProduct);
CREATE INDEX IF NOT EXISTS idx_Prod_Order_IDSupplier        ON Prod_Order (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Prod_Order_IDD               ON Prod_Order (IDD);
CREATE INDEX IF NOT EXISTS idx_Prod_OrderSub_IDOrder         ON Prod_OrderSub (IDOrder);
CREATE INDEX IF NOT EXISTS idx_Prod_OrderSub_IDProduct       ON Prod_OrderSub (IDProduct);
CREATE INDEX IF NOT EXISTS idx_Prod_Damage_IDD               ON Prod_Damage (IDD);
CREATE INDEX IF NOT EXISTS idx_Prod_Damage_IDSupplier        ON Prod_Damage (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Prod_DamageCash_IDDamage       ON Prod_DamageCash (IDDamage);
CREATE INDEX IF NOT EXISTS idx_Prod_DamageCash_IDPaid         ON Prod_DamageCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Prod_DamageCash_IDCashier      ON Prod_DamageCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Prod_DamageSub_IDDamage        ON Prod_DamageSub (IDDamage);
CREATE INDEX IF NOT EXISTS idx_Prod_DamageSub_IDProduct       ON Prod_DamageSub (IDProduct);
CREATE INDEX IF NOT EXISTS idx_Prod_Correction_IDD            ON Prod_Correction (IDD);
CREATE INDEX IF NOT EXISTS idx_Prod_Correction_IDSupplier     ON Prod_Correction (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Prod_CorrectionCash_IDCorrection ON Prod_CorrectionCash (IDCorrection);
CREATE INDEX IF NOT EXISTS idx_Prod_CorrectionCash_IDPaid     ON Prod_CorrectionCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Prod_CorrectionCash_IDCashier  ON Prod_CorrectionCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Prod_CorrectionSub_IDCorrection ON Prod_CorrectionSub (IDCorrection);
CREATE INDEX IF NOT EXISTS idx_Prod_CorrectionSub_IDProduct   ON Prod_CorrectionSub (IDProduct);

-- ====== Bulk_Prod.sql ======
-- Bulk_ProdCategory
CREATE TABLE IF NOT EXISTS `Bulk_ProdCategory` (
    `IDCategory`   INTEGER        PRIMARY KEY AUTOINCREMENT,
    `CategoryName` TEXT           NULL,
    `OrdNo`        INTEGER        NULL
);

-- Bulk_ProdItem
CREATE TABLE IF NOT EXISTS `Bulk_ProdItem` (
    `IDItem`     INTEGER        PRIMARY KEY AUTOINCREMENT,
    `Cat_PartA`  TEXT           NULL,
    `Cat_PartB`  TEXT           NULL,
    `IDCategory` INTEGER        NULL,
    `Item`       TEXT           ,
    FOREIGN KEY (`IDCategory`) REFERENCES `Bulk_ProdCategory` (`IDCategory`)
);

-- Bulk_ProdProduct
CREATE TABLE IF NOT EXISTS `Bulk_ProdProduct` (
    `IDBProduct` INTEGER        PRIMARY KEY AUTOINCREMENT,
    `IDP`        INTEGER        NOT NULL,
    `Barcode`    TEXT           NULL,
    `IDItem`     INTEGER        NOT NULL,
    `Company`    TEXT           NULL,
    `Model`      TEXT           NULL,
    `Code`       TEXT           NULL,
    `P_Rate`     REAL           DEFAULT (0) NULL,
    `Margin`     REAL           DEFAULT (0) NULL,
    `M_Rate`     REAL           DEFAULT (0) NULL,
    `S_Rate`     REAL           DEFAULT (0) NULL,
    `Req_Qty`    INTEGER        DEFAULT (5) NULL,
    `Order_Qty`  REAL           DEFAULT (1) NULL,
    `Open_Stock` REAL           DEFAULT (0) NULL,
    `Purchase`   REAL           DEFAULT (0) NULL,
    `Sale`       REAL           DEFAULT (0) NULL,
    `Damage`     REAL           DEFAULT (0) NULL,
    `Correction` REAL           DEFAULT (0) NULL,
    `Dis`        INTEGER        DEFAULT (0) NULL,
    `Location`   TEXT           NULL,
    `Stock`      REAL           ,
    FOREIGN KEY (`IDItem`) REFERENCES `Bulk_ProdItem` (`IDItem`)
);

-- Bulk_ProdImage
CREATE TABLE IF NOT EXISTS `Bulk_ProdImage` (
    `IDImage`    INTEGER        PRIMARY KEY AUTOINCREMENT,
    `IDBProduct` INTEGER        NOT NULL,
    `Image1`     BLOB           NULL,
    `Image2`     BLOB           NULL,
    FOREIGN KEY (`IDBProduct`) REFERENCES `Bulk_ProdProduct` (`IDBProduct`) ON DELETE CASCADE
);

-- ============================================
-- Bulk_ProdProduct Triggers (2)
-- Maintain Stock = Open_Stock + Purchase + Sale + Damage + Correction
-- (D1 doesn't support GENERATED ALWAYS AS computed columns)
-- ============================================

CREATE TRIGGER IF NOT EXISTS Bulk_ProdProduct_after_insert
AFTER INSERT ON Bulk_ProdProduct
BEGIN
    ------- Bulk_ProdProduct --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct
    SET Stock = NEW.Open_Stock + NEW.Purchase + NEW.Sale + NEW.Damage + NEW.Correction
    WHERE IDBProduct = NEW.IDBProduct;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdProduct_after_update
AFTER UPDATE ON Bulk_ProdProduct
BEGIN
    ------- Bulk_ProdProduct --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct
    SET Stock = COALESCE(Stock, 0)
        + (NEW.Open_Stock - COALESCE(OLD.Open_Stock, 0))
        + (NEW.Purchase - COALESCE(OLD.Purchase, 0))
        + (NEW.Sale - COALESCE(OLD.Sale, 0))
        + (NEW.Damage - COALESCE(OLD.Damage, 0))
        + (NEW.Correction - COALESCE(OLD.Correction, 0))
    WHERE IDBProduct = NEW.IDBProduct;
END;

-- ============================================
-- Bulk_ProdOpenStock Table (header)
-- Updates Com_Main.Bulk_ProdOpenStock / Bulk_ProdOpenStockPaid
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_ProdOpenStock (
    IDOpenStock INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD         INTEGER NOT NULL,
    IDLogin     INTEGER NOT NULL,
    IDCashier   INTEGER NOT NULL,
    IDSupplier  INTEGER NOT NULL,
    Bill_No     TEXT    DEFAULT NULL,
    TAM         REAL    DEFAULT 0.0,
    Discount    REAL    DEFAULT 0.0,
    Paid        REAL    DEFAULT 0.0,
    Lock        INTEGER DEFAULT 0,
    Pending     INTEGER DEFAULT 0,
    "Return"    INTEGER DEFAULT 0,
    Pay         INTEGER DEFAULT 0,
    Vat         REAL    DEFAULT NULL,
    VAmount     REAL    DEFAULT 0.0,
    FOCAmount   REAL    DEFAULT 0.0,
    OAmount     REAL,
    OVAmount    REAL,
    Balance     REAL
);

-- Bulk_ProdOpenStock triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStock_after_delete
AFTER DELETE ON Bulk_ProdOpenStock
BEGIN
    ------- Bulk_ProdOpenStock --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_ProdOpenStock     = Bulk_ProdOpenStock     - (OLD.TAM - OLD.Discount),
        Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Bulk_ProdOpenStock --- To Bulk_ProdOpenStockCash --------------------------------------
    DELETE FROM Bulk_ProdOpenStockCash WHERE IDOpenStock = OLD.IDOpenStock;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStock_after_insert
AFTER INSERT ON Bulk_ProdOpenStock
BEGIN
    ------- Bulk_ProdOpenStock --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_ProdOpenStock     = Bulk_ProdOpenStock     + (NEW.TAM - NEW.Discount),
        Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Bulk_ProdOpenStock --- To Bulk_ProdOpenStockCash --------------------------------------
    INSERT INTO Bulk_ProdOpenStockCash (IDOpenStock, IDLogin, IDCashier, IDPaid, OStock_Paid)
    SELECT NEW.IDOpenStock, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Bulk_ProdOpenStockCash
        WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStock_after_update
AFTER UPDATE ON Bulk_ProdOpenStock
BEGIN

    ------- Bulk_ProdOpenStock --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Bulk_ProdOpenStock = Bulk_ProdOpenStock - (OLD.TAM - OLD.Discount),
        Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Bulk_ProdOpenStock = Bulk_ProdOpenStock + (NEW.TAM - NEW.Discount),
        Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;
    ------- Bulk_ProdOpenStock --- To Bulk_ProdOpenStockCash --------------------------------------
    UPDATE Bulk_ProdOpenStockCash SET OStock_Paid = OStock_Paid + NEW.Paid - OLD.Paid
    WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier;
    INSERT INTO Bulk_ProdOpenStockCash (IDOpenStock, IDLogin, IDCashier, IDPaid, OStock_Paid)
    SELECT NEW.IDOpenStock, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid - OLD.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Bulk_ProdOpenStockCash
        WHERE IDOpenStock = NEW.IDOpenStock AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

-- Bulk_ProdOpenStockCash Table
CREATE TABLE IF NOT EXISTS Bulk_ProdOpenStockCash (
    IDOpenStockCash  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDOpenStock      INTEGER NOT NULL,
    IDLogin          INTEGER NOT NULL,
    IDCashier        INTEGER NOT NULL,
    IDPaid           INTEGER NOT NULL,
    OStock_Paid      REAL    DEFAULT 0.0,
    OStock_ExpPaid   REAL    DEFAULT 0.0,
    FOREIGN KEY (IDOpenStock) REFERENCES Bulk_ProdOpenStock (IDOpenStock) ON DELETE CASCADE
);

-- Bulk_ProdOpenStockCash triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockCash_after_delete
AFTER DELETE ON Bulk_ProdOpenStockCash
BEGIN
    ------- Bulk_ProdOpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid + OLD.OStock_Paid
    WHERE IDPaid = OLD.IDPaid AND IDCashier = OLD.IDCashier;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockCash_after_insert
AFTER INSERT ON Bulk_ProdOpenStockCash
BEGIN
    ------- Bulk_ProdOpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid - NEW.OStock_Paid
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Bulk_ProdOpenStockPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.OStock_Paid);
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockCash_after_update
AFTER UPDATE ON Bulk_ProdOpenStockCash
BEGIN
    ------- Bulk_ProdOpenStockCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdOpenStockPaid = Bulk_ProdOpenStockPaid - (NEW.OStock_Paid - OLD.OStock_Paid)
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Bulk_ProdOpenStockPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.OStock_Paid);
END;

-- Bulk_ProdOpenStockSub Table
CREATE TABLE IF NOT EXISTS Bulk_ProdOpenStockSub (
    IDOpenStockSub INTEGER PRIMARY KEY AUTOINCREMENT,
    IDOpenStock    INTEGER NOT NULL,
    IDBProduct     INTEGER NOT NULL,
    Qty_Box        REAL    DEFAULT NULL,
    Qty_Unit       REAL    DEFAULT NULL,
    Rate_Box       REAL    DEFAULT 0.0,
    Amount         REAL    DEFAULT 0.0,
    Discount       REAL    DEFAULT 0.0,
    VAT            REAL    DEFAULT 0.0,
    VAmountSub     REAL    DEFAULT 0.0,
    FOCAmountSub   REAL    DEFAULT 0.0,
    Type           TEXT    DEFAULT NULL,
    IDSupplier     INTEGER DEFAULT NULL,
    P_Rate         REAL    DEFAULT 0.0,
    S_Rate         REAL    DEFAULT 0.0,
    B_Qty          REAL    DEFAULT 0.0,
    BS_Rate        REAL    DEFAULT 0.0,
    R_Qty          REAL    DEFAULT 0.0,
    RS_Rate        REAL    DEFAULT 0.0,
    Ret_Qty        REAL    DEFAULT 0.0,
    FOC            INTEGER DEFAULT 0,
    FOREIGN KEY (IDOpenStock) REFERENCES Bulk_ProdOpenStock (IDOpenStock) ON DELETE CASCADE,
    FOREIGN KEY (IDBProduct) REFERENCES Bulk_ProdProduct (IDBProduct)
);

-- Bulk_ProdOpenStockSub triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockSub_after_delete
AFTER DELETE ON Bulk_ProdOpenStockSub
BEGIN
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdOpenStock --------------------------------------
    UPDATE Bulk_ProdOpenStock SET
        TAM = TAM - OLD.Amount, VAmount = VAmount - OLD.VAmountSub, FOCAmount = FOCAmount - OLD.FOCAmountSub
    WHERE IDOpenStock = OLD.IDOpenStock;
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET Open_Stock = Open_Stock - OLD.Qty_Unit WHERE IDBProduct = OLD.IDBProduct;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockSub_after_insert
AFTER INSERT ON Bulk_ProdOpenStockSub
BEGIN
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdOpenStock --------------------------------------
    UPDATE Bulk_ProdOpenStock SET
        TAM = TAM + NEW.Amount, VAmount = VAmount + NEW.VAmountSub, FOCAmount = FOCAmount + NEW.FOCAmountSub
    WHERE IDOpenStock = NEW.IDOpenStock;
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Open_Stock = Open_Stock + NEW.Qty_Unit,
        P_Rate = COALESCE(NEW.P_Rate, P_Rate),
        S_Rate = COALESCE(NEW.S_Rate, S_Rate)
    WHERE IDBProduct = NEW.IDBProduct;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdOpenStockSub_after_update
AFTER UPDATE ON Bulk_ProdOpenStockSub
BEGIN
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdOpenStock --------------------------------------
    UPDATE Bulk_ProdOpenStock SET
        TAM = TAM + (NEW.Amount - OLD.Amount),
        VAmount = VAmount + (NEW.VAmountSub - OLD.VAmountSub),
        FOCAmount = FOCAmount + (NEW.FOCAmountSub - OLD.FOCAmountSub)
    WHERE IDOpenStock = NEW.IDOpenStock;
    ------- Bulk_ProdOpenStockSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET Open_Stock = Open_Stock + NEW.Qty_Unit WHERE IDBProduct = NEW.IDBProduct;
    UPDATE Bulk_ProdProduct SET Open_Stock = Open_Stock - OLD.Qty_Unit WHERE IDBProduct = OLD.IDBProduct;
END;

-- ============================================
-- Bulk_ProdCorrection Table (header)
-- Updates Com_Main.Bulk_ProdCorrection / Bulk_ProdCorrectionPaid
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_ProdCorrection (
    IDCorrection INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD          INTEGER NOT NULL,
    IDLogin      INTEGER NOT NULL,
    IDCashier    INTEGER NOT NULL,
    IDSupplier   INTEGER NOT NULL,
    Bill_No      TEXT    DEFAULT NULL,
    Description  TEXT    DEFAULT NULL,
    TAM          REAL    DEFAULT 0.0,
    Discount     REAL    DEFAULT 0.0,
    Vat          REAL    DEFAULT NULL,
    VAmount      REAL    DEFAULT 0.0,
    FOCAmount    REAL    DEFAULT 0.0,
    Paid         REAL    DEFAULT 0.0,
    Lock         INTEGER DEFAULT 0,
    Pending      INTEGER DEFAULT 0,
    "Return"     INTEGER DEFAULT 0,
    Pay          INTEGER DEFAULT 0,
    CAmount      REAL,
    CVAmount     REAL,
    Balance      REAL
);

-- Bulk_ProdCorrection triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrection_after_delete
AFTER DELETE ON Bulk_ProdCorrection
BEGIN
    ------- Bulk_ProdCorrection --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_ProdCorrection     = Bulk_ProdCorrection     - (OLD.TAM - OLD.Discount),
        Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid - OLD.Paid
    WHERE IDDate = OLD.IDD;
    ------- Bulk_ProdCorrection --- To Bulk_ProdCorrectionCash --------------------------------------
    DELETE FROM Bulk_ProdCorrectionCash WHERE IDCorrection = OLD.IDCorrection;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrection_after_insert
AFTER INSERT ON Bulk_ProdCorrection
BEGIN
    ------- Bulk_ProdCorrection --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_ProdCorrection     = Bulk_ProdCorrection     + (NEW.TAM - NEW.Discount),
        Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid + NEW.Paid
    WHERE IDDate = NEW.IDD;
    ------- Bulk_ProdCorrection --- To Bulk_ProdCorrectionCash --------------------------------------
    INSERT INTO Bulk_ProdCorrectionCash (IDCorrection, IDLogin, IDCashier, IDPaid, Correction_Paid)
    SELECT NEW.IDCorrection, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Bulk_ProdCorrectionCash
        WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrection_after_update
AFTER UPDATE ON Bulk_ProdCorrection
BEGIN

    ------- Bulk_ProdCorrection --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Bulk_ProdCorrection = Bulk_ProdCorrection - (OLD.TAM - OLD.Discount),
        Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Bulk_ProdCorrection = Bulk_ProdCorrection + (NEW.TAM - NEW.Discount),
        Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;
    ------- Bulk_ProdCorrection --- To Bulk_ProdCorrectionCash --------------------------------------
    UPDATE Bulk_ProdCorrectionCash SET Correction_Paid = Correction_Paid + NEW.Paid - OLD.Paid
    WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier;
    INSERT INTO Bulk_ProdCorrectionCash (IDCorrection, IDLogin, IDCashier, IDPaid, Correction_Paid)
    SELECT NEW.IDCorrection, NEW.IDLogin, NEW.IDCashier, 1, NEW.Paid - OLD.Paid
    WHERE NOT EXISTS (
        SELECT 1 FROM Bulk_ProdCorrectionCash
        WHERE IDCorrection = NEW.IDCorrection AND IDPaid = 1 AND IDCashier = NEW.IDCashier
    );
END;

-- Bulk_ProdCorrectionCash Table
CREATE TABLE IF NOT EXISTS Bulk_ProdCorrectionCash (
    IDCorrectionCash   INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCorrection       INTEGER NOT NULL,
    IDLogin            INTEGER NOT NULL,
    IDCashier          INTEGER NOT NULL,
    IDPaid             INTEGER NOT NULL,
    Correction_Paid    REAL    DEFAULT 0.0,
    Correction_ExpPaid REAL    DEFAULT NULL,
    FOREIGN KEY (IDCorrection) REFERENCES Bulk_ProdCorrection (IDCorrection) ON DELETE CASCADE
);

-- Bulk_ProdCorrectionCash triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionCash_after_delete
AFTER DELETE ON Bulk_ProdCorrectionCash
BEGIN
    ------- Bulk_ProdCorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid + OLD.Correction_Paid
    WHERE IDPaid = OLD.IDPaid AND IDCashier = OLD.IDCashier;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionCash_after_insert
AFTER INSERT ON Bulk_ProdCorrectionCash
BEGIN
    ------- Bulk_ProdCorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid - NEW.Correction_Paid
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Bulk_ProdCorrectionPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Correction_Paid);
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionCash_after_update
AFTER UPDATE ON Bulk_ProdCorrectionCash
BEGIN
    ------- Bulk_ProdCorrectionCash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_ProdCorrectionPaid = Bulk_ProdCorrectionPaid - (NEW.Correction_Paid - OLD.Correction_Paid)
    WHERE IDPaid = NEW.IDPaid AND IDCashier = NEW.IDCashier;
    INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDCashier, Bulk_ProdCorrectionPaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Correction_Paid);
END;

-- Bulk_ProdCorrectionSub Table
CREATE TABLE IF NOT EXISTS Bulk_ProdCorrectionSub (
    IDCorrectionSub INTEGER PRIMARY KEY AUTOINCREMENT,
    IDCorrection    INTEGER NOT NULL,
    IDBProduct      INTEGER NOT NULL,
    Qty_Box         REAL    DEFAULT NULL,
    Qty_Unit        REAL    DEFAULT NULL,
    Rate_Box        REAL    DEFAULT 0.0,
    Discount        REAL    DEFAULT 0.0,
    Amount          REAL    DEFAULT 0.0,
    VAT             REAL    DEFAULT 0.0,
    VAmountSub      REAL    DEFAULT 0.0,
    FOCAmountSub    REAL    DEFAULT 0.0,
    Type            TEXT    DEFAULT NULL,
    IDSupplier      INTEGER DEFAULT NULL,
    P_Rate          REAL    DEFAULT 0.0,
    S_Rate          REAL    DEFAULT 0.0,
    B_Qty           REAL    DEFAULT 0.0,
    BS_Rate         REAL    DEFAULT 0.0,
    R_Qty           REAL    DEFAULT 0.0,
    RS_Rate         REAL    DEFAULT 0.0,
    Ret_Qty         REAL    DEFAULT 0.0,
    FOC             INTEGER DEFAULT 0,
    FOREIGN KEY (IDCorrection) REFERENCES Bulk_ProdCorrection (IDCorrection) ON DELETE CASCADE,
    FOREIGN KEY (IDBProduct) REFERENCES Bulk_ProdProduct (IDBProduct)
);

-- Bulk_ProdCorrectionSub triggers (3)
CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionSub_after_delete
AFTER DELETE ON Bulk_ProdCorrectionSub
BEGIN
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdCorrection --------------------------------------
    UPDATE Bulk_ProdCorrection SET
        TAM = TAM - OLD.Amount, VAmount = VAmount - OLD.VAmountSub, FOCAmount = FOCAmount - OLD.FOCAmountSub
    WHERE IDCorrection = OLD.IDCorrection;
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET Correction = Correction - OLD.Qty_Unit WHERE IDBProduct = OLD.IDBProduct;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionSub_after_insert
AFTER INSERT ON Bulk_ProdCorrectionSub
BEGIN
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdCorrection --------------------------------------
    UPDATE Bulk_ProdCorrection SET
        TAM = TAM + NEW.Amount, VAmount = VAmount + NEW.VAmountSub, FOCAmount = FOCAmount + NEW.FOCAmountSub
    WHERE IDCorrection = NEW.IDCorrection;
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET Correction = Correction + NEW.Qty_Unit WHERE IDBProduct = NEW.IDBProduct;
END;

CREATE TRIGGER IF NOT EXISTS Bulk_ProdCorrectionSub_after_update
AFTER UPDATE ON Bulk_ProdCorrectionSub
BEGIN
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdCorrection --------------------------------------
    UPDATE Bulk_ProdCorrection SET
        TAM = TAM + (NEW.Amount - OLD.Amount),
        VAmount = VAmount + (NEW.VAmountSub - OLD.VAmountSub),
        FOCAmount = FOCAmount + (NEW.FOCAmountSub - OLD.FOCAmountSub)
    WHERE IDCorrection = NEW.IDCorrection;
    ------- Bulk_ProdCorrectionSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET Correction = Correction + NEW.Qty_Unit WHERE IDBProduct = NEW.IDBProduct;
    UPDATE Bulk_ProdProduct SET Correction = Correction - OLD.Qty_Unit WHERE IDBProduct = OLD.IDBProduct;
END;

-- ============================================
-- Indexes for Performance (Bulk_Prod)
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdItem_IDCategory       ON Bulk_ProdItem (IDCategory);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdProduct_IDItem        ON Bulk_ProdProduct (IDItem);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdProduct_Barcode       ON Bulk_ProdProduct (Barcode);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdImage_IDBProduct   ON Bulk_ProdImage (IDBProduct);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStock_IDD         ON Bulk_ProdOpenStock (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStock_IDSupplier  ON Bulk_ProdOpenStock (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStockCash_IDOS    ON Bulk_ProdOpenStockCash (IDOpenStock);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStockCash_IDPaid  ON Bulk_ProdOpenStockCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStockCash_IDCash  ON Bulk_ProdOpenStockCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStockSub_IDOS     ON Bulk_ProdOpenStockSub (IDOpenStock);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdOpenStockSub_IDBP     ON Bulk_ProdOpenStockSub (IDBProduct);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrection_IDD        ON Bulk_ProdCorrection (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrection_IDSupplier ON Bulk_ProdCorrection (IDSupplier);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrectionCash_IDC    ON Bulk_ProdCorrectionCash (IDCorrection);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrectionCash_IDPaid ON Bulk_ProdCorrectionCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrectionCash_IDCash ON Bulk_ProdCorrectionCash (IDCashier);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrectionSub_IDC     ON Bulk_ProdCorrectionSub (IDCorrection);
CREATE INDEX IF NOT EXISTS idx_Bulk_ProdCorrectionSub_IDBP    ON Bulk_ProdCorrectionSub (IDBProduct);

-- ====== Purch.sql ======
-- ============================================
-- Sale_PurchPaymentCash Table � per-payment cash (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_PurchPaymentCash (
    IDPurchCash    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchPayment INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Purch_Paid     REAL    DEFAULT 0.0,
    FOREIGN KEY (IDPurchPayment) REFERENCES Sale_PurchPayment(IDPurchPayment) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDPurchPayment ON Sale_PurchPaymentCash (IDPurchPayment);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDD ON Sale_PurchPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDPaid ON Sale_PurchPaymentCash (IDPaid);

-- ============================================
-- Sale_PurchExpCash Table � per-expense paid (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_PurchExpCash (
    IDPurchCash    INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchExpense INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Purch_ExpPaid  REAL    DEFAULT 0.0,
    FOREIGN KEY (IDPurchExpense) REFERENCES Sale_PurchExp(IDPurchExpense) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDPurchExpense ON Sale_PurchExpCash (IDPurchExpense);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDD ON Sale_PurchExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDPaid ON Sale_PurchExpCash (IDPaid);

-- ============================================
-- Triggers for Sale_PurchPaymentCash removed
-- Sale_PurchPaymentCash is now append-only log; Com_MainCash is updated directly by Sale_PurchPayment_On_*
-- ============================================

-- ============================================
-- Triggers for Sale_PurchExpCash removed
-- Sale_PurchExpCash is now append-only log; Com_MainCash is updated directly by Sale_PurchExp_On_*
-- ============================================

-- ============================================
-- Sale_Purchase Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_Purchase (
    IDPurchase     INTEGER PRIMARY KEY AUTOINCREMENT,
    Bill_No        TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
	IDSupplier     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 10,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    IDProducer     INTEGER NOT NULL   DEFAULT 11,
    IDDirector     INTEGER NOT NULL   DEFAULT 10,
    IDExecutor     INTEGER NOT NULL   DEFAULT 10,
    IDHelper       INTEGER NOT NULL   DEFAULT 10,
	Purch_Amount   REAL               DEFAULT 0.0,
    Vat_Amount     REAL               DEFAULT 0.0,
    Discount       REAL               DEFAULT 0.0,
    Final_Amount   REAL               DEFAULT 0.0,
    Purch_Paid     REAL               DEFAULT 0.0,
    Purch_Debit    REAL               DEFAULT 0.0,
    Purch_Exp      REAL               DEFAULT 0.0,
    Purch_ExpPaid  REAL               DEFAULT 0.0,
    FOCAmount      REAL               DEFAULT 0.0, 
    Lock           INTEGER            DEFAULT 0,
    Returned       INTEGER            DEFAULT 0,
    Finalized      INTEGER            DEFAULT 0,
    Pay            INTEGER            DEFAULT 0,
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Sale_Purchase
-- ============================================

-- Trigger: Sale_Purchase_On_delete
DROP TRIGGER IF EXISTS Sale_Purchase_On_delete;
CREATE TRIGGER IF NOT EXISTS Sale_Purchase_On_delete
AFTER DELETE ON Sale_Purchase
BEGIN
    ------- Sale_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Sale_Purchase     = Sale_Purchase     - (OLD.Purch_Amount - OLD.Discount),
        Sale_PurchaseVat  = Sale_PurchaseVat  - OLD.Vat_Amount,
        Sale_PurchaseFOC  = Sale_PurchaseFOC  - OLD.FOCAmount,
        Sale_PurchasePaid = Sale_PurchasePaid - OLD.Purch_Paid,
        Sale_PurchaseExp  = Sale_PurchaseExp  - OLD.Purch_Exp,
        Sale_PurchaseExpPaid = Sale_PurchaseExpPaid - OLD.Purch_ExpPaid
    WHERE IDDate = OLD.IDD;
END;

-- Trigger: Sale_Purchase_On_insert
DROP TRIGGER IF EXISTS Sale_Purchase_On_insert;
CREATE TRIGGER IF NOT EXISTS Sale_Purchase_On_insert
AFTER INSERT ON Sale_Purchase
BEGIN
    ------- Sale_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Sale_Purchase     = Sale_Purchase     + (NEW.Purch_Amount - NEW.Discount),
        Sale_PurchaseVat  = Sale_PurchaseVat  + NEW.Vat_Amount,
        Sale_PurchaseFOC  = Sale_PurchaseFOC  + NEW.FOCAmount,
        Sale_PurchasePaid = Sale_PurchasePaid + NEW.Purch_Paid,
        Sale_PurchaseExp  = Sale_PurchaseExp  + NEW.Purch_Exp,
        Sale_PurchaseExpPaid = Sale_PurchaseExpPaid + NEW.Purch_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- Trigger: Sale_Purchase_On_update
DROP TRIGGER IF EXISTS Sale_Purchase_On_update;
CREATE TRIGGER IF NOT EXISTS Sale_Purchase_On_update
AFTER UPDATE ON Sale_Purchase
BEGIN
    ------- Sale_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Sale_Purchase     = Sale_Purchase     - (OLD.Purch_Amount - OLD.Discount),
        Sale_PurchaseVat  = Sale_PurchaseVat  - OLD.Vat_Amount,
        Sale_PurchaseFOC  = Sale_PurchaseFOC  - OLD.FOCAmount,
        Sale_PurchasePaid = Sale_PurchasePaid - OLD.Purch_Paid,
        Sale_PurchaseExp  = Sale_PurchaseExp  - OLD.Purch_Exp,
        Sale_PurchaseExpPaid = Sale_PurchaseExpPaid - OLD.Purch_ExpPaid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Sale_Purchase     = Sale_Purchase     + (NEW.Purch_Amount - NEW.Discount),
        Sale_PurchaseVat  = Sale_PurchaseVat  + NEW.Vat_Amount,
        Sale_PurchaseFOC  = Sale_PurchaseFOC  + NEW.FOCAmount,
        Sale_PurchasePaid = Sale_PurchasePaid + NEW.Purch_Paid,
        Sale_PurchaseExp  = Sale_PurchaseExp  + NEW.Purch_Exp,
        Sale_PurchaseExpPaid = Sale_PurchaseExpPaid + NEW.Purch_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- ============================================
-- Sale_PurchaseSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_PurchaseSub (
    IDPurchaseSub  INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDPurchase     INTEGER  NOT NULL,
    IDProduct      INTEGER  NOT NULL,
    Qty_Box        REAL     DEFAULT 0.0,
    Qty_Unit       REAL     DEFAULT 0.0,
    Rate_Box       REAL     DEFAULT 0.0,
    AmountSub      REAL     DEFAULT 0.0,
    DiscountSub    REAL     DEFAULT 0.0,
    VatSub         REAL     DEFAULT 0.0,
    VAmountSub     REAL     DEFAULT 0.0,
    TAmountSub     REAL,
    FOCAmountSub   REAL     DEFAULT NULL,
    Type           TEXT     DEFAULT NULL,
    IDSupplier     INTEGER  DEFAULT NULL,
    P_Rate         REAL     DEFAULT 0.0,
    S_Rate         REAL     DEFAULT 0.0,
    B_Qty          REAL     DEFAULT 0.0,
    BS_Rate        REAL     DEFAULT 0.0,
    R_Qty          REAL     DEFAULT 0.0,
    RS_Rate        REAL     DEFAULT 0.0,
    Ret_Qty        REAL     DEFAULT 0.0,
    FOC            INTEGER  DEFAULT 0,
    FOREIGN KEY (IDProduct) REFERENCES Prod_Product (IDProduct),
    FOREIGN KEY (IDPurchase) REFERENCES Sale_Purchase (IDPurchase)
);

-- ============================================
-- Triggers for the Sale_PurchaseSub
-- ============================================

--****** Trigger Sale_PurchaseSub_On_insert ******
DROP TRIGGER IF EXISTS Sale_PurchaseSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Sale_PurchaseSub_On_insert
AFTER INSERT ON Sale_PurchaseSub
BEGIN
    ------- Sale_PurchaseSub --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Amount = Purch_Amount + NEW.AmountSub,
        Discount     = Discount     + NEW.DiscountSub,
        Vat_Amount   = Vat_Amount   + NEW.VAmountSub,
        FOCAmount    = FOCAmount    + NEW.FOCAmountSub,
        Purch_Debit  = Purch_Debit  + (NEW.AmountSub - NEW.DiscountSub)
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchaseSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET
        Purchase  = Purchase  + NEW.Qty_Unit,
        Order_Box = NEW.Qty_Box,
        B_Qty     = NEW.B_Qty,
        BP_Rate   = NEW.Rate_Box,
        BS_Rate   = NEW.BS_Rate,
        P_Rate    = NEW.P_Rate,
        S_Rate    = NEW.S_Rate,
        R_Qty     = NEW.R_Qty,
        RS_Rate   = NEW.RS_Rate,
        Type      = NEW.Type,
        IDSupplier = NEW.IDSupplier
    WHERE IDProduct = NEW.IDProduct;
END;

--****** Trigger Sale_PurchaseSub_On_delete ******
DROP TRIGGER IF EXISTS Sale_PurchaseSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Sale_PurchaseSub_On_delete
AFTER DELETE ON Sale_PurchaseSub
BEGIN
    ------- Sale_PurchaseSub --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Amount = Purch_Amount - OLD.AmountSub,
        Discount     = Discount     - OLD.DiscountSub,
        Vat_Amount   = Vat_Amount   - OLD.VAmountSub,
        FOCAmount    = FOCAmount    - OLD.FOCAmountSub,
        Purch_Debit  = Purch_Debit  - (OLD.AmountSub - OLD.DiscountSub)
    WHERE IDPurchase = OLD.IDPurchase;

    ------- Sale_PurchaseSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET
        Purchase = Purchase - OLD.Qty_Unit
    WHERE IDProduct = OLD.IDProduct;
END;

--****** Trigger Sale_PurchaseSub_On_update ******
DROP TRIGGER IF EXISTS Sale_PurchaseSub_On_update;
CREATE TRIGGER IF NOT EXISTS Sale_PurchaseSub_On_update
AFTER UPDATE ON Sale_PurchaseSub
BEGIN
    ------- Sale_PurchaseSub --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Amount = Purch_Amount - OLD.AmountSub,
        Discount     = Discount     - OLD.DiscountSub,
        Vat_Amount   = Vat_Amount   - OLD.VAmountSub,
        FOCAmount    = FOCAmount    - OLD.FOCAmountSub,
        Purch_Debit  = Purch_Debit  - (OLD.AmountSub - OLD.DiscountSub)
    WHERE IDPurchase = OLD.IDPurchase;
    UPDATE Sale_Purchase
    SET
        Purch_Amount = Purch_Amount + NEW.AmountSub,
        Discount     = Discount     + NEW.DiscountSub,
        Vat_Amount   = Vat_Amount   + NEW.VAmountSub,
        FOCAmount    = FOCAmount    + NEW.FOCAmountSub,
        Purch_Debit  = Purch_Debit  + (NEW.AmountSub - NEW.DiscountSub)
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchaseSub --- To Prod_Product --------------------------------------
    UPDATE Prod_Product SET
        Purchase   = Purchase   + NEW.Qty_Unit - OLD.Qty_Unit,
        Order_Box  = NEW.Qty_Box,
        B_Qty      = NEW.B_Qty,
        BP_Rate    = NEW.Rate_Box,
        BS_Rate    = NEW.BS_Rate,
        P_Rate     = NEW.P_Rate,
        S_Rate     = NEW.S_Rate,
        R_Qty      = NEW.R_Qty,
        RS_Rate    = NEW.RS_Rate,
        Type       = NEW.Type,
        IDSupplier = NEW.IDSupplier
    WHERE IDProduct = NEW.IDProduct;
END;

-- ============================================
-- Sale_PurchExp Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_PurchExp (
    IDPurchExpense INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDPurchase     INTEGER  NOT NULL,
	IDD            INTEGER  NOT NULL,
    IDPaid         INTEGER  NOT NULL,
    IDLogin        INTEGER  NOT NULL   DEFAULT 0,
    IDCashier      INTEGER  NOT NULL   DEFAULT 10,
    IDSupplier     INTEGER  NOT NULL,
    ExpDescription TEXT     NULL,
    Purch_Exp      REAL     DEFAULT 0.0,
    Purch_ExpPaid  REAL     DEFAULT 0.0,
    FOREIGN KEY (IDPurchase) REFERENCES Sale_Purchase (IDPurchase),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Sale_PurchExp
-- ============================================

--****** Trigger Sale_PurchExp_On_insert ******
DROP TRIGGER IF EXISTS Sale_PurchExp_On_insert;
CREATE TRIGGER IF NOT EXISTS Sale_PurchExp_On_insert
AFTER INSERT ON Sale_PurchExp
BEGIN
    ------- Sale_PurchExp --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Exp     = Purch_Exp     + NEW.Purch_Exp,
        Purch_ExpPaid = Purch_ExpPaid + NEW.Purch_ExpPaid
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchaseExpPaid = Sale_PurchaseExpPaid + NEW.Purch_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_PurchExp --- To Sale_PurchExpCash --------------------------------------
    INSERT INTO Sale_PurchExpCash (IDPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_ExpPaid)
    SELECT NEW.IDPurchExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Purch_ExpPaid
    WHERE NEW.Purch_ExpPaid <> 0;
END;

--****** Trigger Sale_PurchExp_On_update ******
DROP TRIGGER IF EXISTS Sale_PurchExp_On_update;
CREATE TRIGGER IF NOT EXISTS Sale_PurchExp_On_update
AFTER UPDATE ON Sale_PurchExp
BEGIN
    ------- Sale_PurchExp --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Exp     = Purch_Exp     - OLD.Purch_Exp,
        Purch_ExpPaid = Purch_ExpPaid - OLD.Purch_ExpPaid
    WHERE IDPurchase = OLD.IDPurchase;
    UPDATE Sale_Purchase
    SET
        Purch_Exp     = Purch_Exp     + NEW.Purch_Exp,
        Purch_ExpPaid = Purch_ExpPaid + NEW.Purch_ExpPaid
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchaseExpPaid = Sale_PurchaseExpPaid - OLD.Purch_ExpPaid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Sale_PurchaseExpPaid = Sale_PurchaseExpPaid + NEW.Purch_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_PurchExp --- To Sale_PurchExpCash --------------------------------------
    INSERT INTO Sale_PurchExpCash (IDPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_ExpPaid)
    SELECT OLD.IDPurchExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Purch_ExpPaid
    WHERE NEW.Purch_ExpPaid <> OLD.Purch_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Sale_PurchExpCash (IDPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_ExpPaid)
    SELECT NEW.IDPurchExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Purch_ExpPaid
    WHERE NEW.Purch_ExpPaid <> OLD.Purch_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Sale_PurchExp_On_delete ******
DROP TRIGGER IF EXISTS Sale_PurchExp_On_delete;
CREATE TRIGGER IF NOT EXISTS Sale_PurchExp_On_delete
AFTER DELETE ON Sale_PurchExp
BEGIN
    ------- Sale_PurchExp --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Exp     = Purch_Exp     - OLD.Purch_Exp,
        Purch_ExpPaid = Purch_ExpPaid - OLD.Purch_ExpPaid
    WHERE IDPurchase = OLD.IDPurchase;

    ------- Sale_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchaseExpPaid = Sale_PurchaseExpPaid - OLD.Purch_ExpPaid WHERE IDPaid = OLD.IDPaid;

    ------- Sale_PurchExp --- To Sale_PurchExpCash --------------------------------------
    INSERT INTO Sale_PurchExpCash (IDPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_ExpPaid)
    SELECT OLD.IDPurchExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Purch_ExpPaid
    WHERE OLD.Purch_ExpPaid <> 0;
END;

-- ============================================
-- Sale_PurchPayment Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_PurchPayment (
    IDPurchPayment INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchase     INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 0,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    PaymentDate    INTEGER            DEFAULT 0,
    PaymentAmount  REAL               DEFAULT 0.0,
    PaymentType    TEXT               DEFAULT 'Cash',
    Description    TEXT               DEFAULT '_',
    Paid           REAL               DEFAULT 0.0,
    FOREIGN KEY (IDPurchase) REFERENCES Sale_Purchase (IDPurchase)
);

-- ============================================
-- Triggers for the Sale_PurchPayment
-- ============================================

--****** Trigger Sale_PurchPayment_On_insert ******
DROP TRIGGER IF EXISTS Sale_PurchPayment_after_insert;
DROP TRIGGER IF EXISTS PurchPayment_after_insert;
DROP TRIGGER IF EXISTS Sale_PurchPayment_On_insert;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_PurchPayment_On_insert
AFTER INSERT ON Sale_PurchPayment
BEGIN
    ------- Sale_PurchPayment --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Paid  = Purch_Paid  + NEW.Paid,
        Purch_Debit = Purch_Debit - NEW.Paid
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchasePaid = Sale_PurchasePaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_PurchPayment --- To Sale_PurchPaymentCash --------------------------------------
    INSERT INTO Sale_PurchPaymentCash (IDPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_Paid)
    SELECT NEW.IDPurchPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> 0;
END;

--****** Trigger Sale_PurchPayment_On_update ******
DROP TRIGGER IF EXISTS Sale_PurchPayment_after_update;
DROP TRIGGER IF EXISTS PurchPayment_after_update;
DROP TRIGGER IF EXISTS Sale_PurchPayment_On_update;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_PurchPayment_On_update
AFTER UPDATE ON Sale_PurchPayment
BEGIN
    ------- Sale_PurchPayment --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase SET Purch_Paid = Purch_Paid - OLD.Paid, Purch_Debit = Purch_Debit + OLD.Paid WHERE IDPurchase = OLD.IDPurchase;
    UPDATE Sale_Purchase SET Purch_Paid = Purch_Paid + NEW.Paid, Purch_Debit = Purch_Debit - NEW.Paid WHERE IDPurchase = NEW.IDPurchase;

    ------- Sale_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchasePaid = Sale_PurchasePaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Sale_PurchasePaid = Sale_PurchasePaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_PurchPayment --- To Sale_PurchPaymentCash --------------------------------------
    INSERT INTO Sale_PurchPaymentCash (IDPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_Paid)
    SELECT OLD.IDPurchPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Sale_PurchPaymentCash (IDPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_Paid)
    SELECT NEW.IDPurchPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Sale_PurchPayment_On_delete ******
DROP TRIGGER IF EXISTS Sale_PurchPayment_after_delete;
DROP TRIGGER IF EXISTS PurchPayment_after_delete;
DROP TRIGGER IF EXISTS Sale_PurchPayment_On_delete;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_PurchPayment_On_delete
AFTER DELETE ON Sale_PurchPayment
BEGIN
    ------- Sale_PurchPayment --- To Sale_Purchase --------------------------------------
    UPDATE Sale_Purchase
    SET
        Purch_Paid  = Purch_Paid  - OLD.Paid,
        Purch_Debit = Purch_Debit + OLD.Paid
    WHERE IDPurchase = OLD.IDPurchase;

    ------- Sale_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_PurchasePaid = Sale_PurchasePaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Sale_PurchPayment --- To Sale_PurchPaymentCash --------------------------------------
    INSERT INTO Sale_PurchPaymentCash (IDPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Purch_Paid)
    SELECT OLD.IDPurchPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE OLD.Paid <> 0;
END;

-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Sale_Purchase_IDD ON Sale_Purchase (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_Purchase_IDPaid ON Sale_Purchase (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Sale_Purchase_IDSupplier ON Sale_Purchase (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDPurchPayment ON Sale_PurchPaymentCash (IDPurchPayment);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDD ON Sale_PurchPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDPaid ON Sale_PurchPaymentCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDLogin ON Sale_PurchPaymentCash (IDLogin);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchPaymentCash_IDCashier ON Sale_PurchPaymentCash (IDCashier);

CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDPurchExpense ON Sale_PurchExpCash (IDPurchExpense);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDD ON Sale_PurchExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExpCash_IDPaid ON Sale_PurchExpCash (IDPaid);

CREATE INDEX IF NOT EXISTS idx_Sale_PurchaseSub_IDPurchase ON Sale_PurchaseSub (IDPurchase);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchaseSub_IDProduct ON Sale_PurchaseSub (IDProduct);

CREATE INDEX IF NOT EXISTS idx_Sale_PurchExp_IDPurchase ON Sale_PurchExp (IDPurchase);
CREATE INDEX IF NOT EXISTS idx_Sale_PurchExp_IDSupplier ON Sale_PurchExp (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Sale_PurchPayment_IDPurchase ON Sale_PurchPayment (IDPurchase);


-- ====== Purch_Bulk.sql ======
-- ============================================
-- Purch_Bulk_Purchase Table
-- ============================================
CREATE TABLE IF NOT EXISTS Purch_Bulk_Purchase (
    IDPurchase      INTEGER PRIMARY KEY AUTOINCREMENT,
    IDD             INTEGER DEFAULT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    IDSupplier      INTEGER NOT NULL,
    Bill_No         TEXT    DEFAULT NULL,
    TAM             REAL    DEFAULT 0.0,
    Discount        REAL    DEFAULT 0.0,
    Paid            REAL    DEFAULT 0.0,
    VAT             REAL    DEFAULT NULL,
    VAmount         REAL    DEFAULT 0.0,
    Lock            INTEGER DEFAULT 0,
    Pending         INTEGER DEFAULT 0,
    "Return"        INTEGER DEFAULT 0,
    Pay             INTEGER DEFAULT 0,
    PAmount         REAL,
    PVAmount        REAL,
    Balance         REAL,
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Purch_Bulk_Cash Table
-- ============================================
CREATE TABLE IF NOT EXISTS Purch_Bulk_Cash (
    IDPurchaseCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchase     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    Purch_Paid     REAL    DEFAULT 0.0,
    FOREIGN KEY (IDPurchase) REFERENCES Purch_Bulk_Purchase (IDPurchase) ON DELETE CASCADE
);

-- ============================================
-- Purch_Bulk_PurchaseSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Purch_Bulk_PurchaseSub (
    IDPurchaseSub INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchase    INTEGER NOT NULL,
    IDBProduct    INTEGER NOT NULL,
    Qty_Box       REAL    DEFAULT NULL,
    Qty_Unit      REAL    DEFAULT NULL,
    Rate_Box      REAL    DEFAULT 0.0,
    Amount        REAL    DEFAULT 0.0,
    Discount      REAL    DEFAULT NULL,
    VAT           REAL    DEFAULT NULL,
    VAmountSub    REAL    DEFAULT NULL,
    Type          TEXT    DEFAULT NULL,
    IDSupplier    INTEGER DEFAULT NULL,
    P_Rate        REAL    DEFAULT 0.0,
    S_Rate        REAL    DEFAULT 0.0,
    B_Qty         REAL    DEFAULT 0.0,
    BS_Rate       REAL    DEFAULT 0.0,
    R_Qty         REAL    DEFAULT 0.0,
    RS_Rate       REAL    DEFAULT 0.0,
    Ret_Qty       REAL    DEFAULT 0.0,
    PVAmountSub   REAL,
    FOREIGN KEY (IDBProduct) REFERENCES Bulk_ProdProduct (IDBProduct),
    FOREIGN KEY (IDPurchase) REFERENCES Purch_Bulk_Purchase (IDPurchase) ON DELETE CASCADE
);

-- ============================================
-- Purch_Bulk_Payment Table
-- ============================================
CREATE TABLE IF NOT EXISTS Purch_Bulk_Payment (
    IDPurchasePayment INTEGER PRIMARY KEY AUTOINCREMENT,
    IDPurchase        INTEGER NOT NULL,
    PaymentType       TEXT    DEFAULT NULL,
    Description       TEXT    DEFAULT NULL,
    PaymentDate       TEXT    DEFAULT NULL,
    Amount            REAL    DEFAULT 0.0,
    Paid              REAL    DEFAULT 0.0
);

-- ============================================
-- Triggers
-- NOTE: Cross-table triggers reference Com_Main, Com_MainCash, Com_Value,
--       Bulk_ProdProduct. Ensure those tables exist before loading this file.
-- ============================================

--****** Trigger Purch_Bulk_Purchase_On_insert ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Purchase_On_insert AFTER INSERT ON Purch_Bulk_Purchase FOR EACH ROW
BEGIN
    ------- Bulk_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_Purchase     = Bulk_Purchase     + (NEW.TAM - NEW.Discount),
        Bulk_PurchaseVat     = Bulk_PurchaseVat     + NEW.VAmount,
        Bulk_PurchasePaid = Bulk_PurchasePaid + NEW.Paid
    WHERE IDDate = NEW.IDD;

    ------- Bulk_Purchase --- To Purch_Bulk_Cash --------------------------------------
    INSERT INTO Purch_Bulk_Cash (IDPurchase, IDLogin, IDPaid, IDCashier, Purch_Paid)
    SELECT NEW.IDPurchase, cv.IDLogin, cv.IDPaid, cv.IDCashier, NEW.Paid
    FROM Com_Value cv
    WHERE cv.IDUser = 1
      AND NOT EXISTS (
          SELECT 1 FROM Purch_Bulk_Cash pc
          WHERE pc.IDPurchase = NEW.IDPurchase
            AND pc.IDPaid     = cv.IDPaid
            AND pc.IDCashier  = cv.IDCashier
      );
END;

--****** Trigger Purch_Bulk_Purchase_On_update ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Purchase_On_update AFTER UPDATE ON Purch_Bulk_Purchase FOR EACH ROW
BEGIN

    ------- Bulk_Purchase --- To Com_Main --------------------------------------
        UPDATE Com_Main SET
        Bulk_Purchase = Bulk_Purchase - (OLD.TAM - OLD.Discount),
        Bulk_PurchaseVat = Bulk_PurchaseVat - (OLD.VAmount),
        Bulk_PurchasePaid = Bulk_PurchasePaid - (OLD.Paid)
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Bulk_Purchase = Bulk_Purchase + (NEW.TAM - NEW.Discount),
        Bulk_PurchaseVat = Bulk_PurchaseVat + (NEW.VAmount),
        Bulk_PurchasePaid = Bulk_PurchasePaid + (NEW.Paid)
    WHERE IDDate = NEW.IDD;

    ------- Bulk_Purchase --- To Purch_Bulk_Cash --------------------------------------
    INSERT INTO Purch_Bulk_Cash (IDPurchase, IDLogin, IDPaid, IDCashier, Purch_Paid)
    SELECT NEW.IDPurchase, cv.IDLogin, cv.IDPaid, cv.IDCashier,
           NEW.Paid - OLD.Paid
    FROM Com_Value cv
    WHERE cv.IDUser = 1
      AND NOT EXISTS (
          SELECT 1 FROM Purch_Bulk_Cash pc
          WHERE pc.IDPurchase = NEW.IDPurchase
            AND pc.IDPaid     = cv.IDPaid
            AND pc.IDCashier  = cv.IDCashier
      );

    UPDATE Purch_Bulk_Cash SET
        Purch_Paid = Purch_Paid + NEW.Paid - OLD.Paid
    WHERE IDPurchase = NEW.IDPurchase
      AND IDPaid    = (SELECT IDPaid    FROM Com_Value WHERE IDUser = 1)
      AND IDCashier = (SELECT IDCashier FROM Com_Value WHERE IDUser = 1);
END;

--****** Trigger Purch_Bulk_Purchase_On_delete ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Purchase_On_delete AFTER DELETE ON Purch_Bulk_Purchase FOR EACH ROW
BEGIN
    ------- Bulk_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_Purchase     = Bulk_Purchase     - (OLD.TAM - OLD.Discount),
        Bulk_PurchaseVat     = Bulk_PurchaseVat     - OLD.VAmount,
        Bulk_PurchasePaid = Bulk_PurchasePaid - OLD.Paid
    WHERE IDDate = OLD.IDD;

    ------- Bulk_Purchase --- To Purch_Bulk_Cash --------------------------------------
    DELETE FROM Purch_Bulk_Cash WHERE IDPurchase = OLD.IDPurchase;
END;

--****** Trigger Purch_Bulk_PurchaseSub_On_insert ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_PurchaseSub_On_insert AFTER INSERT ON Purch_Bulk_PurchaseSub FOR EACH ROW
BEGIN
    ------- Purch_Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        TAM       = TAM       + NEW.Amount,
        VAmount   = VAmount   + NEW.VAmountSub
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Purch_Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase  = Purchase  + NEW.Qty_Unit,
        Order_Qty = NEW.Qty_Box,
        P_Rate    = NEW.P_Rate,
        S_Rate    = NEW.S_Rate
    WHERE IDBProduct = NEW.IDBProduct;
END;

--****** Trigger Purch_Bulk_PurchaseSub_On_update ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_PurchaseSub_On_update AFTER UPDATE ON Purch_Bulk_PurchaseSub FOR EACH ROW
BEGIN
    ------- Purch_Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        TAM       = TAM       + (NEW.Amount       - OLD.Amount),
        VAmount   = VAmount   + (NEW.VAmountSub   - OLD.VAmountSub)
    WHERE IDPurchase = NEW.IDPurchase;

    ------- Purch_Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase  = Purchase  + NEW.Qty_Unit - OLD.Qty_Unit,
        Order_Qty = NEW.Qty_Box,
        P_Rate    = NEW.P_Rate,
        S_Rate    = NEW.S_Rate
    WHERE IDBProduct = NEW.IDBProduct;
END;

--****** Trigger Purch_Bulk_PurchaseSub_On_delete ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_PurchaseSub_On_delete AFTER DELETE ON Purch_Bulk_PurchaseSub FOR EACH ROW
BEGIN
    ------- Purch_Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        TAM       = TAM       - OLD.Amount,
        VAmount   = VAmount   - OLD.VAmountSub
    WHERE IDPurchase = OLD.IDPurchase;

    ------- Purch_Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase = Purchase - OLD.Qty_Unit
    WHERE IDBProduct = OLD.IDBProduct;
END;

--****** Trigger Purch_Bulk_Cash_On_insert ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Cash_On_insert AFTER INSERT ON Purch_Bulk_Cash FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Cash --- To Com_MainCash --------------------------------------
    INSERT INTO Com_MainCash (IDPaid, IDCashier, Bulk_PurchasePaid)
    VALUES (NEW.IDPaid, NEW.IDCashier, -NEW.Purch_Paid)
    ON CONFLICT(IDPaid, IDCashier) DO UPDATE SET
        Bulk_PurchasePaid = Bulk_PurchasePaid - NEW.Purch_Paid;
END;

--****** Trigger Purch_Bulk_Cash_On_update ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Cash_On_update AFTER UPDATE ON Purch_Bulk_Cash FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Cash --- To Com_MainCash --------------------------------------
    INSERT INTO Com_MainCash (IDPaid, IDCashier, Bulk_PurchasePaid)
    VALUES (NEW.IDPaid, NEW.IDCashier,
            -(NEW.Purch_Paid - OLD.Purch_Paid))
    ON CONFLICT(IDPaid, IDCashier) DO UPDATE SET
        Bulk_PurchasePaid = Bulk_PurchasePaid - (NEW.Purch_Paid - OLD.Purch_Paid);
END;

--****** Trigger Purch_Bulk_Cash_On_delete ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Cash_On_delete AFTER DELETE ON Purch_Bulk_Cash FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Cash --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET
        Bulk_PurchasePaid = Bulk_PurchasePaid + OLD.Purch_Paid
    WHERE IDPaid    = OLD.IDPaid
      AND IDCashier = OLD.IDCashier;
END;

--****** Trigger Purch_Bulk_Payment_On_insert ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Payment_On_insert AFTER INSERT ON Purch_Bulk_Payment FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Payment --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        Paid = Paid + NEW.Paid
    WHERE IDPurchase = NEW.IDPurchase;
END;

--****** Trigger Purch_Bulk_Payment_On_update ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Payment_On_update AFTER UPDATE ON Purch_Bulk_Payment FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Payment --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        Paid = Paid + (NEW.Paid - OLD.Paid)
    WHERE IDPurchase = NEW.IDPurchase;
END;

--****** Trigger Purch_Bulk_Payment_On_delete ******
CREATE TRIGGER IF NOT EXISTS Purch_Bulk_Payment_On_delete AFTER DELETE ON Purch_Bulk_Payment FOR EACH ROW
BEGIN
    ------- Purch_Bulk_Payment --- To Bulk_Purchase --------------------------------------
    UPDATE Purch_Bulk_Purchase SET
        Paid = Paid - OLD.Paid
    WHERE IDPurchase = OLD.IDPurchase;
END;

-- ====== Sale.sql ======
-- ============================================
-- Sale_SalePaymentCash Table � per-payment cash (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_SalePaymentCash (
    IDSalePaymentCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDSalePayment     INTEGER NOT NULL,
    IDD               INTEGER NOT NULL,
    IDUpdate          INTEGER NOT NULL,
    IDPaid            INTEGER NOT NULL,
    IDLogin           INTEGER NOT NULL,
    IDCashier         INTEGER NOT NULL,
    Sale_Cash         REAL    DEFAULT 0.0,
    FOREIGN KEY (IDSalePayment) REFERENCES Sale_SalePayment(IDSalePayment) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDSalePayment ON Sale_SalePaymentCash (IDSalePayment);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDD ON Sale_SalePaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDPaid ON Sale_SalePaymentCash (IDPaid);

-- ============================================
-- Sale_SaleExpCash Table � per-expense paid (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_SaleExpCash (
    IDSaleExpCash  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDSaleExpense  INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Sale_ExpPaid   REAL    DEFAULT 0.0,
    FOREIGN KEY (IDSaleExpense) REFERENCES Sale_SaleExp(IDSaleExpense) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDSaleExpense ON Sale_SaleExpCash (IDSaleExpense);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDD ON Sale_SaleExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDPaid ON Sale_SaleExpCash (IDPaid);

-- ============================================
-- Triggers for Sale_SalePaymentCash removed
-- Sale_SalePaymentCash is now append-only log; Com_MainCash is updated directly by Sale_SalePayment_On_*
-- ============================================

-- ============================================
-- Triggers for Sale_SaleExpCash removed
-- Sale_SaleExpCash is now append-only log; Com_MainCash is updated directly by Sale_SaleExp_On_*
-- ============================================

-- ============================================
-- Com_Status lookup Table
-- ============================================
CREATE TABLE IF NOT EXISTS Com_Status (
    IDStatus    INTEGER PRIMARY KEY AUTOINCREMENT,
    Label       TEXT    NOT NULL,
    Description TEXT,
    SortOrder   INTEGER NOT NULL DEFAULT 0
);

-- ============================================
-- Sale_Sale Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_Sale (
    IDSale         INTEGER PRIMARY KEY AUTOINCREMENT,
	Bill_No        TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
	IDCustomer     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 10,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    IDProducer     INTEGER NOT NULL   DEFAULT 11,
    IDDirector     INTEGER NOT NULL   DEFAULT 10,
    IDExecutor     INTEGER NOT NULL   DEFAULT 10,
    IDHelper       INTEGER NOT NULL   DEFAULT 10,
    IDStatus       INTEGER NOT NULL   DEFAULT 1,
    CashIN         REAL               DEFAULT 0.0,
    Sale_Amount    REAL               DEFAULT 0.0,
    Vat_Amount     REAL               DEFAULT 0.0,
    Discount       REAL               DEFAULT 0.0,
    Final_Amount   REAL               DEFAULT 0.0,
    Sale_Paid      REAL               DEFAULT 0.0,
    Sale_Credit    REAL               DEFAULT 0.0,
    Sale_Exp       REAL               DEFAULT 0.0,
    Sale_ExpPaid   REAL               DEFAULT 0.0,
    CashOut        REAL               DEFAULT 0.0,
    SaleCost       REAL               DEFAULT 0.0,
    Lock           INTEGER            DEFAULT 0,
    Date_Order     INTEGER            DEFAULT 0,
    Pending        INTEGER            DEFAULT 0,
    Refunded       INTEGER            DEFAULT 0,
    Finalized      INTEGER            DEFAULT 0,
    Pay            INTEGER            DEFAULT 0,
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer),
    FOREIGN KEY (IDStatus) REFERENCES Com_Status(IDStatus)
);

-- ============================================
-- Triggers for the Sale_Sale
-- ============================================

-- Trigger: Sale_Sale_On_delete
DROP TRIGGER IF EXISTS Sale_Sale_after_delete;
DROP TRIGGER IF EXISTS Sale_Sale_On_delete;
CREATE TRIGGER IF NOT EXISTS Sale_Sale_On_delete
AFTER DELETE ON Sale_Sale
BEGIN
    ------- Sale_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Sale_Sale        = Sale_Sale        - (OLD.Sale_Amount - OLD.Discount),
        Sale_SaleVat     = Sale_SaleVat     - OLD.Vat_Amount,
        Sale_SaleCost    = Sale_SaleCost    - OLD.SaleCost,
        Sale_SalePaid    = Sale_SalePaid    - OLD.Sale_Paid,
        Sale_SaleExp     = Sale_SaleExp     - OLD.Sale_Exp,
        Sale_SaleExpPaid = Sale_SaleExpPaid - OLD.Sale_ExpPaid
    WHERE IDDate = OLD.IDD;
END;

-- Trigger: Sale_Sale_On_insert
DROP TRIGGER IF EXISTS Sale_Sale_after_insert;
DROP TRIGGER IF EXISTS Sale_Sale_On_insert;
CREATE TRIGGER IF NOT EXISTS Sale_Sale_On_insert
AFTER INSERT ON Sale_Sale
BEGIN
    ------- Sale_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Sale_Sale        = Sale_Sale        + (NEW.Sale_Amount - NEW.Discount),
        Sale_SaleVat     = Sale_SaleVat     + NEW.Vat_Amount,
        Sale_SaleCost    = Sale_SaleCost    + NEW.SaleCost,
        Sale_SalePaid    = Sale_SalePaid    + NEW.Sale_Paid,
        Sale_SaleExp     = Sale_SaleExp     + NEW.Sale_Exp,
        Sale_SaleExpPaid = Sale_SaleExpPaid + NEW.Sale_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- Trigger: Sale_Sale_On_update
DROP TRIGGER IF EXISTS Sale_Sale_after_update;
DROP TRIGGER IF EXISTS Sale_Sale_On_update;
CREATE TRIGGER IF NOT EXISTS Sale_Sale_On_update
AFTER UPDATE ON Sale_Sale
BEGIN
    ------- Sale_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Sale_Sale        = Sale_Sale        - (OLD.Sale_Amount - OLD.Discount),
        Sale_SaleVat     = Sale_SaleVat     - OLD.Vat_Amount,
        Sale_SaleCost    = Sale_SaleCost    - OLD.SaleCost,
        Sale_SalePaid    = Sale_SalePaid    - OLD.Sale_Paid,
        Sale_SaleExp     = Sale_SaleExp     - OLD.Sale_Exp,
        Sale_SaleExpPaid = Sale_SaleExpPaid - OLD.Sale_ExpPaid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Sale_Sale        = Sale_Sale        + (NEW.Sale_Amount - NEW.Discount),
        Sale_SaleVat     = Sale_SaleVat     + NEW.Vat_Amount,
        Sale_SaleCost    = Sale_SaleCost    + NEW.SaleCost,
        Sale_SalePaid    = Sale_SalePaid    + NEW.Sale_Paid,
        Sale_SaleExp     = Sale_SaleExp     + NEW.Sale_Exp,
        Sale_SaleExpPaid = Sale_SaleExpPaid + NEW.Sale_ExpPaid
    WHERE IDDate = NEW.IDD;
END;


-- ============================================
-- Sale_SaleSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_SaleSub (
    IDSaleSub      INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDSale         INTEGER  NOT NULL,
    IDProduct      INTEGER  NOT NULL,
    Code           TEXT     NULL,
    Qty            REAL     DEFAULT 1.0,
    Rate           REAL     DEFAULT 0.0,
    AmountSub      REAL     DEFAULT 0.0,
    DiscountSub    REAL     DEFAULT 0.0,
    VatSub         REAL     DEFAULT 0.0,
    VAmountSub     REAL     DEFAULT 0.0,
    TAmountSub     REAL,
    PAmountSub     REAL     DEFAULT 0.0,
    SaleCostSub    REAL     DEFAULT 0.0,
    B_Qty          REAL     DEFAULT 0.0,
    W_Qty          REAL     DEFAULT 0.0,
    Ret_Qty        REAL     DEFAULT 0.0,
    FOREIGN KEY (IDProduct) REFERENCES Prod_Product(IDProduct),
    FOREIGN KEY (IDSale) REFERENCES Sale_Sale(IDSale) ON DELETE CASCADE
);

-- ============================================
-- Triggers for the Sale_SaleSub
-- ============================================

--****** Trigger Sale_SaleSub_On_insert ******
DROP TRIGGER IF EXISTS Sale_SaleSub_On_insert;
DROP TRIGGER IF EXISTS Sale_SaleSub_after_insert;
CREATE TRIGGER IF NOT EXISTS Sale_SaleSub_On_insert
AFTER INSERT ON Sale_SaleSub
BEGIN
    ------- Sale_SaleSub --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Amount = Sale_Amount + NEW.AmountSub,
        Discount    = Discount    + NEW.DiscountSub,
        Vat_Amount  = Vat_Amount  + NEW.VAmountSub,
        SaleCost    = SaleCost    + NEW.SaleCostSub
    WHERE IDSale = NEW.IDSale;
END;

--****** Trigger Sale_SaleSub_On_delete ******
DROP TRIGGER IF EXISTS Sale_SaleSub_On_delete;
DROP TRIGGER IF EXISTS Sale_SaleSub_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_SaleSub_On_delete
AFTER DELETE ON Sale_SaleSub
BEGIN
    ------- Sale_SaleSub --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Amount = Sale_Amount - OLD.AmountSub,
        Discount    = Discount    - OLD.DiscountSub,
        Vat_Amount  = Vat_Amount  - OLD.VAmountSub,
        SaleCost    = SaleCost     - OLD.SaleCostSub
    WHERE IDSale = OLD.IDSale;
END;

--****** Trigger Sale_SaleSub_On_update ******
DROP TRIGGER IF EXISTS Sale_SaleSub_On_update;
DROP TRIGGER IF EXISTS Sale_SaleSub_after_update;
CREATE TRIGGER IF NOT EXISTS Sale_SaleSub_On_update
AFTER UPDATE ON Sale_SaleSub
BEGIN
    ------- Sale_SaleSub --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Amount = Sale_Amount - OLD.AmountSub,
        Discount    = Discount    - OLD.DiscountSub,
        Vat_Amount  = Vat_Amount  - OLD.VAmountSub,
        SaleCost    = SaleCost    - OLD.SaleCostSub
    WHERE IDSale = OLD.IDSale;
    UPDATE Sale_Sale
    SET
        Sale_Amount = Sale_Amount + NEW.AmountSub,
        Discount    = Discount    + NEW.DiscountSub,
        Vat_Amount  = Vat_Amount  + NEW.VAmountSub,
        SaleCost    = SaleCost    + NEW.SaleCostSub
    WHERE IDSale = NEW.IDSale;
END;

-- ============================================
-- Sale_SaleExp Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_SaleExp (
    IDSaleExpense  INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDSale         INTEGER  NOT NULL,
    IDD            INTEGER  NOT NULL,
    IDPaid         INTEGER  NOT NULL,
    IDLogin        INTEGER  NOT NULL   DEFAULT 0,
    IDCashier      INTEGER  NOT NULL   DEFAULT 10,
    IDSupplier     INTEGER  NOT NULL,
    ExpDescription TEXT     NULL,
    Sale_Exp       REAL     DEFAULT 0.0,
    Sale_ExpPaid   REAL     DEFAULT 0.0,
    FOREIGN KEY (IDSale) REFERENCES Sale_Sale (IDSale),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Sale_SaleExp
-- ============================================

--****** Trigger Sale_SaleExp_On_insert ******
DROP TRIGGER IF EXISTS Sale_SaleExp_On_insert;
CREATE TRIGGER IF NOT EXISTS Sale_SaleExp_On_insert
AFTER INSERT ON Sale_SaleExp
BEGIN
    ------- Sale_SaleExp --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Exp     = Sale_Exp     + NEW.Sale_Exp,
        Sale_ExpPaid = Sale_ExpPaid + NEW.Sale_ExpPaid
    WHERE IDSale = NEW.IDSale;

    ------- Sale_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_ExpPaid = Sale_ExpPaid + NEW.Sale_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_SaleExp --- To Sale_SaleExpCash --------------------------------------
    INSERT INTO Sale_SaleExpCash (IDSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_ExpPaid)
    SELECT NEW.IDSaleExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Sale_ExpPaid
    WHERE NEW.Sale_ExpPaid <> 0;
END;

--****** Trigger Sale_SaleExp_On_update ******
DROP TRIGGER IF EXISTS Sale_SaleExp_On_update;
CREATE TRIGGER IF NOT EXISTS Sale_SaleExp_On_update
AFTER UPDATE ON Sale_SaleExp
BEGIN
    ------- Sale_SaleExp --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Exp     = Sale_Exp     - OLD.Sale_Exp,
        Sale_ExpPaid = Sale_ExpPaid - OLD.Sale_ExpPaid
    WHERE IDSale = OLD.IDSale;
    UPDATE Sale_Sale
    SET
        Sale_Exp     = Sale_Exp     + NEW.Sale_Exp,
        Sale_ExpPaid = Sale_ExpPaid + NEW.Sale_ExpPaid
    WHERE IDSale = NEW.IDSale;

    ------- Sale_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_ExpPaid = Sale_ExpPaid - OLD.Sale_ExpPaid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Sale_ExpPaid = Sale_ExpPaid + NEW.Sale_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_SaleExp --- To Sale_SaleExpCash --------------------------------------
    INSERT INTO Sale_SaleExpCash (IDSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_ExpPaid)
    SELECT OLD.IDSaleExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Sale_ExpPaid
    WHERE NEW.Sale_ExpPaid <> OLD.Sale_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Sale_SaleExpCash (IDSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_ExpPaid)
    SELECT NEW.IDSaleExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Sale_ExpPaid
    WHERE NEW.Sale_ExpPaid <> OLD.Sale_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Sale_SaleExp_On_delete ******
DROP TRIGGER IF EXISTS Sale_SaleExp_On_delete;
CREATE TRIGGER IF NOT EXISTS Sale_SaleExp_On_delete
AFTER DELETE ON Sale_SaleExp
BEGIN
    ------- Sale_SaleExp --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Exp     = Sale_Exp     - OLD.Sale_Exp,
        Sale_ExpPaid = Sale_ExpPaid - OLD.Sale_ExpPaid
    WHERE IDSale = OLD.IDSale;

    ------- Sale_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_ExpPaid = Sale_ExpPaid - OLD.Sale_ExpPaid WHERE IDPaid = OLD.IDPaid;

    ------- Sale_SaleExp --- To Sale_SaleExpCash --------------------------------------
    INSERT INTO Sale_SaleExpCash (IDSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_ExpPaid)
    SELECT OLD.IDSaleExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Sale_ExpPaid
    WHERE OLD.Sale_ExpPaid <> 0;
END;

-- ============================================
-- Sale_SalePayment Table
-- ============================================
CREATE TABLE IF NOT EXISTS Sale_SalePayment (
    IDSalePayment  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDSale         INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 0,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    PaymentDate    INTEGER            DEFAULT 0,
    PaymentAmount  REAL               DEFAULT 0.0,
    PaymentType    TEXT               DEFAULT 'Cash',
    Description    TEXT               DEFAULT '_',
    CashIN         REAL               DEFAULT 0.0,
    Paid           REAL               DEFAULT 0.0,
    FOREIGN KEY (IDSale) REFERENCES Sale_Sale(IDSale)
);

-- ============================================
-- Triggers for the Sale_SalePayment
-- ============================================

--****** Trigger Sale_SalePayment_On_insert ******
DROP TRIGGER IF EXISTS Sale_SalePayment_after_insert;
DROP TRIGGER IF EXISTS SalePayment_after_insert;
DROP TRIGGER IF EXISTS Sale_SalePayment_On_insert;
DROP TRIGGER IF EXISTS SaleCash_after_insert;
DROP TRIGGER IF EXISTS SaleCash_after_update;
DROP TRIGGER IF EXISTS SaleCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_SalePayment_On_insert
AFTER INSERT ON Sale_SalePayment
BEGIN
    ------- Sale_SalePayment --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Paid = Sale_Paid + NEW.Paid,
        CashIN    = CashIN    + NEW.CashIN
    WHERE IDSale = NEW.IDSale;

    ------- Sale_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_Cash = Sale_Cash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_SalePayment --- To Sale_SalePaymentCash --------------------------------------
    INSERT INTO Sale_SalePaymentCash (IDSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_Cash)
    SELECT NEW.IDSalePayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> 0;
END;

--****** Trigger Sale_SalePayment_On_update ******
DROP TRIGGER IF EXISTS Sale_SalePayment_after_update;
DROP TRIGGER IF EXISTS SalePayment_after_update;
DROP TRIGGER IF EXISTS Sale_SalePayment_On_update;
DROP TRIGGER IF EXISTS SaleCash_after_insert;
DROP TRIGGER IF EXISTS SaleCash_after_update;
DROP TRIGGER IF EXISTS SaleCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_SalePayment_On_update
AFTER UPDATE ON Sale_SalePayment
BEGIN
    ------- Sale_SalePayment --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale SET Sale_Paid = Sale_Paid - OLD.Paid, CashIN = CashIN - OLD.CashIN WHERE IDSale = OLD.IDSale;
    UPDATE Sale_Sale SET Sale_Paid = Sale_Paid + NEW.Paid, CashIN = CashIN + NEW.CashIN WHERE IDSale = NEW.IDSale;

    ------- Sale_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_Cash = Sale_Cash - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Sale_Cash = Sale_Cash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Sale_SalePayment --- To Sale_SalePaymentCash --------------------------------------
    INSERT INTO Sale_SalePaymentCash (IDSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_Cash)
    SELECT OLD.IDSalePayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Sale_SalePaymentCash (IDSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_Cash)
    SELECT NEW.IDSalePayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Sale_SalePayment_On_delete ******
DROP TRIGGER IF EXISTS Sale_SalePayment_after_delete;
DROP TRIGGER IF EXISTS SalePayment_after_delete;
DROP TRIGGER IF EXISTS Sale_SalePayment_On_delete;
DROP TRIGGER IF EXISTS SaleCash_after_insert;
DROP TRIGGER IF EXISTS SaleCash_after_update;
DROP TRIGGER IF EXISTS SaleCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Sale_SalePayment_On_delete
AFTER DELETE ON Sale_SalePayment
BEGIN
    ------- Sale_SalePayment --- To Sale_Sale --------------------------------------
    UPDATE Sale_Sale
    SET
        Sale_Paid = Sale_Paid - OLD.Paid,
        CashIN    = CashIN    - OLD.CashIN
    WHERE IDSale = OLD.IDSale;

    ------- Sale_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Sale_Cash = Sale_Cash - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Sale_SalePayment --- To Sale_SalePaymentCash --------------------------------------
    INSERT INTO Sale_SalePaymentCash (IDSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Sale_Cash)
    SELECT OLD.IDSalePayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE OLD.Paid <> 0;
END;


-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Sale_Sale_IDD ON Sale_Sale (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_Sale_IDPaid ON Sale_Sale (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Sale_Sale_IDCustomer ON Sale_Sale (IDCustomer);
CREATE INDEX IF NOT EXISTS idx_Sale_Sale_IDStatus ON Sale_Sale (IDStatus);

CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDSalePayment ON Sale_SalePaymentCash (IDSalePayment);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDD ON Sale_SalePaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDPaid ON Sale_SalePaymentCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDLogin ON Sale_SalePaymentCash (IDLogin);
CREATE INDEX IF NOT EXISTS idx_Sale_SalePaymentCash_IDCashier ON Sale_SalePaymentCash (IDCashier);

CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDSaleExpense ON Sale_SaleExpCash (IDSaleExpense);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDD ON Sale_SaleExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExpCash_IDPaid ON Sale_SaleExpCash (IDPaid);

CREATE INDEX IF NOT EXISTS idx_Sale_SaleSub_IDSale ON Sale_SaleSub (IDSale);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleSub_IDProduct ON Sale_SaleSub (IDProduct);

CREATE INDEX IF NOT EXISTS idx_Sale_SaleExp_IDSale ON Sale_SaleExp (IDSale);
CREATE INDEX IF NOT EXISTS idx_Sale_SaleExp_IDSupplier ON Sale_SaleExp (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Sale_SalePayment_IDSale ON Sale_SalePayment (IDSale);

-- ====== Bulk.sql ======
-- ============================================
-- Bulk_SalePaymentCash Table — per-payment cash (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_SalePaymentCash (
    IDBSalePaymentCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBSalePayment     INTEGER NOT NULL,
    IDD                INTEGER NOT NULL,
    IDUpdate           INTEGER NOT NULL,
    IDPaid             INTEGER NOT NULL,
    IDLogin            INTEGER NOT NULL,
    IDCashier          INTEGER NOT NULL,
    BSale_Cash         REAL    DEFAULT 0.0,
    FOREIGN KEY (IDBSalePayment) REFERENCES Bulk_SalePayment(IDBSalePayment) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDBSalePayment ON Bulk_SalePaymentCash (IDBSalePayment);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDD ON Bulk_SalePaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDPaid ON Bulk_SalePaymentCash (IDPaid);

-- ============================================
-- Bulk_SaleExpCash Table — per-expense paid (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_SaleExpCash (
    IDBSaleExpCash  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBSaleExpense  INTEGER NOT NULL,
    IDD             INTEGER NOT NULL,
    IDUpdate        INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    BSale_ExpPaid   REAL    DEFAULT 0.0,
    FOREIGN KEY (IDBSaleExpense) REFERENCES Bulk_SaleExp(IDBSaleExpense) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDBSaleExpense ON Bulk_SaleExpCash (IDBSaleExpense);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDD ON Bulk_SaleExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDPaid ON Bulk_SaleExpCash (IDPaid);

-- ============================================
-- Triggers for Bulk_SalePaymentCash removed
-- Bulk_SalePaymentCash is now append-only log; Com_MainCash is updated directly by Bulk_SalePayment_On_*
-- ============================================

-- ============================================
-- Triggers for Bulk_SaleExpCash removed
-- Bulk_SaleExpCash is now append-only log; Com_MainCash is updated directly by Bulk_SaleExp_On_*
-- ============================================

-- ============================================
-- Bulk_Sale Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_Sale (
    IDBSale        INTEGER PRIMARY KEY AUTOINCREMENT,
	Bill_No        TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
	IDCustomer     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 10,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    IDProducer     INTEGER NOT NULL   DEFAULT 11,
    IDDirector     INTEGER NOT NULL   DEFAULT 10,
    IDExecutor     INTEGER NOT NULL   DEFAULT 10,
    IDHelper       INTEGER NOT NULL   DEFAULT 10,
    IDStatus       INTEGER NOT NULL   DEFAULT 1,
    CashIN         REAL               DEFAULT 0.0,
    BSale_Amount   REAL               DEFAULT 0.0,
    Vat_Amount     REAL               DEFAULT 0.0,
    Discount       REAL               DEFAULT 0.0,
    Final_Amount   REAL               DEFAULT 0.0,
    BSale_Paid     REAL               DEFAULT 0.0,
    BSale_Credit   REAL               DEFAULT 0.0,
    BSale_Exp      REAL               DEFAULT 0.0,
    BSale_ExpPaid  REAL               DEFAULT 0.0,
    CashOut        REAL               DEFAULT 0.0,
    BSaleCost      REAL               DEFAULT 0.0,
    Lock           INTEGER            DEFAULT 0,
    Date_Order     INTEGER            DEFAULT 0,
    Pending        INTEGER            DEFAULT 0,
    Refunded       INTEGER            DEFAULT 0,
    Finalized      INTEGER            DEFAULT 0,
    Pay            INTEGER            DEFAULT 0,
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer),
    FOREIGN KEY (IDStatus) REFERENCES Com_Status(IDStatus)
);

-- ============================================
-- Triggers for the Bulk_Sale
-- ============================================

-- Trigger: Bulk_Sale_On_delete
DROP TRIGGER IF EXISTS Bulk_Sale_after_delete;
DROP TRIGGER IF EXISTS Bulk_Sale_On_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_Sale_On_delete
AFTER DELETE ON Bulk_Sale
BEGIN
    ------- Bulk_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Bulk_Sale        = Bulk_Sale        - (OLD.BSale_Amount - OLD.Discount),
        Bulk_SaleVat     = Bulk_SaleVat     - OLD.Vat_Amount,
        Bulk_SaleCost    = Bulk_SaleCost    - OLD.BSaleCost,
        Bulk_SalePaid    = Bulk_SalePaid    - OLD.BSale_Paid,
        Bulk_SaleExp     = Bulk_SaleExp     - OLD.BSale_Exp,
        Bulk_SaleExpPaid = Bulk_SaleExpPaid - OLD.BSale_ExpPaid
    WHERE IDDate = OLD.IDD;
END;

-- Trigger: Bulk_Sale_On_insert
DROP TRIGGER IF EXISTS Bulk_Sale_after_insert;
DROP TRIGGER IF EXISTS Bulk_Sale_On_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_Sale_On_insert
AFTER INSERT ON Bulk_Sale
BEGIN
    ------- Bulk_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Bulk_Sale        = Bulk_Sale        + (NEW.BSale_Amount - NEW.Discount),
        Bulk_SaleVat     = Bulk_SaleVat     + NEW.Vat_Amount,
        Bulk_SaleCost    = Bulk_SaleCost    + NEW.BSaleCost,
        Bulk_SalePaid    = Bulk_SalePaid    + NEW.BSale_Paid,
        Bulk_SaleExp     = Bulk_SaleExp     + NEW.BSale_Exp,
        Bulk_SaleExpPaid = Bulk_SaleExpPaid + NEW.BSale_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- Trigger: Bulk_Sale_On_update
DROP TRIGGER IF EXISTS Bulk_Sale_after_update;
DROP TRIGGER IF EXISTS Bulk_Sale_On_update;
CREATE TRIGGER IF NOT EXISTS Bulk_Sale_On_update
AFTER UPDATE ON Bulk_Sale
BEGIN
    ------- Bulk_Sale --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_Sale        = Bulk_Sale        - (OLD.BSale_Amount - OLD.Discount),
        Bulk_SaleVat     = Bulk_SaleVat     - OLD.Vat_Amount,
        Bulk_SaleCost    = Bulk_SaleCost    - OLD.BSaleCost,
        Bulk_SalePaid    = Bulk_SalePaid    - OLD.BSale_Paid,
        Bulk_SaleExp     = Bulk_SaleExp     - OLD.BSale_Exp,
        Bulk_SaleExpPaid = Bulk_SaleExpPaid - OLD.BSale_ExpPaid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Bulk_Sale        = Bulk_Sale        + (NEW.BSale_Amount - NEW.Discount),
        Bulk_SaleVat     = Bulk_SaleVat     + NEW.Vat_Amount,
        Bulk_SaleCost    = Bulk_SaleCost    + NEW.BSaleCost,
        Bulk_SalePaid    = Bulk_SalePaid    + NEW.BSale_Paid,
        Bulk_SaleExp     = Bulk_SaleExp     + NEW.BSale_Exp,
        Bulk_SaleExpPaid = Bulk_SaleExpPaid + NEW.BSale_ExpPaid
    WHERE IDDate = NEW.IDD;
END;


-- ============================================
-- Bulk_SaleSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_SaleSub (
    IDBSaleSub     INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDBSale        INTEGER  NOT NULL,
    IDBProduct     INTEGER  NOT NULL,
    Code           TEXT     NULL,
    Qty            REAL     DEFAULT 1.0,
    Rate           REAL     DEFAULT 0.0,
    AmountSub      REAL     DEFAULT 0.0,
    DiscountSub    REAL     DEFAULT 0.0,
    VatSub         REAL     DEFAULT 0.0,
    VAmountSub     REAL     DEFAULT 0.0,
    TAmountSub     REAL,
    PAmountSub     REAL     DEFAULT 0.0,
    BSaleCostSub   REAL     DEFAULT 0.0,
    B_Qty          REAL     DEFAULT 0.0,
    W_Qty          REAL     DEFAULT 0.0,
    Ret_Qty        REAL     DEFAULT 0.0,
    FOREIGN KEY (IDBProduct) REFERENCES Bulk_ProdProduct(IDBProduct),
    FOREIGN KEY (IDBSale) REFERENCES Bulk_Sale(IDBSale) ON DELETE CASCADE
);

-- ============================================
-- Triggers for the Bulk_SaleSub
-- ============================================

--****** Trigger Bulk_SaleSub_On_insert ******
DROP TRIGGER IF EXISTS Bulk_SaleSub_On_insert;
DROP TRIGGER IF EXISTS Bulk_SaleSub_after_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleSub_On_insert
AFTER INSERT ON Bulk_SaleSub
BEGIN
    ------- Bulk_SaleSub --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Amount = BSale_Amount + NEW.AmountSub,
        Discount     = Discount     + NEW.DiscountSub,
        Vat_Amount   = Vat_Amount   + NEW.VAmountSub,
        BSaleCost    = BSaleCost    + NEW.BSaleCostSub
    WHERE IDBSale = NEW.IDBSale;
END;

--****** Trigger Bulk_SaleSub_On_delete ******
DROP TRIGGER IF EXISTS Bulk_SaleSub_On_delete;
DROP TRIGGER IF EXISTS Bulk_SaleSub_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleSub_On_delete
AFTER DELETE ON Bulk_SaleSub
BEGIN
    ------- Bulk_SaleSub --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Amount = BSale_Amount - OLD.AmountSub,
        Discount     = Discount     - OLD.DiscountSub,
        Vat_Amount   = Vat_Amount   - OLD.VAmountSub,
        BSaleCost    = BSaleCost    - OLD.BSaleCostSub
    WHERE IDBSale = OLD.IDBSale;
END;

--****** Trigger Bulk_SaleSub_On_update ******
DROP TRIGGER IF EXISTS Bulk_SaleSub_On_update;
DROP TRIGGER IF EXISTS Bulk_SaleSub_after_update;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleSub_On_update
AFTER UPDATE ON Bulk_SaleSub
BEGIN
    ------- Bulk_SaleSub --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Amount = BSale_Amount - OLD.AmountSub,
        Discount     = Discount     - OLD.DiscountSub,
        Vat_Amount   = Vat_Amount   - OLD.VAmountSub,
        BSaleCost    = BSaleCost    - OLD.BSaleCostSub
    WHERE IDBSale = OLD.IDBSale;
    UPDATE Bulk_Sale
    SET
        BSale_Amount = BSale_Amount + NEW.AmountSub,
        Discount     = Discount     + NEW.DiscountSub,
        Vat_Amount   = Vat_Amount   + NEW.VAmountSub,
        BSaleCost    = BSaleCost    + NEW.BSaleCostSub
    WHERE IDBSale = NEW.IDBSale;
END;

-- ============================================
-- Bulk_SaleExp Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_SaleExp (
    IDBSaleExpense INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDBSale        INTEGER  NOT NULL,
    IDD            INTEGER  NOT NULL,
    IDPaid         INTEGER  NOT NULL,
    IDLogin        INTEGER  NOT NULL   DEFAULT 0,
    IDCashier      INTEGER  NOT NULL   DEFAULT 10,
    IDSupplier     INTEGER  NOT NULL,
    ExpDescription TEXT     NULL,
    BSale_Exp      REAL     DEFAULT 0.0,
    BSale_ExpPaid  REAL     DEFAULT 0.0,
    FOREIGN KEY (IDBSale) REFERENCES Bulk_Sale (IDBSale),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Bulk_SaleExp
-- ============================================

--****** Trigger Bulk_SaleExp_On_insert ******
DROP TRIGGER IF EXISTS Bulk_SaleExp_On_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleExp_On_insert
AFTER INSERT ON Bulk_SaleExp
BEGIN
    ------- Bulk_SaleExp --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Exp     = BSale_Exp     + NEW.BSale_Exp,
        BSale_ExpPaid = BSale_ExpPaid + NEW.BSale_ExpPaid
    WHERE IDBSale = NEW.IDBSale;

    ------- Bulk_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleExpPaid = Bulk_SaleExpPaid + NEW.BSale_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_SaleExp --- To Bulk_SaleExpCash --------------------------------------
    INSERT INTO Bulk_SaleExpCash (IDBSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_ExpPaid)
    SELECT NEW.IDBSaleExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.BSale_ExpPaid
    WHERE NEW.BSale_ExpPaid <> 0;
END;

--****** Trigger Bulk_SaleExp_On_update ******
DROP TRIGGER IF EXISTS Bulk_SaleExp_On_update;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleExp_On_update
AFTER UPDATE ON Bulk_SaleExp
BEGIN
    ------- Bulk_SaleExp --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Exp     = BSale_Exp     - OLD.BSale_Exp,
        BSale_ExpPaid = BSale_ExpPaid - OLD.BSale_ExpPaid
    WHERE IDBSale = OLD.IDBSale;
    UPDATE Bulk_Sale
    SET
        BSale_Exp     = BSale_Exp     + NEW.BSale_Exp,
        BSale_ExpPaid = BSale_ExpPaid + NEW.BSale_ExpPaid
    WHERE IDBSale = NEW.IDBSale;

    ------- Bulk_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleExpPaid = Bulk_SaleExpPaid - OLD.BSale_ExpPaid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Bulk_SaleExpPaid = Bulk_SaleExpPaid + NEW.BSale_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_SaleExp --- To Bulk_SaleExpCash --------------------------------------
    INSERT INTO Bulk_SaleExpCash (IDBSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_ExpPaid)
    SELECT OLD.IDBSaleExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.BSale_ExpPaid
    WHERE NEW.BSale_ExpPaid <> OLD.BSale_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Bulk_SaleExpCash (IDBSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_ExpPaid)
    SELECT NEW.IDBSaleExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.BSale_ExpPaid
    WHERE NEW.BSale_ExpPaid <> OLD.BSale_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Bulk_SaleExp_On_delete ******
DROP TRIGGER IF EXISTS Bulk_SaleExp_On_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_SaleExp_On_delete
AFTER DELETE ON Bulk_SaleExp
BEGIN
    ------- Bulk_SaleExp --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Exp     = BSale_Exp     - OLD.BSale_Exp,
        BSale_ExpPaid = BSale_ExpPaid - OLD.BSale_ExpPaid
    WHERE IDBSale = OLD.IDBSale;

    ------- Bulk_SaleExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleExpPaid = Bulk_SaleExpPaid - OLD.BSale_ExpPaid WHERE IDPaid = OLD.IDPaid;

    ------- Bulk_SaleExp --- To Bulk_SaleExpCash --------------------------------------
    INSERT INTO Bulk_SaleExpCash (IDBSaleExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_ExpPaid)
    SELECT OLD.IDBSaleExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.BSale_ExpPaid
    WHERE OLD.BSale_ExpPaid <> 0;
END;

-- ============================================
-- Bulk_SalePayment Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_SalePayment (
    IDBSalePayment INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBSale        INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 0,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    PaymentDate    INTEGER            DEFAULT 0,
    PaymentAmount  REAL               DEFAULT 0.0,
    PaymentType    TEXT               DEFAULT 'Cash',
    Description    TEXT               DEFAULT '_',
    CashIN         REAL               DEFAULT 0.0,
    Paid           REAL               DEFAULT 0.0,
    FOREIGN KEY (IDBSale) REFERENCES Bulk_Sale(IDBSale)
);

-- ============================================
-- Triggers for the Bulk_SalePayment
-- ============================================

--****** Trigger Bulk_SalePayment_On_insert ******
DROP TRIGGER IF EXISTS Bulk_SalePayment_after_insert;
DROP TRIGGER IF EXISTS BulkPayment_after_insert;
DROP TRIGGER IF EXISTS Bulk_SalePayment_On_insert;
DROP TRIGGER IF EXISTS BulkCash_after_insert;
DROP TRIGGER IF EXISTS BulkCash_after_update;
DROP TRIGGER IF EXISTS BulkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_SalePayment_On_insert
AFTER INSERT ON Bulk_SalePayment
BEGIN
    ------- Bulk_SalePayment --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Paid = BSale_Paid + NEW.Paid,
        CashIN     = CashIN     + NEW.CashIN
    WHERE IDBSale = NEW.IDBSale;

    ------- Bulk_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleCash = Bulk_SaleCash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_SalePayment --- To Bulk_SalePaymentCash --------------------------------------
    INSERT INTO Bulk_SalePaymentCash (IDBSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_Cash)
    SELECT NEW.IDBSalePayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> 0;
END;

--****** Trigger Bulk_SalePayment_On_update ******
DROP TRIGGER IF EXISTS Bulk_SalePayment_after_update;
DROP TRIGGER IF EXISTS BulkPayment_after_update;
DROP TRIGGER IF EXISTS Bulk_SalePayment_On_update;
DROP TRIGGER IF EXISTS BulkCash_after_insert;
DROP TRIGGER IF EXISTS BulkCash_after_update;
DROP TRIGGER IF EXISTS BulkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_SalePayment_On_update
AFTER UPDATE ON Bulk_SalePayment
BEGIN
    ------- Bulk_SalePayment --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale SET BSale_Paid = BSale_Paid - OLD.Paid, CashIN = CashIN - OLD.CashIN WHERE IDBSale = OLD.IDBSale;
    UPDATE Bulk_Sale SET BSale_Paid = BSale_Paid + NEW.Paid, CashIN = CashIN + NEW.CashIN WHERE IDBSale = NEW.IDBSale;

    ------- Bulk_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleCash = Bulk_SaleCash - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Bulk_SaleCash = Bulk_SaleCash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_SalePayment --- To Bulk_SalePaymentCash --------------------------------------
    INSERT INTO Bulk_SalePaymentCash (IDBSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_Cash)
    SELECT OLD.IDBSalePayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Bulk_SalePaymentCash (IDBSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_Cash)
    SELECT NEW.IDBSalePayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Bulk_SalePayment_On_delete ******
DROP TRIGGER IF EXISTS Bulk_SalePayment_after_delete;
DROP TRIGGER IF EXISTS BulkPayment_after_delete;
DROP TRIGGER IF EXISTS Bulk_SalePayment_On_delete;
DROP TRIGGER IF EXISTS BulkCash_after_insert;
DROP TRIGGER IF EXISTS BulkCash_after_update;
DROP TRIGGER IF EXISTS BulkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_SalePayment_On_delete
AFTER DELETE ON Bulk_SalePayment
BEGIN
    ------- Bulk_SalePayment --- To Bulk_Sale --------------------------------------
    UPDATE Bulk_Sale
    SET
        BSale_Paid = BSale_Paid - OLD.Paid,
        CashIN     = CashIN     - OLD.CashIN
    WHERE IDBSale = OLD.IDBSale;

    ------- Bulk_SalePayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_SaleCash = Bulk_SaleCash - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Bulk_SalePayment --- To Bulk_SalePaymentCash --------------------------------------
    INSERT INTO Bulk_SalePaymentCash (IDBSalePayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BSale_Cash)
    SELECT OLD.IDBSalePayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE OLD.Paid <> 0;
END;


-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Bulk_Sale_IDD ON Bulk_Sale (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_Sale_IDPaid ON Bulk_Sale (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_Sale_IDCustomer ON Bulk_Sale (IDCustomer);
CREATE INDEX IF NOT EXISTS idx_Bulk_Sale_IDStatus ON Bulk_Sale (IDStatus);

CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDBSalePayment ON Bulk_SalePaymentCash (IDBSalePayment);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDD ON Bulk_SalePaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDPaid ON Bulk_SalePaymentCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDLogin ON Bulk_SalePaymentCash (IDLogin);
CREATE INDEX IF NOT EXISTS idx_Bulk_SalePaymentCash_IDCashier ON Bulk_SalePaymentCash (IDCashier);

CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDBSaleExpense ON Bulk_SaleExpCash (IDBSaleExpense);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDD ON Bulk_SaleExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExpCash_IDPaid ON Bulk_SaleExpCash (IDPaid);

CREATE INDEX IF NOT EXISTS idx_Bulk_SaleSub_IDBSale ON Bulk_SaleSub (IDBSale);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleSub_IDBProduct ON Bulk_SaleSub (IDBProduct);

CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExp_IDBSale ON Bulk_SaleExp (IDBSale);
CREATE INDEX IF NOT EXISTS idx_Bulk_SaleExp_IDSupplier ON Bulk_SaleExp (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Bulk_SalePayment_IDBSale ON Bulk_SalePayment (IDBSale);


-- ====== Bulk_Purchase.sql ======
-- ============================================
-- Bulk_PurchPaymentCash Table — per-payment cash (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_PurchPaymentCash (
    IDBPurchPaymentCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBPurchPayment    INTEGER NOT NULL,
    IDD                INTEGER NOT NULL,
    IDUpdate           INTEGER NOT NULL,
    IDPaid             INTEGER NOT NULL,
    IDLogin            INTEGER NOT NULL,
    IDCashier          INTEGER NOT NULL,
    BPurch_Paid        REAL    DEFAULT 0.0,
    FOREIGN KEY (IDBPurchPayment) REFERENCES Bulk_PurchPayment(IDBPurchPayment) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDBPurchPayment ON Bulk_PurchPaymentCash (IDBPurchPayment);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDD ON Bulk_PurchPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDPaid ON Bulk_PurchPaymentCash (IDPaid);

-- ============================================
-- Bulk_PurchExpCash Table — per-expense paid (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_PurchExpCash (
    IDBPurchExpCash INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBPurchExpense INTEGER NOT NULL,
    IDD             INTEGER NOT NULL,
    IDUpdate        INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL,
    IDCashier       INTEGER NOT NULL,
    BPurch_ExpPaid  REAL    DEFAULT 0.0,
    FOREIGN KEY (IDBPurchExpense) REFERENCES Bulk_PurchExp(IDBPurchExpense) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDBPurchExpense ON Bulk_PurchExpCash (IDBPurchExpense);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDD ON Bulk_PurchExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDPaid ON Bulk_PurchExpCash (IDPaid);

-- ============================================
-- Triggers for Bulk_PurchPaymentCash removed
-- Bulk_PurchPaymentCash is now append-only log; Com_MainCash is updated directly by Bulk_PurchPayment_On_*
-- ============================================

-- ============================================
-- Triggers for Bulk_PurchExpCash removed
-- Bulk_PurchExpCash is now append-only log; Com_MainCash is updated directly by Bulk_PurchExp_On_*
-- ============================================

-- ============================================
-- Bulk_Purchase Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_Purchase (
    IDBPurchase    INTEGER PRIMARY KEY AUTOINCREMENT,
    Bill_No        TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
	IDSupplier     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 10,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    IDProducer     INTEGER NOT NULL   DEFAULT 11,
    IDDirector     INTEGER NOT NULL   DEFAULT 10,
    IDExecutor     INTEGER NOT NULL   DEFAULT 10,
    IDHelper       INTEGER NOT NULL   DEFAULT 10,
	BPurch_Amount  REAL               DEFAULT 0.0,
    Vat_Amount     REAL               DEFAULT 0.0,
    Discount       REAL               DEFAULT 0.0,
    Final_Amount   REAL               DEFAULT 0.0,
    BPurch_Paid    REAL               DEFAULT 0.0,
    BPurch_Debit   REAL               DEFAULT 0.0,
    BPurch_Exp     REAL               DEFAULT 0.0,
    BPurch_ExpPaid REAL               DEFAULT 0.0,
    Lock           INTEGER            DEFAULT 0,
    Returned       INTEGER            DEFAULT 0,
    Finalized      INTEGER            DEFAULT 0,
    Pay            INTEGER            DEFAULT 0,
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Bulk_Purchase
-- ============================================

-- Trigger: Bulk_Purchase_On_delete
DROP TRIGGER IF EXISTS Bulk_Purchase_On_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_Purchase_On_delete
AFTER DELETE ON Bulk_Purchase
BEGIN
    ------- Bulk_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Bulk_Purchase     = Bulk_Purchase     - (OLD.BPurch_Amount - OLD.Discount),
        Bulk_PurchaseVat  = Bulk_PurchaseVat  - OLD.Vat_Amount,
        Bulk_PurchasePaid = Bulk_PurchasePaid - OLD.BPurch_Paid
    WHERE IDDate = OLD.IDD;
END;

-- Trigger: Bulk_Purchase_On_insert
DROP TRIGGER IF EXISTS Bulk_Purchase_On_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_Purchase_On_insert
AFTER INSERT ON Bulk_Purchase
BEGIN
    ------- Bulk_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Bulk_Purchase     = Bulk_Purchase     + (NEW.BPurch_Amount - NEW.Discount),
        Bulk_PurchaseVat  = Bulk_PurchaseVat  + NEW.Vat_Amount,
        Bulk_PurchasePaid = Bulk_PurchasePaid + NEW.BPurch_Paid
    WHERE IDDate = NEW.IDD;
END;

-- Trigger: Bulk_Purchase_On_update
DROP TRIGGER IF EXISTS Bulk_Purchase_On_update;
CREATE TRIGGER IF NOT EXISTS Bulk_Purchase_On_update
AFTER UPDATE ON Bulk_Purchase
BEGIN
    ------- Bulk_Purchase --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Bulk_Purchase     = Bulk_Purchase     - (OLD.BPurch_Amount - OLD.Discount),
        Bulk_PurchaseVat  = Bulk_PurchaseVat  - OLD.Vat_Amount,
        Bulk_PurchasePaid = Bulk_PurchasePaid - OLD.BPurch_Paid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Bulk_Purchase     = Bulk_Purchase     + (NEW.BPurch_Amount - NEW.Discount),
        Bulk_PurchaseVat  = Bulk_PurchaseVat  + NEW.Vat_Amount,
        Bulk_PurchasePaid = Bulk_PurchasePaid + NEW.BPurch_Paid
    WHERE IDDate = NEW.IDD;
END;

-- ============================================
-- Bulk_PurchaseSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_PurchaseSub (
    IDBPurchaseSub INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDBPurchase    INTEGER  NOT NULL,
    IDBProduct     INTEGER  NOT NULL,
    Qty_Box        REAL     DEFAULT 0.0,
    Qty_Unit       REAL     DEFAULT 0.0,
    Rate_Box       REAL     DEFAULT 0.0,
    AmountSub      REAL     DEFAULT 0.0,
    DiscountSub    REAL     DEFAULT 0.0,
    VatSub         REAL     DEFAULT 0.0,
    VAmountSub     REAL     DEFAULT 0.0,
    TAmountSub     REAL,
    Type           TEXT     DEFAULT NULL,
    IDSupplier     INTEGER  DEFAULT NULL,
    P_Rate         REAL     DEFAULT 0.0,
    S_Rate         REAL     DEFAULT 0.0,
    B_Qty          REAL     DEFAULT 0.0,
    BS_Rate        REAL     DEFAULT 0.0,
    R_Qty          REAL     DEFAULT 0.0,
    RS_Rate        REAL     DEFAULT 0.0,
    Ret_Qty        REAL     DEFAULT 0.0,
    FOREIGN KEY (IDBProduct) REFERENCES Bulk_ProdProduct (IDBProduct),
    FOREIGN KEY (IDBPurchase) REFERENCES Bulk_Purchase (IDBPurchase)
);

-- ============================================
-- Triggers for the Bulk_PurchaseSub
-- ============================================

--****** Trigger Bulk_PurchaseSub_On_insert ******
DROP TRIGGER IF EXISTS Bulk_PurchaseSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchaseSub_On_insert
AFTER INSERT ON Bulk_PurchaseSub
BEGIN
    ------- Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Amount = BPurch_Amount + NEW.AmountSub,
        Discount      = Discount      + NEW.DiscountSub,
        Vat_Amount    = Vat_Amount    + NEW.VAmountSub,
        BPurch_Debit  = BPurch_Debit  + (NEW.AmountSub - NEW.DiscountSub)
    WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase  = Purchase  + NEW.Qty_Unit,
        Order_Qty = NEW.Qty_Box,
        P_Rate    = NEW.P_Rate,
        S_Rate    = NEW.S_Rate
    WHERE IDBProduct = NEW.IDBProduct;
END;

--****** Trigger Bulk_PurchaseSub_On_delete ******
DROP TRIGGER IF EXISTS Bulk_PurchaseSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchaseSub_On_delete
AFTER DELETE ON Bulk_PurchaseSub
BEGIN
    ------- Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Amount = BPurch_Amount - OLD.AmountSub,
        Discount      = Discount      - OLD.DiscountSub,
        Vat_Amount    = Vat_Amount    - OLD.VAmountSub,
        BPurch_Debit  = BPurch_Debit  - (OLD.AmountSub - OLD.DiscountSub)
    WHERE IDBPurchase = OLD.IDBPurchase;

    ------- Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase = Purchase - OLD.Qty_Unit
    WHERE IDBProduct = OLD.IDBProduct;
END;

--****** Trigger Bulk_PurchaseSub_On_update ******
DROP TRIGGER IF EXISTS Bulk_PurchaseSub_On_update;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchaseSub_On_update
AFTER UPDATE ON Bulk_PurchaseSub
BEGIN
    ------- Bulk_PurchaseSub --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Amount = BPurch_Amount - OLD.AmountSub,
        Discount      = Discount      - OLD.DiscountSub,
        Vat_Amount    = Vat_Amount    - OLD.VAmountSub,
        BPurch_Debit  = BPurch_Debit  - (OLD.AmountSub - OLD.DiscountSub)
    WHERE IDBPurchase = OLD.IDBPurchase;
    UPDATE Bulk_Purchase
    SET
        BPurch_Amount = BPurch_Amount + NEW.AmountSub,
        Discount      = Discount      + NEW.DiscountSub,
        Vat_Amount    = Vat_Amount    + NEW.VAmountSub,
        BPurch_Debit  = BPurch_Debit  + (NEW.AmountSub - NEW.DiscountSub)
    WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchaseSub --- To Bulk_ProdProduct --------------------------------------
    UPDATE Bulk_ProdProduct SET
        Purchase   = Purchase   + NEW.Qty_Unit - OLD.Qty_Unit,
        Order_Qty  = NEW.Qty_Box,
        P_Rate     = NEW.P_Rate,
        S_Rate     = NEW.S_Rate
    WHERE IDBProduct = NEW.IDBProduct;
END;

-- ============================================
-- Bulk_PurchExp Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_PurchExp (
    IDBPurchExpense INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDBPurchase     INTEGER  NOT NULL,
	IDD             INTEGER  NOT NULL,
    IDPaid          INTEGER  NOT NULL,
    IDLogin         INTEGER  NOT NULL   DEFAULT 0,
    IDCashier       INTEGER  NOT NULL   DEFAULT 10,
    IDSupplier      INTEGER  NOT NULL,
    ExpDescription  TEXT     NULL,
    BPurch_Exp      REAL     DEFAULT 0.0,
    BPurch_ExpPaid  REAL     DEFAULT 0.0,
    FOREIGN KEY (IDBPurchase) REFERENCES Bulk_Purchase (IDBPurchase),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Bulk_PurchExp
-- ============================================

--****** Trigger Bulk_PurchExp_On_insert ******
DROP TRIGGER IF EXISTS Bulk_PurchExp_On_insert;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchExp_On_insert
AFTER INSERT ON Bulk_PurchExp
BEGIN
    ------- Bulk_PurchExp --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Exp     = BPurch_Exp     + NEW.BPurch_Exp,
        BPurch_ExpPaid = BPurch_ExpPaid + NEW.BPurch_ExpPaid
    WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchaseExpPaid = Bulk_PurchaseExpPaid + NEW.BPurch_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_PurchExp --- To Bulk_PurchExpCash --------------------------------------
    INSERT INTO Bulk_PurchExpCash (IDBPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_ExpPaid)
    SELECT NEW.IDBPurchExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.BPurch_ExpPaid
    WHERE NEW.BPurch_ExpPaid <> 0;
END;

--****** Trigger Bulk_PurchExp_On_update ******
DROP TRIGGER IF EXISTS Bulk_PurchExp_On_update;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchExp_On_update
AFTER UPDATE ON Bulk_PurchExp
BEGIN
    ------- Bulk_PurchExp --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Exp     = BPurch_Exp     - OLD.BPurch_Exp,
        BPurch_ExpPaid = BPurch_ExpPaid - OLD.BPurch_ExpPaid
    WHERE IDBPurchase = OLD.IDBPurchase;
    UPDATE Bulk_Purchase
    SET
        BPurch_Exp     = BPurch_Exp     + NEW.BPurch_Exp,
        BPurch_ExpPaid = BPurch_ExpPaid + NEW.BPurch_ExpPaid
    WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchaseExpPaid = Bulk_PurchaseExpPaid - OLD.BPurch_ExpPaid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Bulk_PurchaseExpPaid = Bulk_PurchaseExpPaid + NEW.BPurch_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_PurchExp --- To Bulk_PurchExpCash --------------------------------------
    INSERT INTO Bulk_PurchExpCash (IDBPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_ExpPaid)
    SELECT OLD.IDBPurchExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.BPurch_ExpPaid
    WHERE NEW.BPurch_ExpPaid <> OLD.BPurch_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Bulk_PurchExpCash (IDBPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_ExpPaid)
    SELECT NEW.IDBPurchExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.BPurch_ExpPaid
    WHERE NEW.BPurch_ExpPaid <> OLD.BPurch_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Bulk_PurchExp_On_delete ******
DROP TRIGGER IF EXISTS Bulk_PurchExp_On_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchExp_On_delete
AFTER DELETE ON Bulk_PurchExp
BEGIN
    ------- Bulk_PurchExp --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Exp     = BPurch_Exp     - OLD.BPurch_Exp,
        BPurch_ExpPaid = BPurch_ExpPaid - OLD.BPurch_ExpPaid
    WHERE IDBPurchase = OLD.IDBPurchase;

    ------- Bulk_PurchExp --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchaseExpPaid = Bulk_PurchaseExpPaid - OLD.BPurch_ExpPaid WHERE IDPaid = OLD.IDPaid;

    ------- Bulk_PurchExp --- To Bulk_PurchExpCash --------------------------------------
    INSERT INTO Bulk_PurchExpCash (IDBPurchExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_ExpPaid)
    SELECT OLD.IDBPurchExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.BPurch_ExpPaid
    WHERE OLD.BPurch_ExpPaid <> 0;
END;

-- ============================================
-- Bulk_PurchPayment Table
-- ============================================
CREATE TABLE IF NOT EXISTS Bulk_PurchPayment (
    IDBPurchPayment INTEGER PRIMARY KEY AUTOINCREMENT,
    IDBPurchase     INTEGER NOT NULL,
    IDD             INTEGER NOT NULL,
    IDPaid          INTEGER NOT NULL,
    IDLogin         INTEGER NOT NULL   DEFAULT 0,
    IDCashier       INTEGER NOT NULL   DEFAULT 10,
    PaymentDate     INTEGER            DEFAULT 0,
    PaymentAmount   REAL               DEFAULT 0.0,
    PaymentType     TEXT               DEFAULT 'Cash',
    Description     TEXT               DEFAULT '_',
    Paid            REAL               DEFAULT 0.0,
    FOREIGN KEY (IDBPurchase) REFERENCES Bulk_Purchase (IDBPurchase)
);

-- ============================================
-- Triggers for the Bulk_PurchPayment
-- ============================================

--****** Trigger Bulk_PurchPayment_On_insert ******
DROP TRIGGER IF EXISTS Bulk_PurchPayment_after_insert;
DROP TRIGGER IF EXISTS PurchPayment_after_insert;
DROP TRIGGER IF EXISTS Bulk_PurchPayment_On_insert;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchPayment_On_insert
AFTER INSERT ON Bulk_PurchPayment
BEGIN
    ------- Bulk_PurchPayment --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Paid  = BPurch_Paid  + NEW.Paid,
        BPurch_Debit = BPurch_Debit - NEW.Paid
    WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchasePaid = Bulk_PurchasePaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_PurchPayment --- To Bulk_PurchPaymentCash --------------------------------------
    INSERT INTO Bulk_PurchPaymentCash (IDBPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_Paid)
    SELECT NEW.IDBPurchPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> 0;
END;

--****** Trigger Bulk_PurchPayment_On_update ******
DROP TRIGGER IF EXISTS Bulk_PurchPayment_after_update;
DROP TRIGGER IF EXISTS PurchPayment_after_update;
DROP TRIGGER IF EXISTS Bulk_PurchPayment_On_update;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchPayment_On_update
AFTER UPDATE ON Bulk_PurchPayment
BEGIN
    ------- Bulk_PurchPayment --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase SET BPurch_Paid = BPurch_Paid - OLD.Paid, BPurch_Debit = BPurch_Debit + OLD.Paid WHERE IDBPurchase = OLD.IDBPurchase;
    UPDATE Bulk_Purchase SET BPurch_Paid = BPurch_Paid + NEW.Paid, BPurch_Debit = BPurch_Debit - NEW.Paid WHERE IDBPurchase = NEW.IDBPurchase;

    ------- Bulk_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchasePaid = Bulk_PurchasePaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Bulk_PurchasePaid = Bulk_PurchasePaid + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Bulk_PurchPayment --- To Bulk_PurchPaymentCash --------------------------------------
    INSERT INTO Bulk_PurchPaymentCash (IDBPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_Paid)
    SELECT OLD.IDBPurchPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Bulk_PurchPaymentCash (IDBPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_Paid)
    SELECT NEW.IDBPurchPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Bulk_PurchPayment_On_delete ******
DROP TRIGGER IF EXISTS Bulk_PurchPayment_after_delete;
DROP TRIGGER IF EXISTS PurchPayment_after_delete;
DROP TRIGGER IF EXISTS Bulk_PurchPayment_On_delete;
DROP TRIGGER IF EXISTS PurchCash_after_insert;
DROP TRIGGER IF EXISTS PurchCash_after_update;
DROP TRIGGER IF EXISTS PurchCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Bulk_PurchPayment_On_delete
AFTER DELETE ON Bulk_PurchPayment
BEGIN
    ------- Bulk_PurchPayment --- To Bulk_Purchase --------------------------------------
    UPDATE Bulk_Purchase
    SET
        BPurch_Paid  = BPurch_Paid  - OLD.Paid,
        BPurch_Debit = BPurch_Debit + OLD.Paid
    WHERE IDBPurchase = OLD.IDBPurchase;

    ------- Bulk_PurchPayment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Bulk_PurchasePaid = Bulk_PurchasePaid - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Bulk_PurchPayment --- To Bulk_PurchPaymentCash --------------------------------------
    INSERT INTO Bulk_PurchPaymentCash (IDBPurchPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, BPurch_Paid)
    SELECT OLD.IDBPurchPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE OLD.Paid <> 0;
END;

-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Bulk_Purchase_IDD ON Bulk_Purchase (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_Purchase_IDPaid ON Bulk_Purchase (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_Purchase_IDSupplier ON Bulk_Purchase (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDBPurchPayment ON Bulk_PurchPaymentCash (IDBPurchPayment);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDD ON Bulk_PurchPaymentCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDPaid ON Bulk_PurchPaymentCash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDLogin ON Bulk_PurchPaymentCash (IDLogin);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPaymentCash_IDCashier ON Bulk_PurchPaymentCash (IDCashier);

CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDBPurchExpense ON Bulk_PurchExpCash (IDBPurchExpense);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDD ON Bulk_PurchExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExpCash_IDPaid ON Bulk_PurchExpCash (IDPaid);

CREATE INDEX IF NOT EXISTS idx_Bulk_PurchaseSub_IDBPurchase ON Bulk_PurchaseSub (IDBPurchase);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchaseSub_IDBProduct ON Bulk_PurchaseSub (IDBProduct);

CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExp_IDBPurchase ON Bulk_PurchExp (IDBPurchase);
CREATE INDEX IF NOT EXISTS idx_Bulk_PurchExp_IDSupplier ON Bulk_PurchExp (IDSupplier);

CREATE INDEX IF NOT EXISTS idx_Bulk_PurchPayment_IDBPurchase ON Bulk_PurchPayment (IDBPurchase);


-- ====== Work.sql ======
-- ============================================
-- Work_Cash Table � per-payment cash (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Work_Cash (
    IDWorkCash     INTEGER PRIMARY KEY AUTOINCREMENT,
    IDWorkPayment  INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Work_Cash      REAL    DEFAULT 0.0,
    FOREIGN KEY (IDWorkPayment) REFERENCES Work_Payment(IDWorkPayment) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDWorkPayment ON Work_Cash (IDWorkPayment);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDD ON Work_Cash (IDD);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDPaid ON Work_Cash (IDPaid);

-- ============================================
-- Work_ExpCash Table � per-expense paid (Day/Cash log)
-- ============================================
CREATE TABLE IF NOT EXISTS Work_ExpCash (
    IDWorkCash     INTEGER PRIMARY KEY AUTOINCREMENT,
    IDWorkExpense  INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDUpdate       INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL,
    IDCashier      INTEGER NOT NULL,
    Work_ExpPaid   REAL    DEFAULT 0.0,
    FOREIGN KEY (IDWorkExpense) REFERENCES Work_WorkExpense(IDWorkExpense) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDWorkExpense ON Work_ExpCash (IDWorkExpense);
CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDD ON Work_ExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDPaid ON Work_ExpCash (IDPaid);

-- ============================================
-- Triggers for Work_Cash removed
-- Work_Cash is now append-only log; Com_MainCash is updated directly by Work_Payment_On_*
-- ============================================

-- ============================================
-- Triggers for Work_ExpCash removed
-- Work_ExpCash is now append-only log; Com_MainCash is updated directly by Work_WorkExpense_On_*
-- ============================================

-- ============================================
-- Work_Work lookup Tables
-- ============================================

CREATE TABLE IF NOT EXISTS Work_Status (
    IDStatus    INTEGER PRIMARY KEY AUTOINCREMENT,
    Label       TEXT    NOT NULL,
    Description TEXT,
    SortOrder   INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS Work_Stage (
    IDStage      INTEGER PRIMARY KEY AUTOINCREMENT,
    Label        TEXT    NOT NULL,
    Description  TEXT,
    SortOrder    INTEGER NOT NULL DEFAULT 0
);

-- ============================================
-- Work_Work Table
-- ============================================
CREATE TABLE IF NOT EXISTS Work_Work (
    IDWork  INTEGER PRIMARY KEY AUTOINCREMENT,
	Bill_No        TEXT    DEFAULT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDCustomer     INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 10,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    IDProducer     INTEGER NOT NULL   DEFAULT 11,
    IDDirector     INTEGER NOT NULL   DEFAULT 10,
    IDExecutor     INTEGER NOT NULL   DEFAULT 10,
    IDHelper       INTEGER NOT NULL   DEFAULT 10,
    IDStatus       INTEGER NOT NULL   DEFAULT 1,
    IDStage        INTEGER NOT NULL   DEFAULT 1,
    CashIN         REAL               DEFAULT 0.0,
    Work_Amount    REAL               DEFAULT 0.0,
    Vat_Amount     REAL               DEFAULT 0.0,
    Discount       REAL               DEFAULT 0.0,
    Final_Amount   REAL               DEFAULT 0.0,
    Work_Paid      REAL               DEFAULT 0.0,
    Work_Credit    REAL               DEFAULT 0.0,
    Prod_Amount    REAL               DEFAULT 0.0,
    Work_Exp       REAL               DEFAULT 0.0,
    Work_ExpPaid   REAL               DEFAULT 0.0,
    CashOut        REAL               DEFAULT 0.0,
    Lock           INTEGER            DEFAULT 0,
    Date_Order     INTEGER            DEFAULT 0,
    Time_Order     INTEGER            DEFAULT 0,
    Pending        INTEGER            DEFAULT 0,
    Refunded       INTEGER            DEFAULT 0,
    Finalized      INTEGER            DEFAULT 0,
    Pay            INTEGER            DEFAULT 0,
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer),
    FOREIGN KEY (IDStatus) REFERENCES Work_Status(IDStatus),
    FOREIGN KEY (IDStage) REFERENCES Work_Stage(IDStage)
);

-- ============================================
-- Triggers for the Work_Work
-- ============================================

-- Trigger: Work_Work_On_delete
DROP TRIGGER IF EXISTS Work_Work_after_delete;
DROP TRIGGER IF EXISTS Work_Work_On_delete;
CREATE TRIGGER IF NOT EXISTS Work_Work_On_delete
AFTER DELETE ON Work_Work
BEGIN
    ------- Work_Work --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Work_Work        = Work_Work        - (OLD.Work_Amount - OLD.Discount),
        Work_WorkVat     = Work_WorkVat     - OLD.Vat_Amount,
        Work_WorkCost    = Work_WorkCost    - OLD.Prod_Amount,
        Work_WorkPaid    = Work_WorkPaid    - OLD.Work_Paid,
        Work_WorkExp     = Work_WorkExp     - OLD.Work_Exp,
        Work_WorkExpPaid = Work_WorkExpPaid - OLD.Work_ExpPaid
    WHERE IDDate = OLD.IDD;
END;

-- Trigger: Work_Work_On_insert
DROP TRIGGER IF EXISTS Work_Work_after_insert;
DROP TRIGGER IF EXISTS Work_Work_On_insert;
CREATE TRIGGER IF NOT EXISTS Work_Work_On_insert
AFTER INSERT ON Work_Work
BEGIN
    ------- Work_Work --- To Com_Main --------------------------------------
    UPDATE Com_Main
    SET
        Work_Work        = Work_Work        + (NEW.Work_Amount - NEW.Discount),
        Work_WorkVat     = Work_WorkVat     + NEW.Vat_Amount,
        Work_WorkCost    = Work_WorkCost    + NEW.Prod_Amount,
        Work_WorkPaid    = Work_WorkPaid    + NEW.Work_Paid,
        Work_WorkExp     = Work_WorkExp     + NEW.Work_Exp,
        Work_WorkExpPaid = Work_WorkExpPaid + NEW.Work_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- Trigger: Work_Work_On_update
DROP TRIGGER IF EXISTS Work_Work_after_update;
DROP TRIGGER IF EXISTS Work_Work_On_update;
CREATE TRIGGER IF NOT EXISTS Work_Work_On_update
AFTER UPDATE ON Work_Work
BEGIN
    ------- Work_Work --- To Com_Main --------------------------------------
    UPDATE Com_Main SET
        Work_Work        = Work_Work        - (OLD.Work_Amount - OLD.Discount),
        Work_WorkVat     = Work_WorkVat     - OLD.Vat_Amount,
        Work_WorkCost    = Work_WorkCost    - OLD.Prod_Amount,
        Work_WorkPaid    = Work_WorkPaid    - OLD.Work_Paid,
        Work_WorkExp     = Work_WorkExp     - OLD.Work_Exp,
        Work_WorkExpPaid = Work_WorkExpPaid - OLD.Work_ExpPaid
    WHERE IDDate = OLD.IDD;
    UPDATE Com_Main SET
        Work_Work        = Work_Work        + (NEW.Work_Amount - NEW.Discount),
        Work_WorkVat     = Work_WorkVat     + NEW.Vat_Amount,
        Work_WorkCost    = Work_WorkCost    + NEW.Prod_Amount,
        Work_WorkPaid    = Work_WorkPaid    + NEW.Work_Paid,
        Work_WorkExp     = Work_WorkExp     + NEW.Work_Exp,
        Work_WorkExpPaid = Work_WorkExpPaid + NEW.Work_ExpPaid
    WHERE IDDate = NEW.IDD;
END;

-- ============================================
-- Work_WorkSub lookup Tables
-- ============================================
CREATE TABLE IF NOT EXISTS Work_Category (
    IDCategory  INTEGER PRIMARY KEY AUTOINCREMENT,
    Category text NOT NULL,
    SortOrder integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Work_Description (
    IDDescription  INTEGER PRIMARY KEY AUTOINCREMENT,
    Description text NOT NULL,
    SortOrder integer NOT NULL DEFAULT 0
);

-- ============================================
-- Work_WorkSub Table
-- ============================================
CREATE TABLE IF NOT EXISTS Work_WorkSub (
    IDWorkSub      INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDWork         INTEGER  NOT NULL,
    IDCategory     INTEGER  NOT NULL,
    Description    TEXT     NULL,
    Qty            REAL     DEFAULT 1.0,
    Rate           REAL     DEFAULT 0.0,
    AmountSub      REAL     DEFAULT 0.0,
    DiscountSub    REAL     DEFAULT 0.0,
    VatSub         REAL     DEFAULT 0.0,
    VAmountSub     REAL     DEFAULT 0.0,
    TAmountSub     REAL,
    FOREIGN KEY (IDCategory) REFERENCES Work_Category (IDCategory),
    FOREIGN KEY (IDWork) REFERENCES Work_Work (IDWork)
);

-- ============================================
-- Work_WorkExpense Table
-- ============================================
CREATE TABLE IF NOT EXISTS Work_WorkExpense (
    IDWorkExpense  INTEGER  PRIMARY KEY AUTOINCREMENT,
    IDWork         INTEGER  NOT NULL,
    IDD            INTEGER  NOT NULL,
    IDPaid         INTEGER  NOT NULL,
    IDLogin        INTEGER  NOT NULL   DEFAULT 0,
    IDCashier      INTEGER  NOT NULL   DEFAULT 10,
    IDSupplier     INTEGER  NOT NULL,
    ExpDescription TEXT     NULL,
    Work_Exp       REAL     DEFAULT 0.0,
    Work_ExpPaid   REAL     DEFAULT 0.0,
    FOREIGN KEY (IDWork) REFERENCES Work_Work (IDWork),
    FOREIGN KEY (IDSupplier) REFERENCES Com_Supplier (IDSupplier)
);

-- ============================================
-- Triggers for the Work_WorkExpense
-- ============================================

--****** Trigger Work_WorkExpense_On_insert ******
DROP TRIGGER IF EXISTS WorkExpense_after_insert;
DROP TRIGGER IF EXISTS WorkExpenseCash_after_insert;
DROP TRIGGER IF EXISTS Work_Expense_On_insert;
DROP TRIGGER IF EXISTS Work_WorkExpense_On_insert;
CREATE TRIGGER IF NOT EXISTS Work_WorkExpense_On_insert
AFTER INSERT ON Work_WorkExpense
BEGIN
    ------- Work_WorkExpense --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Exp = Work_Exp + NEW.Work_Exp,
        Work_ExpPaid = Work_ExpPaid + NEW.Work_ExpPaid
    WHERE IDWork = NEW.IDWork;

    ------- Work_WorkExpense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_ExpPaid = Work_ExpPaid + NEW.Work_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Work_WorkExpense --- To Work_ExpCash --------------------------------------
    INSERT INTO Work_ExpCash (IDWorkExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_ExpPaid)
    SELECT NEW.IDWorkExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Work_ExpPaid
    WHERE NEW.Work_ExpPaid <> 0;
END;

--****** Trigger Work_WorkExpense_On_update ******
DROP TRIGGER IF EXISTS WorkExpense_after_update;
DROP TRIGGER IF EXISTS WorkExpenseCash_after_update;
DROP TRIGGER IF EXISTS Work_Expense_On_update;
DROP TRIGGER IF EXISTS Work_WorkExpense_On_update;
CREATE TRIGGER IF NOT EXISTS Work_WorkExpense_On_update
AFTER UPDATE ON Work_WorkExpense
BEGIN
    ------- Work_WorkExpense --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Exp = Work_Exp - OLD.Work_Exp,
        Work_ExpPaid = Work_ExpPaid - OLD.Work_ExpPaid
    WHERE IDWork = OLD.IDWork;
    UPDATE Work_Work
    SET
        Work_Exp = Work_Exp + NEW.Work_Exp,
        Work_ExpPaid = Work_ExpPaid + NEW.Work_ExpPaid
    WHERE IDWork = NEW.IDWork;

    ------- Work_WorkExpense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_ExpPaid = Work_ExpPaid - OLD.Work_ExpPaid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Work_ExpPaid = Work_ExpPaid + NEW.Work_ExpPaid WHERE IDPaid = NEW.IDPaid;

    ------- Work_WorkExpense --- To Work_ExpCash --------------------------------------
    INSERT INTO Work_ExpCash (IDWorkExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_ExpPaid)
    SELECT OLD.IDWorkExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Work_ExpPaid
    WHERE NEW.Work_ExpPaid <> OLD.Work_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Work_ExpCash (IDWorkExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_ExpPaid)
    SELECT NEW.IDWorkExpense, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Work_ExpPaid
    WHERE NEW.Work_ExpPaid <> OLD.Work_ExpPaid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Work_WorkExpense_On_delete ******
DROP TRIGGER IF EXISTS WorkExpense_after_delete;
DROP TRIGGER IF EXISTS WorkExpenseCash_after_delete;
DROP TRIGGER IF EXISTS Work_Expense_On_delete;
DROP TRIGGER IF EXISTS Work_WorkExpense_On_delete;
CREATE TRIGGER IF NOT EXISTS Work_WorkExpense_On_delete
AFTER DELETE ON Work_WorkExpense
BEGIN
    ------- Work_WorkExpense --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Exp = Work_Exp - OLD.Work_Exp,
        Work_ExpPaid = Work_ExpPaid - OLD.Work_ExpPaid
    WHERE IDWork = OLD.IDWork;

    ------- Work_WorkExpense --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_ExpPaid = Work_ExpPaid - OLD.Work_ExpPaid WHERE IDPaid = OLD.IDPaid;

    ------- Work_WorkExpense --- To Work_ExpCash --------------------------------------
    INSERT INTO Work_ExpCash (IDWorkExpense, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_ExpPaid)
    SELECT OLD.IDWorkExpense, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Work_ExpPaid
    WHERE OLD.Work_ExpPaid <> 0;
END;

-- ============================================
-- Triggers for the Work_WorkSub (merged, like Work_Payment)
-- ============================================

--****** Trigger Work_WorkSub_On_insert ******
DROP TRIGGER IF EXISTS Work_WorkSub_On_insert;
CREATE TRIGGER IF NOT EXISTS Work_WorkSub_On_insert
AFTER INSERT ON Work_WorkSub
BEGIN
    ------- Work_WorkSub --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Amount = Work_Amount + NEW.AmountSub,
        Discount = Discount + NEW.DiscountSub,
        Vat_Amount = Vat_Amount + NEW.VAmountSub
    WHERE IDWork = NEW.IDWork;
END;

--****** Trigger Work_WorkSub_On_delete ******
DROP TRIGGER IF EXISTS Work_WorkSub_On_delete;
CREATE TRIGGER IF NOT EXISTS Work_WorkSub_On_delete
AFTER DELETE ON Work_WorkSub
BEGIN
    ------- Work_WorkSub --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Amount = Work_Amount - OLD.AmountSub,
        Discount = Discount - OLD.DiscountSub,
        Vat_Amount = Vat_Amount - OLD.VAmountSub
    WHERE IDWork = OLD.IDWork;
END;

--****** Trigger Work_WorkSub_On_update ******
DROP TRIGGER IF EXISTS Work_WorkSub_On_update;
CREATE TRIGGER IF NOT EXISTS Work_WorkSub_On_update
AFTER UPDATE ON Work_WorkSub
BEGIN
    ------- Work_WorkSub --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Amount = Work_Amount - OLD.AmountSub,
        Discount = Discount - OLD.DiscountSub,
        Vat_Amount = Vat_Amount - OLD.VAmountSub
    WHERE IDWork = OLD.IDWork;
    UPDATE Work_Work
    SET
        Work_Amount = Work_Amount + NEW.AmountSub,
        Discount = Discount + NEW.DiscountSub,
        Vat_Amount = Vat_Amount + NEW.VAmountSub
    WHERE IDWork = NEW.IDWork;
END;

-- ============================================
-- Work_Product  Table
-- ============================================

CREATE TABLE IF NOT EXISTS Work_Product (
    IDWorkProduct  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDWork         INTEGER NOT NULL,
    IDProduct      INTEGER NOT NULL,
    Qty            REAL    DEFAULT 1.0,
    PRate          REAL    DEFAULT 0.0,
    M_Rate         REAL    DEFAULT 0.0,
    PAmount        REAL    DEFAULT 0.0,
    FOREIGN KEY (IDProduct) REFERENCES Prod_Product(IDProduct),
    FOREIGN KEY (IDWork) REFERENCES Work_Work (IDWork) ON DELETE CASCADE
);

-- ============================================
-- Triggers for the Work_Product
-- ============================================

-- Trigger: WorkProduct_after_delete
DROP TRIGGER IF EXISTS WorkProduct_after_delete;
CREATE TRIGGER IF NOT EXISTS WorkProduct_after_delete
AFTER DELETE ON Work_Product
BEGIN
    ------- Work_Product --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET Prod_Amount = Prod_Amount - OLD.PAmount
    WHERE IDWork = OLD.IDWork;

    ------- Work_Product --- To Prod_Product --------------------------------------
    UPDATE Prod_Product
    SET Work = Work - OLD.Qty
    WHERE IDProduct = OLD.IDProduct;
END;

-- Trigger: WorkProduct_after_insert
DROP TRIGGER IF EXISTS WorkProduct_after_insert;
CREATE TRIGGER IF NOT EXISTS WorkProduct_after_insert
AFTER INSERT ON Work_Product
BEGIN
    ------- Work_Product --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET Prod_Amount = Prod_Amount + NEW.PAmount
    WHERE IDWork = NEW.IDWork;

    ------- Work_Product --- To Prod_Product --------------------------------------
    UPDATE Prod_Product
    SET Work = Work + NEW.Qty
    WHERE IDProduct = NEW.IDProduct;
END;

-- Trigger: WorkProduct_after_update
DROP TRIGGER IF EXISTS WorkProduct_after_update;
CREATE TRIGGER IF NOT EXISTS WorkProduct_after_update
AFTER UPDATE ON Work_Product
BEGIN
    ------- Work_Product --- To Work_Work --------------------------------------
    UPDATE Work_Work SET Prod_Amount = Prod_Amount - OLD.PAmount WHERE IDWork = OLD.IDWork;
    UPDATE Work_Work SET Prod_Amount = Prod_Amount + NEW.PAmount WHERE IDWork = NEW.IDWork;
    UPDATE Prod_Product SET Work = Work - OLD.Qty WHERE IDProduct = OLD.IDProduct;
    UPDATE Prod_Product SET Work = Work + NEW.Qty WHERE IDProduct = NEW.IDProduct;
END;

-- ============================================
-- Work_Payment Table
-- ============================================

CREATE TABLE IF NOT EXISTS Work_Payment (
    IDWorkPayment  INTEGER PRIMARY KEY AUTOINCREMENT,
    IDWork         INTEGER NOT NULL,
    IDD            INTEGER NOT NULL,
    IDPaid         INTEGER NOT NULL,
    IDLogin        INTEGER NOT NULL   DEFAULT 0,
    IDCashier      INTEGER NOT NULL   DEFAULT 10,
    PaymentType    TEXT    DEFAULT 'Cash',
    Description    TEXT    DEFAULT '_',
    CashIN         REAL    DEFAULT 0.0,
    Paid           REAL    DEFAULT 0.0,
    FOREIGN KEY (IDWork) REFERENCES Work_Work (IDWork)
);

-- ============================================
-- Triggers for the Work_Payment
-- ============================================

--****** Trigger Work_Payment_On_insert ******
DROP TRIGGER IF EXISTS WorkPayment_after_insert;
DROP TRIGGER IF EXISTS WorkPaymentCash_after_insert;
DROP TRIGGER IF EXISTS Work_Payment_On_insert;
DROP TRIGGER IF EXISTS WorkCash_after_insert;
DROP TRIGGER IF EXISTS WorkCash_after_update;
DROP TRIGGER IF EXISTS WorkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Work_Payment_On_insert
AFTER INSERT ON Work_Payment
BEGIN
    ------- Work_Payment --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Paid = Work_Paid + NEW.Paid,
        CashIN = CashIN + NEW.CashIN
    WHERE IDWork = NEW.IDWork;

    ------- Work_Payment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_Cash = Work_Cash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Work_Payment --- To Work_Cash --------------------------------------
    INSERT INTO Work_Cash (IDWorkPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_Cash)
    SELECT NEW.IDWorkPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> 0;
END;

--****** Trigger Work_Payment_On_update ******
DROP TRIGGER IF EXISTS WorkPayment_after_update;
DROP TRIGGER IF EXISTS WorkPaymentCash_after_update;
DROP TRIGGER IF EXISTS Work_Payment_On_update;
DROP TRIGGER IF EXISTS WorkCash_after_insert;
DROP TRIGGER IF EXISTS WorkCash_after_update;
DROP TRIGGER IF EXISTS WorkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Work_Payment_On_update
AFTER UPDATE ON Work_Payment
BEGIN
    ------- Work_Payment --- To Work_Work --------------------------------------
    UPDATE Work_Work SET Work_Paid = Work_Paid - OLD.Paid, CashIN = CashIN - OLD.CashIN WHERE IDWork = OLD.IDWork;
    UPDATE Work_Work SET Work_Paid = Work_Paid + NEW.Paid, CashIN = CashIN + NEW.CashIN WHERE IDWork = NEW.IDWork;

    ------- Work_Payment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_Cash = Work_Cash - OLD.Paid WHERE IDPaid = OLD.IDPaid;
    UPDATE Com_MainCash SET Work_Cash = Work_Cash + NEW.Paid WHERE IDPaid = NEW.IDPaid;

    ------- Work_Payment --- To Work_Cash --------------------------------------
    INSERT INTO Work_Cash (IDWorkPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_Cash)
    SELECT OLD.IDWorkPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
    INSERT INTO Work_Cash (IDWorkPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_Cash)
    SELECT NEW.IDWorkPayment, NEW.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), NEW.IDPaid, NEW.IDLogin, NEW.IDCashier, NEW.Paid
    WHERE NEW.Paid <> OLD.Paid OR NEW.IDPaid <> OLD.IDPaid OR NEW.IDCashier <> OLD.IDCashier;
END;

--****** Trigger Work_Payment_On_delete ******
DROP TRIGGER IF EXISTS WorkPayment_after_delete;
DROP TRIGGER IF EXISTS WorkPaymentCash_after_delete;
DROP TRIGGER IF EXISTS Work_Payment_On_delete;
DROP TRIGGER IF EXISTS WorkCash_after_insert;
DROP TRIGGER IF EXISTS WorkCash_after_update;
DROP TRIGGER IF EXISTS WorkCash_after_delete;
CREATE TRIGGER IF NOT EXISTS Work_Payment_On_delete
AFTER DELETE ON Work_Payment
BEGIN
    ------- Work_Payment --- To Work_Work --------------------------------------
    UPDATE Work_Work
    SET
        Work_Paid = Work_Paid - OLD.Paid,
        CashIN = CashIN - OLD.CashIN
    WHERE IDWork = OLD.IDWork;

    ------- Work_Payment --- To Com_MainCash --------------------------------------
    UPDATE Com_MainCash SET Work_Cash = Work_Cash - OLD.Paid WHERE IDPaid = OLD.IDPaid;

    ------- Work_Payment --- To Work_Cash --------------------------------------
    INSERT INTO Work_Cash (IDWorkPayment, IDD, IDUpdate, IDPaid, IDLogin, IDCashier, Work_Cash)
    SELECT OLD.IDWorkPayment, OLD.IDD, CAST(substr(strftime('%Y%m%d%H%M%S','now','+4 hours'),3) AS INTEGER), OLD.IDPaid, OLD.IDLogin, OLD.IDCashier, -OLD.Paid
    WHERE OLD.Paid <> 0;
END;

-- ============================================
-- Indexes for Performance
-- ============================================
CREATE INDEX IF NOT EXISTS idx_Work_Category_Category ON Work_Category (Category);
CREATE INDEX IF NOT EXISTS idx_Work_Description_Description ON Work_Description (Description);

CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDWorkPayment ON Work_Cash (IDWorkPayment);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDD ON Work_Cash (IDD);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDPaid ON Work_Cash (IDPaid);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDLogin ON Work_Cash (IDLogin);
CREATE INDEX IF NOT EXISTS idx_Work_Cash_IDCashier ON Work_Cash (IDCashier);

CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDWorkExpense ON Work_ExpCash (IDWorkExpense);
CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDD ON Work_ExpCash (IDD);
CREATE INDEX IF NOT EXISTS idx_Work_ExpCash_IDPaid ON Work_ExpCash (IDPaid);

-- ============================================
-- Quotation Domain (standalone, versioned, no ledger impact)
-- ============================================
CREATE TABLE IF NOT EXISTS Quotation_Settings (
    IDSetting   INTEGER PRIMARY KEY CHECK (IDSetting = 1),
    CompanyName TEXT    NOT NULL DEFAULT '',
    Phone       TEXT,
    Address     TEXT,
    Email       TEXT,
    TRN         TEXT,
    Website     TEXT,
    DefaultVAT  REAL    NOT NULL DEFAULT 5.0,
    FooterNote  TEXT,
    UpdatedAt   INTEGER
);

CREATE TABLE IF NOT EXISTS Quotation_Status (
    IDStatus    INTEGER PRIMARY KEY AUTOINCREMENT,
    Label       TEXT    NOT NULL,
    Description TEXT,
    SortOrder   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Quotation (
    IDQuotation  INTEGER PRIMARY KEY AUTOINCREMENT,
    Qtn_No       TEXT    NOT NULL,
    Version      INTEGER NOT NULL DEFAULT 1,
    Is_Latest    INTEGER NOT NULL DEFAULT 1,
    IDD          INTEGER NOT NULL,
    ValidUntil   INTEGER,
    IDCustomer   INTEGER NOT NULL,
    Customer_Address TEXT,
    Customer_TRN     TEXT,
    IDSalesman   INTEGER,
    IDLogin      INTEGER NOT NULL DEFAULT 10,
    IDStatus     INTEGER NOT NULL DEFAULT 1,
    Currency     TEXT    NOT NULL DEFAULT 'AED',
    VAT_Percent  REAL    NOT NULL DEFAULT 5.0,
    Sub_Total    REAL    NOT NULL DEFAULT 0.0,
    Vat_Amount   REAL    NOT NULL DEFAULT 0.0,
    Total_Amount REAL    NOT NULL DEFAULT 0.0,
    Notes        TEXT,
    Terms        TEXT,
    CreatedAt    INTEGER,
    UpdatedAt    INTEGER,
    Is_Deleted   INTEGER NOT NULL DEFAULT 0,
    UNIQUE (Qtn_No, Version),
    FOREIGN KEY (IDCustomer) REFERENCES Com_Customer(IDCustomer),
    FOREIGN KEY (IDSalesman) REFERENCES Com_Resources(IDResources),
    FOREIGN KEY (IDStatus)   REFERENCES Quotation_Status(IDStatus)
);

CREATE TABLE IF NOT EXISTS Quotation_Item (
    IDQuotationItem INTEGER PRIMARY KEY AUTOINCREMENT,
    IDQuotation     INTEGER NOT NULL,
    SortOrder       INTEGER NOT NULL DEFAULT 0,
    Description     TEXT    NOT NULL DEFAULT '',
    Qty             REAL    NOT NULL DEFAULT 0.0,
    Price           REAL    NOT NULL DEFAULT 0.0,
    Total           REAL    NOT NULL DEFAULT 0.0,
    FOREIGN KEY (IDQuotation) REFERENCES Quotation(IDQuotation) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_Quotation_Qtn_No   ON Quotation (Qtn_No);
CREATE INDEX IF NOT EXISTS idx_Quotation_Latest   ON Quotation (Is_Latest);
CREATE INDEX IF NOT EXISTS idx_Quotation_IDD      ON Quotation (IDD);
CREATE INDEX IF NOT EXISTS idx_Quotation_Customer ON Quotation (IDCustomer);
CREATE INDEX IF NOT EXISTS idx_QuotationItem_Qtn  ON Quotation_Item (IDQuotation);

-- ============================================
-- Chat Tables — WR-Chat (staff-only messaging)
-- ============================================
CREATE TABLE IF NOT EXISTS `Chat_Conversation` (
  IDConversation INTEGER PRIMARY KEY AUTOINCREMENT,
  ChatName TEXT,
  IsGroup INTEGER NOT NULL DEFAULT 0,
  CreatedBy INTEGER NOT NULL,
  CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  UpdatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (CreatedBy) REFERENCES Auth_User(IDUser)
);

CREATE TABLE IF NOT EXISTS `Chat_Participant` (
  IDParticipant INTEGER PRIMARY KEY AUTOINCREMENT,
  IDConversation INTEGER NOT NULL,
  IDUser INTEGER NOT NULL,
  LastReadIDMessage INTEGER NOT NULL DEFAULT 0,
  JoinedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  UNIQUE (IDConversation, IDUser),
  FOREIGN KEY (IDConversation) REFERENCES Chat_Conversation(IDConversation) ON DELETE CASCADE,
  FOREIGN KEY (IDUser) REFERENCES Auth_User(IDUser)
);

CREATE TABLE IF NOT EXISTS `Chat_Message` (
  IDMessage INTEGER PRIMARY KEY AUTOINCREMENT,
  IDConversation INTEGER NOT NULL,
  IDUser INTEGER NOT NULL,
  Message TEXT NOT NULL,
  CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (IDConversation) REFERENCES Chat_Conversation(IDConversation) ON DELETE CASCADE,
  FOREIGN KEY (IDUser) REFERENCES Auth_User(IDUser)
);

CREATE INDEX IF NOT EXISTS idx_ChatParticipant_User         ON Chat_Participant (IDUser);
CREATE INDEX IF NOT EXISTS idx_ChatParticipant_Conversation ON Chat_Participant (IDConversation);
CREATE INDEX IF NOT EXISTS idx_ChatMessage_Conversation     ON Chat_Message (IDConversation, IDMessage);

-- ------------------------------------------------------------
-- Audio calls (WR-Chat): signaling rows polled by both peers
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `Chat_Call` (
  IDCall INTEGER PRIMARY KEY AUTOINCREMENT,
  IDConversation INTEGER NOT NULL,
  IDCaller INTEGER NOT NULL,
  IDCallee INTEGER NOT NULL,
  Status TEXT NOT NULL DEFAULT 'ringing',
  OfferSDP TEXT,
  AnswerSDP TEXT,
  CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  AnsweredAt INTEGER,
  EndedAt INTEGER,
  FOREIGN KEY (IDConversation) REFERENCES Chat_Conversation(IDConversation) ON DELETE CASCADE,
  FOREIGN KEY (IDCaller) REFERENCES Auth_User(IDUser),
  FOREIGN KEY (IDCallee) REFERENCES Auth_User(IDUser)
);

CREATE TABLE IF NOT EXISTS `Chat_CallIce` (
  IDIce INTEGER PRIMARY KEY AUTOINCREMENT,
  IDCall INTEGER NOT NULL,
  IDUser INTEGER NOT NULL,
  Candidate TEXT NOT NULL,
  CreatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (IDCall) REFERENCES Chat_Call(IDCall) ON DELETE CASCADE,
  FOREIGN KEY (IDUser) REFERENCES Auth_User(IDUser)
);

CREATE INDEX IF NOT EXISTS idx_ChatCall_Callee ON Chat_Call (IDCallee, Status);
CREATE INDEX IF NOT EXISTS idx_ChatCallIce_Call ON Chat_CallIce (IDCall, IDIce);
