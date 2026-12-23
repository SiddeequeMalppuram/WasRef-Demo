-- Migration 0002: Demo seed data (synthetic)
-- ============================================================================
-- WasRef-Demo seed: generic lookups + synthetic demo customers, suppliers,
-- products, users and sample transactions. NO real business data is included.
-- Applied on top of 0001_tables.sql by `pnpm demo:setup`.
-- ============================================================================

-- ====== Com_CustomerGroup ======
-- Com lookup tables: Com_PrintBarcode
-- No seed data required.

-- ====== switchboard menu + demo users ======
-- Seed: sw_menu-group, sw_menu-items, sw_menu-items-sub, Auth_User

INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(1,0,'basic-group','/dashboard');
INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(2,1,'guest-group',NULL);
INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(3,2,'admin-group','/dashboard');
INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(4,3,'super-admin-group','/dashboard');
INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(5,4,'work-group','/order-work-order');
INSERT OR IGNORE INTO `sw_menu-group` (IDGroup, GroupOrder, GroupName, GroupHref) VALUES(6,5,'sale-group',NULL);

INSERT OR IGNORE INTO `sw_menu-items` VALUES(1,1,0,'Products','AibIconProd','/prod-product-edit',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(2,4,12,'Switchboard','AibIconSwB','/dashboard/switchboard-edit',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(3,3,0,'Products','AibIconProd','/prod-product-edit',NULL,'2026-03-07 21:26:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(4,3,1,'Sale','AibIconSale',NULL,NULL,'2026-03-07 21:48:44');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(5,5,0,'Work','AibIconWork','/order-work-order',NULL,'2026-10-18 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(6,1,1,'Sale','AibIconSale',NULL,NULL,'2026-03-10 09:58:20');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(7,4,0,'Sale','AibIconSale',NULL,NULL,'2026-03-10 12:47:15');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(8,5,1,'Expenses','AibIconExp','/expenses',NULL,'2026-10-18 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(9,6,0,'T-Item','AibIconTotal',NULL,NULL,'2026-03-14 11:26:45');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(10,4,13,'Authentication','AibIconAuth','/dashboard/user-edit',NULL,'2026-03-15 05:43:30');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(11,4,7,'Customer','AibIconCust','/customer-edit',NULL,'2026-03-16 05:34:14');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(12,4,8,'Supplier','AibIconSup','/supplier-edit',NULL,'2026-03-16 19:58:55');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(13,4,9,'Product','AibIconProd','/prod-product-edit',NULL,'2026-04-03 16:50:58');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(14,4,1,'Work','AibIconWork','/work-main-orders',NULL,'2026-04-10 20:31:59');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(15,4,6,'Totals','AibIconTotal','/total-year','','2026-06-16 14:08:44');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(16,4,10,'Bulk-Prod','AibIconBProd','/bulkprod-product-edit',NULL,'2026-04-03 16:50:58');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(17,4,3,'Expenses','AibIconExp','/expenses',NULL,'2026-08-14 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(18,4,4,'Capital','AibIconCap','/capital',NULL,'2026-09-19 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(19,4,2,'Bulk','AibIconBulk','/bulk',NULL,'2026-09-19 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items` VALUES(20,4,5,'Cash','AibIconCash','/cash',NULL,'2026-09-19 00:00:00');

INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(1,1,0,'Show all products','AibIconProd','/products',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(2,1,1,'Add Product','AibIconProd','/products/new',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(3,10,2,'Resources-Edit','AibIconAuth','/dashboard/resources-edit',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(4,2,1,'Switchboard-Edit','AibIconSwB','dashboard/switchboard-edit',NULL,'2026-03-07 00:53:24');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(8,6,2,'from-prod','AibIconProd','new',NULL,'2026-03-07 21:42:11');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(9,4,0,'Add','AibIconSale','Order/new',NULL,'2026-03-07 21:51:05');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(10,3,0,'Add','AibIconProd','products/new',NULL,'2026-03-07 21:51:42');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(11,6,0,'Add Order','AibIconSale','order/new',NULL,'2026-03-10 10:01:07');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(12,7,0,'Add Sale','AibIconSale','/Orders-test',NULL,'2026-03-10 12:48:31');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(21,2,2,'Sub','AibIconSwB',NULL,NULL,'2026-03-15 05:04:11');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(22,10,0,'User-Edit','AibIconAuth','dashboard/user-edit',NULL,'2026-03-15 06:25:05');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(23,10,2,'Reso-Edit','AibIconAuth','dashboard/resources-edit',NULL,'2026-03-15 08:53:49');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(24,11,0,'Edit','AibIconCust','customer-edit',NULL,'2026-03-16 05:36:08');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(25,12,0,'Edit ','AibIconSup','supplier-edit',NULL,'2026-03-16 19:58:55');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(27,13,0,'Product-Edit','AibIconProd','prod-product-edit',NULL,'2026-04-03 16:52:59');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(28,13,1,'ProdCategory-Edit','AibIconProd','prod-category-edit',NULL,'2026-04-04 07:58:29');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(29,16,2,'Bulk-ProdCategory-Edit','AibIconProd','bulkprod-category-edit',NULL,'2026-04-06 14:19:04');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(30,16,3,'Bulk-ProdProduct-Edit','AibIconProd','bulkprod-product-edit',NULL,'2026-04-06 14:23:15');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(32,14,1,'WorkLookup-Edit','AibIconWork','work-lookup-edit',NULL,'2026-04-12 09:49:42');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(37,14,3,'WorkMainOrders','AibIconWork','work-main-orders','','2026-04-27 16:18:29');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(38,14,5,'OrderWorkOrder','AibIconWork','order-work-order','','2026-05-23 05:14:26');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(39,15,0,'Total','AibIconTotal','total-year','','2026-06-16 14:09:46');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(40,15,1,'Cash Total','AibIconTotal','total-cash','','2026-06-16 18:55:01');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(41,17,0,'Expenses','AibIconExp','expenses','','2026-08-14 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(42,18,0,'Capital','AibIconCap','capital','','2026-09-19 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(43,19,0,'Bulk','AibIconBulk','capital','','2026-09-19 00:00:00');
INSERT OR IGNORE INTO `sw_menu-items-sub` VALUES(44,20,0,'Cash','AibIconBulk','capital','','2026-09-19 00:00:00');

-- Demo users (plain-text passwords by design — demo only, never production)
INSERT OR IGNORE INTO `Auth_User` (IDUser, username, password, full_name, role, IDD, IDP, IDProducer, IDDirector, IDLogin, IDCashier, IDDepositor, IDWork, IDDSale, MenuGroupID, created_at, updated_at) VALUES(1,'admin','demo1234','Demo Admin','admin',20260101,20260101,11,10,10,10,10,0,0,4,datetime('now'),datetime('now'));
INSERT OR IGNORE INTO `Auth_User` (IDUser, username, password, full_name, role, IDD, IDP, IDProducer, IDDirector, IDLogin, IDCashier, IDDepositor, IDWork, IDDSale, MenuGroupID, created_at, updated_at) VALUES(2,'staff','demo1234','Demo Staff','user',20260101,20260101,11,10,11,10,10,0,0,5,datetime('now'),datetime('now'));

-- ====== Com_Main calendar rows (2026) ======
-- Seed: Com_Main — generate daily rows for 2026 with IDWeek/IDMonth/IDDateF/IDDateL/IDQuarter/IDYear + Date fields derived like IDDate (order IDDate→IDWeek→IDMonth→IDDateF→IDDateL→IDQuarter→IDYear)

INSERT OR IGNORE INTO Com_Main (IDDate, IDWeek, IDMonth, IDDateF, IDDateL, IDQuarter, IDYear, Date, SDate, Month, MDay, Week, WDay)
WITH RECURSIVE date_series(dt) AS (
    SELECT DATE('2026-01-01')
    UNION ALL
    SELECT DATE(dt, '+1 day')
    FROM date_series
    WHERE dt < DATE('2026-01-01', '+364 days')
)
SELECT
    CAST(REPLACE(dt, '-', '') AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) AS INTEGER) * 10 + CAST(((CAST(strftime('%d', dt) AS INTEGER) + ((CAST(strftime('%w', date(dt, 'start of month')) AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) || '01' AS INTEGER),
    CAST(strftime('%Y%m%d', date(dt, 'start of month', '+1 month', '-1 day')) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 4) AS INTEGER),
    SUBSTR(REPLACE(dt, '-', ''), 7, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 5, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 1, 4),
    SUBSTR(REPLACE(dt, '-', ''), 7, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 5, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 3, 2),
    SUBSTR(REPLACE(dt, '-', ''), 5, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 1, 4),
    SUBSTR(REPLACE(dt, '-', ''), 7, 2) || '/' || SUBSTR(REPLACE(dt, '-', ''), 5, 2),
    ((CAST(strftime('%w', dt) AS INTEGER) + 1) % 7) + 1,
    CASE CAST(strftime('%w', dt) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END
FROM date_series;

-- Backfill for existing DBs (trigger covers new inserts, existing rows need update)
UPDATE Com_Main SET
    IDWeek  = CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(IDDate AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
    IDMonth = CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 6) AS INTEGER),
    IDDateF = CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 6) || '01' AS INTEGER),
    IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
    IDQuarter = CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(IDDate AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
    IDYear  = CAST(SUBSTR(CAST(IDDate AS TEXT), 1, 4) AS INTEGER),
    Date    = SUBSTR(CAST(IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 1, 4),
    SDate   = SUBSTR(CAST(IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 3, 2),
    Month   = SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 1, 4),
    MDay    = SUBSTR(CAST(IDDate AS TEXT), 7, 2) || '/' || SUBSTR(CAST(IDDate AS TEXT), 5, 2),
    Week    = ((CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(IDDate AS TEXT), 7, 2)) AS INTEGER) + 1) % 7) + 1,
    WDay    = CASE CAST(strftime('%w', SUBSTR(CAST(IDDate AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDDate AS TEXT), 5, 2) || '-' || SUBSTR(CAST(IDDate AS TEXT), 7, 2)) AS INTEGER) WHEN 6 THEN 'Sat' WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu' ELSE 'Fri' END
WHERE IDMonth IS NULL OR IDDateF IS NULL OR Date IS NULL OR Week IS NULL;

-- ====== Com_MainCash calendar rows (2026) ======
-- Seed: Com_MainCash — generate daily rows for 2026 with IDWeek/IDMonth/IDDateF/IDDateL/IDQuarter/IDYear derived like IDPaid (1 row per day, order IDPaid→IDWeek→IDMonth→IDDateF→IDDateL→IDQuarter→IDYear)

INSERT OR IGNORE INTO Com_MainCash (IDPaid, IDWeek, IDMonth, IDDateF, IDDateL, IDQuarter, IDYear)
WITH RECURSIVE date_series(dt) AS (
    SELECT DATE('2026-01-01')
    UNION ALL
    SELECT DATE(dt, '+1 day')
    FROM date_series
    WHERE dt < DATE('2026-01-01', '+364 days')
)
SELECT
    CAST(REPLACE(dt, '-', '') AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) AS INTEGER) * 10 + CAST(((CAST(strftime('%d', dt) AS INTEGER) + ((CAST(strftime('%w', date(dt, 'start of month')) AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 6) || '01' AS INTEGER),
    CAST(strftime('%Y%m%d', date(dt, 'start of month', '+1 month', '-1 day')) AS INTEGER),
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(REPLACE(dt, '-', ''), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
    CAST(SUBSTR(REPLACE(dt, '-', ''), 1, 4) AS INTEGER)
FROM date_series;

-- Backfill for existing DBs (trigger covers new inserts, existing rows need update)
UPDATE Com_MainCash SET
    IDWeek  = CAST(SUBSTR(CAST(IDPaid AS TEXT), 1, 6) AS INTEGER) * 10 + CAST(((CAST(SUBSTR(CAST(IDPaid AS TEXT), 7, 2) AS INTEGER) + ((CAST(strftime('%w', SUBSTR(CAST(IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDPaid AS TEXT), 5, 2) || '-01') AS INTEGER) + 1) % 7) + 6) / 7) AS INTEGER),
    IDMonth = CAST(SUBSTR(CAST(IDPaid AS TEXT), 1, 6) AS INTEGER),
    IDDateF = CAST(SUBSTR(CAST(IDPaid AS TEXT), 1, 6) || '01' AS INTEGER),
    IDDateL = CAST(strftime('%Y%m%d', date(SUBSTR(CAST(IDPaid AS TEXT), 1, 4) || '-' || SUBSTR(CAST(IDPaid AS TEXT), 5, 2) || '-01', '+1 month', '-1 day')) AS INTEGER),
    IDQuarter = CAST(SUBSTR(CAST(IDPaid AS TEXT), 1, 4) AS INTEGER) * 10 + CASE WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 1 AND 3 THEN 1 WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 4 AND 6 THEN 2 WHEN CAST(SUBSTR(CAST(IDPaid AS TEXT), 5, 2) AS INTEGER) BETWEEN 7 AND 9 THEN 3 ELSE 4 END,
    IDYear  = CAST(SUBSTR(CAST(IDPaid AS TEXT), 1, 4) AS INTEGER)
WHERE IDMonth IS NULL OR IDDateF IS NULL OR IDYear IS NULL;

-- ====== Com_Resources ======
-- Seed: Com_Resources

INSERT OR IGNORE INTO `Com_Resources` VALUES(1,'Common',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(2,'Rent',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(3,'Current',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(4,'Phone',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(5,'Net',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(6,'License',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(7,'_',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(8,'_',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(9,'_',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(10,'Shop',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,1,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(11,'Faisal',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,1,1,0,0,1,0,1,100,0,0,1,1,1,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(12,'Aisha',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(13,'Rashid',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0,0,0,0,0,1,1,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(14,'Imran',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,1,1,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(15,'Salman',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(16,'Naveed',NULL,NULL,NULL,NULL,0,1,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(17,'Usman',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(18,'Raihan',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(19,'Imran',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(20,'-',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(21,'-',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(22,'-',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(23,'-',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(24,'-',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,'',NULL);
INSERT OR IGNORE INTO `Com_Resources` VALUES(25,'Invest',NULL,NULL,NULL,NULL,0,0,NULL,1,0,0,0,0,0,0,0,1,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,'',NULL);

-- ====== Com_Value ======
INSERT OR IGNORE INTO `Com_Value` (IDUser, User, Lock, IDLogin, CompanyName, TRN, Company_Address, IDDate, IDD, IDPaid, IDP, IDCashier, IDResources) VALUES (1, 'User', 0, 2, 'WasRef Demo Trading', 'DEMO-TRN-000', 'Demo Address, Sharjah, UAE', 0, 0, 0, 0, 11, 0);

-- ====== Cap lookups ======
-- Cap lookup tables defined in BaseTables.
-- Cap_AssetCategory, Cap_AssetDescriptionSub,
-- Cap_ExpenseCategory, Cap_ExpenseDescriptionSub,
-- Cap_CreditCategory,
-- Cap_DebitCategory
INSERT OR IGNORE INTO `Cap_AssetCategory` (IDCategory, Category) VALUES (1, 'Equipment');
INSERT OR IGNORE INTO `Cap_AssetCategory` (IDCategory, Category) VALUES (2, 'Vehicles');
INSERT OR IGNORE INTO `Cap_AssetCategory` (IDCategory, Category) VALUES (3, 'Buildings');
INSERT OR IGNORE INTO `Cap_AssetCategory` (IDCategory, Category) VALUES (4, 'Furniture');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (1, 'Office Equipment Set');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (2, 'Delivery Van');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (3, 'Warehouse');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (4, 'Office Furniture');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (5, 'Computer');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (6, 'Printer');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (6, 'Gas Cylinder');
INSERT OR IGNORE INTO `Cap_AssetDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (6, 'Air Conditioner');
INSERT OR IGNORE INTO `Cap_ExpenseCategory` (IDCategory, Category) VALUES (1, 'Mess');
INSERT OR IGNORE INTO `Cap_ExpenseCategory` (IDCategory, Category) VALUES (2, 'Parts');
INSERT OR IGNORE INTO `Cap_ExpenseCategory` (IDCategory, Category) VALUES (3, 'Vehicle');
INSERT OR IGNORE INTO `Cap_ExpenseCategory` (IDCategory, Category) VALUES (4, 'Telephone');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (1, 'Total');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (2, 'Rotti');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (3, 'Chicken');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (4, 'Fish');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (5, 'Lunch');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (6, 'Dinner');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (7, 'Vegetable');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (8, 'Egg');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (9, 'Milk');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (10, 'Workshop');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (11, 'Garage');
INSERT OR IGNORE INTO `Cap_ExpenseDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (12, 'Petrol');
INSERT OR IGNORE INTO `Cap_CreditCategory` (IDCategory, Category) VALUES (1, 'Sales Credit');
INSERT OR IGNORE INTO `Cap_CreditCategory` (IDCategory, Category) VALUES (2, 'Loan');
INSERT OR IGNORE INTO `Cap_DebitCategory` (IDCategory, Category) VALUES (1, 'Purchase Credit');
INSERT OR IGNORE INTO `Cap_DebitCategory` (IDCategory, Category) VALUES (2, 'Loan');

-- ====== Exp lookups ======
-- Exp lookup tables: Exp_DailyCategory, Exp_DailyDescriptionSub,
-- Exp_MonthlyPaidDescription, Exp_YearlyCategory, Exp_YearlyDescription
INSERT OR IGNORE INTO `Exp_DailyCategory` (IDCategory, Category) VALUES (1, 'Mess');
INSERT OR IGNORE INTO `Exp_DailyCategory` (IDCategory, Category) VALUES (2, 'Parts');
INSERT OR IGNORE INTO `Exp_DailyCategory` (IDCategory, Category) VALUES (3, 'Vehicle');
INSERT OR IGNORE INTO `Exp_DailyCategory` (IDCategory, Category) VALUES (4, 'Telephone');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (1, 'Total');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (2, 'Rotti');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (3, 'Chicken');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (4, 'Fish');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (5, 'Lunch');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (6, 'Dinner');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (7, 'Vegetable');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (8, 'Egg');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (9, 'Milk');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (10, 'Workshop');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (11, 'Garage');
INSERT OR IGNORE INTO `Exp_DailyDescriptionSub` (IDDescriptionSub, DescriptionSub) VALUES (12, 'Petrol');

-- ====== Bulk lookups ======
-- Bulk lookup tables are defined in BaseTables/Bulk.sql
-- No seed data required for Bulk_Category, Bulk_Description

-- ====== Work lookups ======
-- Seed: Work_Status, Work_Stage, Work_Category, Work_Description

INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(1,'Scheduled',NULL,1);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(2,'Attended',NULL,2);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(3,'Shop',NULL,3);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(4,'Site',NULL,4);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(5,'Vehicle',NULL,5);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(6,'Delayed',NULL,6);
INSERT OR IGNORE INTO `Work_Status` (IDStatus, Label, Description, SortOrder) VALUES(7,'Finished',NULL,7);

INSERT OR IGNORE INTO `Work_Stage` (IDStage, Label, Description, SortOrder) VALUES(1,'New',NULL,1);
INSERT OR IGNORE INTO `Work_Stage` (IDStage, Label, Description, SortOrder) VALUES(2,'Pending',NULL,2);
INSERT OR IGNORE INTO `Work_Stage` (IDStage, Label, Description, SortOrder) VALUES(3,'Confirm',NULL,3);
INSERT OR IGNORE INTO `Work_Stage` (IDStage, Label, Description, SortOrder) VALUES(4,'Credit',NULL,4);
INSERT OR IGNORE INTO `Work_Stage` (IDStage, Label, Description, SortOrder) VALUES(5,'Done',NULL,5);

-- Seed: Com_Status
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(1,'Scheduled',NULL,1);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(2,'Attended',NULL,2);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(3,'Shop',NULL,3);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(4,'Site',NULL,4);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(5,'Vehicle',NULL,5);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(6,'Delayed',NULL,6);
INSERT OR IGNORE INTO `Com_Status` (IDStatus, Label, Description, SortOrder) VALUES(7,'Finished',NULL,7);

INSERT OR IGNORE INTO `Work_Category` VALUES(1,'Refrigeration',1);
INSERT OR IGNORE INTO `Work_Category` VALUES(2,'Air Conditioning',2);
INSERT OR IGNORE INTO `Work_Category` VALUES(3,'Split Unit',3);
INSERT OR IGNORE INTO `Work_Category` VALUES(4,'Washing Machine',4);
INSERT OR IGNORE INTO `Work_Category` VALUES(5,'Water Cooler',5);
INSERT OR IGNORE INTO `Work_Category` VALUES(6,'Chiller',6);
INSERT OR IGNORE INTO `Work_Category` VALUES(7,'Freezer',7);
INSERT OR IGNORE INTO `Work_Category` VALUES(8,'Cold Room',8);
INSERT OR IGNORE INTO `Work_Category` VALUES(9,'Tank Cooler',9);
INSERT OR IGNORE INTO `Work_Category` VALUES(10,'Open Chiller',10);
INSERT OR IGNORE INTO `Work_Category` VALUES(11,'Package Unit',11);
INSERT OR IGNORE INTO `Work_Category` VALUES(12,'Central Air Conditioning',12);
INSERT OR IGNORE INTO `Work_Category` VALUES(13,'Water Chiller',13);
INSERT OR IGNORE INTO `Work_Category` VALUES(14,'Electrical',14);
INSERT OR IGNORE INTO `Work_Category` VALUES(15,'Plumbing',15);
INSERT OR IGNORE INTO `Work_Category` VALUES(16,'Vaccum Cleaner',16);
INSERT OR IGNORE INTO `Work_Category` VALUES(17,'Water Dispenser',17);
INSERT OR IGNORE INTO `Work_Category` VALUES(18,'Heater',18);

INSERT OR IGNORE INTO `Work_Description` VALUES(1,'Service',1);
INSERT OR IGNORE INTO `Work_Description` VALUES(2,'Gas Refill',1);
INSERT OR IGNORE INTO `Work_Description` VALUES(3,'Compressor Change',2);
INSERT OR IGNORE INTO `Work_Description` VALUES(4,'Old Compressor Change',2);
INSERT OR IGNORE INTO `Work_Description` VALUES(5,'Thermostat Replacement',3);
INSERT OR IGNORE INTO `Work_Description` VALUES(6,'Leak Detection & Repair',4);
INSERT OR IGNORE INTO `Work_Description` VALUES(7,'Condenser Change',5);
INSERT OR IGNORE INTO `Work_Description` VALUES(8,'Contact Realay Replacement',6);
INSERT OR IGNORE INTO `Work_Description` VALUES(9,'Door Seal Replacement',7);
INSERT OR IGNORE INTO `Work_Description` VALUES(10,'Temperature Control Repair',8);
INSERT OR IGNORE INTO `Work_Description` VALUES(11,'Fan Motor Replacement',9);
INSERT OR IGNORE INTO `Work_Description` VALUES(12,'Light Replacement',10);
INSERT OR IGNORE INTO `Work_Description` VALUES(13,'Defrost Timer Replacement',11);
INSERT OR IGNORE INTO `Work_Description` VALUES(14,'Starter Relay Replacement',12);
INSERT OR IGNORE INTO `Work_Description` VALUES(15,'Control Board Repair',13);
INSERT OR IGNORE INTO `Work_Description` VALUES(16,'Ice Maker Repair',14);
INSERT OR IGNORE INTO `Work_Description` VALUES(17,'Water Dispenser Repair',15);
INSERT OR IGNORE INTO `Work_Description` VALUES(18,'Expansion Valve Replacement',16);
INSERT OR IGNORE INTO `Work_Description` VALUES(19,'Filter Drier Replacement',17);
INSERT OR IGNORE INTO `Work_Description` VALUES(20,'Overload Protector Replacement',18);
INSERT OR IGNORE INTO `Work_Description` VALUES(21,'Roller Replacement',19);
INSERT OR IGNORE INTO `Work_Description` VALUES(22,'Door Hinge Adjustment',20);
INSERT OR IGNORE INTO `Work_Description` VALUES(23,'Shelf/Tray Replacement',21);
INSERT OR IGNORE INTO `Work_Description` VALUES(24,'Gasket Replacement',22);
INSERT OR IGNORE INTO `Work_Description` VALUES(25,'Insulation Repair',23);

-- ====== Quotation lookups & settings ======
INSERT OR IGNORE INTO `Quotation_Status` (IDStatus, Label, Description, SortOrder) VALUES(1,'Draft','Editable, not yet sent',1);
INSERT OR IGNORE INTO `Quotation_Status` (IDStatus, Label, Description, SortOrder) VALUES(2,'Sent','Sent to the customer',2);
INSERT OR IGNORE INTO `Quotation_Status` (IDStatus, Label, Description, SortOrder) VALUES(3,'Accepted','Customer accepted the quotation',3);
INSERT OR IGNORE INTO `Quotation_Status` (IDStatus, Label, Description, SortOrder) VALUES(4,'Rejected','Customer rejected the quotation',4);
INSERT OR IGNORE INTO `Quotation_Status` (IDStatus, Label, Description, SortOrder) VALUES(5,'Expired','Validity period passed',5);
INSERT OR IGNORE INTO `Quotation_Settings` (IDSetting, CompanyName, Phone, Address, Email, TRN, Website, DefaultVAT, FooterNote, UpdatedAt) VALUES(1,'WasRef Demo Trading','+971 50 000 0000','Demo Address, Sharjah, UAE','demo@example.com','DEMO-TRN-000','https://example.com',5.0,'Thank you for your business',NULL);

-- ====== Prod_Category / Prod_Item / Prod_Product (synthetic) ======
INSERT OR IGNORE INTO `Prod_Category` VALUES(1,'HOUSE HOLD',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(2,'SPARE PARTS',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(3,'TOOLS',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(4,'EXTRA',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(5,'PERSONAL',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(6,'-NONE',NULL);
INSERT OR IGNORE INTO `Prod_Category` VALUES(7,'ELECTRICAL',NULL);
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(1,'-EMPTY',NULL,6,'-EMPTY');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(2,'GEAR','BOX',2,'GEAR BOX');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(3,'COPPER','PIPE',2,'COPPER PIPE');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(4,'INSULATION','TUBE',2,'INSULATION TUBE');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(5,'SPLIT','AC',7,'SPLIT AC');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(6,'WINDOW','AC',7,'WINDOW AC');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(7,'COMPRESSOR',NULL,2,'COMPRESSOR');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(8,'THERMOSTAT',NULL,2,'THERMOSTAT');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(9,'FAN','MOTOR',2,'FAN MOTOR');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(10,'CAPACITOR',NULL,7,'CAPACITOR');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(11,'REFRIGERANT','GAS',1,'REFRIGERANT GAS');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(12,'DOOR','GASKET',2,'DOOR GASKET');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(13,'CONTROL','BOARD',7,'CONTROL BOARD');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(14,'WATER','PUMP',2,'WATER PUMP');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(15,'DEAD','BOLT',3,'DEAD BOLT');
INSERT OR IGNORE INTO `Prod_Item` (IDItem, Cat_PartA, Cat_PartB, IDCategory, Item) VALUES(16,'DRILL','BIT',3,'DRILL BIT');
-- Products (explicit columns; stock/rates are synthetic demo values)
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2001,3001,NULL,3,'0','DemoCool','DM-CU14','Copper pipe 1/4 in',0.05,1,45.0,0.33,60.0,60.0,0,0,0,0,0,0,0,5,1,20,1002,45.0,45.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2002,3002,NULL,3,'0','DemoCool','DM-CU38','Copper pipe 3/8 in',0.05,1,55.0,0.36,75.0,75.0,0,0,0,0,0,0,0,5,1,20,1002,55.0,55.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2003,3003,NULL,4,'0','DemoCool','DM-IN10','Insulation tube 3/8 in',0.05,1,10.0,0.5,15.0,15.0,0,0,0,0,0,0,0,5,1,50,1002,10.0,10.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2004,3004,NULL,7,'0','DemoCool','DM-CP15','Compressor 1.5 Ton',0.05,1,480.0,0.35,650.0,650.0,0,0,0,0,0,0,0,5,1,5,1002,480.0,480.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2005,3005,NULL,5,'0','DemoCool','DM-SA15','Split AC 1.5 Ton',0.05,1,1050.0,0.33,1399.0,1399.0,0,0,0,0,0,0,0,5,1,4,1003,1050.0,1050.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2006,3006,NULL,6,'0','DemoCool','DM-WA20','Window AC 2 Ton',0.05,1,1250.0,0.32,1650.0,1650.0,0,0,0,0,0,0,0,5,1,3,1003,1250.0,1250.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2007,3007,NULL,8,'0','DemoCool','DM-TS01','Refrigerator Thermostat',0.05,1,35.0,0.71,60.0,60.0,0,0,0,0,0,0,0,5,1,12,1002,35.0,35.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2008,3008,NULL,9,'0','DemoCool','DM-FM01','Fan Motor 18W',0.05,1,60.0,0.58,95.0,95.0,0,0,0,0,0,0,0,5,1,10,1002,60.0,60.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2009,3009,NULL,10,'0','DemoCool','DM-CA45','Capacitor 45uF',0.05,1,12.0,1.08,25.0,25.0,0,0,0,0,0,0,0,5,1,30,1002,12.0,12.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2010,3010,NULL,11,'0','DemoCool','DM-GR134','Refrigerant R134a 1kg',0.05,1,45.0,0.56,70.0,70.0,0,0,0,0,0,0,0,5,1,15,1002,45.0,45.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2011,3011,NULL,11,'0','DemoCool','DM-GR22','Refrigerant R22 10kg',0.05,1,190.0,0.37,260.0,260.0,0,0,0,0,0,0,0,5,1,6,1002,190.0,190.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2012,3012,NULL,12,'0','DemoCool','DM-DG01','Door Gasket universal',0.05,1,28.0,0.79,50.0,50.0,0,0,0,0,0,0,0,5,1,18,1002,28.0,28.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2013,3013,NULL,13,'0','DemoCool','DM-CB01','Control Board',0.05,1,120.0,0.54,185.0,185.0,0,0,0,0,0,0,0,5,1,8,1003,120.0,120.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2014,3014,NULL,14,'0','DemoCool','DM-WP05','Water Pump 0.5 HP',0.05,1,140.0,0.5,210.0,210.0,0,0,0,0,0,0,0,5,1,6,1003,140.0,140.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2015,3015,NULL,2,'0','DemoTech','DM-GB01','Gear Box',0.05,1,80.0,0.5,120.0,120.0,0,0,0,0,0,0,0,5,1,5,1002,80.0,80.0,1);
INSERT OR IGNORE INTO `Prod_Product` (IDProduct, IDP, Barcode, IDItem, Type, Company, Code, Model, Vat, Unit, P_Rate, Margin, M_Rate, S_Rate, B_Qty, BP_Rate, BS_Rate, R_Qty, RS_Rate, W_Qty, WS_Rate, Req_Qty, Order_Box, Open_Stock, IDSupplier, RP_Rate, WP_Rate, Order_Unit) VALUES(2016,3016,NULL,15,'0','DemoTech','DM-DB01','Dead Bolt',0.05,1,18.0,0.67,30.0,30.0,0,0,0,0,0,0,0,5,1,25,1004,18.0,18.0,1);

-- ====== Com_Customer (synthetic demo customers) ======
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1001,1,10,1,1,1,1,'2','Ahmed','Al Mansoori','Demo Street 1','+97150 555 1000','+97152 555 2000','Sharjah','UAE','demo1@example.com','DEMO-TRN-1001','Blue Ocean Trading LLC',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1002,1,10,1,1,1,1,'2','Sara','Khan','Demo Street 2','+97150 555 1001',NULL,'Dubai','UAE',NULL,NULL,'Sara Khan',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1003,3,10,1,1,1,1,'2','Mohammed','Al Nuaimi','Demo Street 3','+97150 555 1002',NULL,'Ajman','UAE',NULL,NULL,'Desert Cool Contracting',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1004,4,10,1,1,1,1,'2','Fatima','Hassan','Demo Street 4','+97150 555 1003',NULL,'Umm Al Quwain','UAE','demo4@example.com',NULL,'Fatima Hassan',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1005,6,10,1,1,1,1,'2','Rahul','Menon','Demo Street 5','+97150 555 1004','+97152 555 2004','Ras Al Khaimah','UAE',NULL,NULL,'Menon Grocery',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1006,3,10,1,1,1,1,'2','James','Fernandez','Demo Street 6','+97150 555 1005',NULL,'Sharjah','UAE',NULL,'DEMO-TRN-1006','Sunrise Restaurant',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1007,1,10,1,1,1,1,'2','Aisha','Al Suwaidi','Demo Street 7','+97150 555 1006',NULL,'Dubai','UAE','demo7@example.com',NULL,'Aisha Al Suwaidi',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1008,10,10,1,1,1,1,'2','Imran','Sheikh','Demo Street 8','+97150 555 1007',NULL,'Ajman','UAE',NULL,NULL,'Sheikh Motors',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1009,2,10,1,1,1,1,'2','Deepak','Nair','Demo Street 9','+97150 555 1008','+97152 555 2008','Umm Al Quwain','UAE',NULL,NULL,'Nair Supermarket',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1010,1,10,1,1,1,1,'2','Layla','Al Ali','Demo Street 10','+97150 555 1009',NULL,'Ras Al Khaimah','UAE','demo10@example.com',NULL,'Layla Al Ali',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1011,1,10,1,1,1,1,'2','Omar','Al Farsi','Demo Street 11','+97150 555 1010',NULL,'Sharjah','UAE',NULL,'DEMO-TRN-1011','Oasis Bakery',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1012,1,10,1,1,1,1,'2','Priya','Ravi','Demo Street 12','+97150 555 1011',NULL,'Dubai','UAE',NULL,NULL,'Ravi Textiles',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1013,3,10,1,1,1,1,'2','Khalid','Al Shamsi','Demo Street 13','+97150 555 1012','+97152 555 2012','Ajman','UAE','demo13@example.com',NULL,'Al Shamsi Villa',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1014,4,10,1,1,1,1,'2','Maria','D''Souza','Demo Street 14','+97150 555 1013',NULL,'Umm Al Quwain','UAE',NULL,NULL,'Maria D''Souza',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1015,6,10,1,1,1,1,'2','Yusuf','Ibrahim','Demo Street 15','+97150 555 1014',NULL,'Ras Al Khaimah','UAE',NULL,NULL,'Ibrahim Farm',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1016,3,10,1,1,1,1,'2','Hana','Tariq','Demo Street 16','+97150 555 1015',NULL,'Sharjah','UAE','demo16@example.com','DEMO-TRN-1016','Tariq Cold Store',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1017,1,10,1,1,1,1,'2','Vikram','Patel','Demo Street 17','+97150 555 1016','+97152 555 2016','Dubai','UAE',NULL,NULL,'Patel Hardware',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1018,10,10,1,1,1,1,'2','Noura','Al Marri','Demo Street 18','+97150 555 1017',NULL,'Ajman','UAE',NULL,NULL,'Al Marri Clinic',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1019,2,10,1,1,1,1,'2','Zaid','Rahman','Demo Street 19','+97150 555 1018',NULL,'Umm Al Quwain','UAE','demo19@example.com',NULL,'Rahman Auto Garage',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1020,1,10,1,1,1,1,'2','Maya','John','Demo Street 20','+97150 555 1019',NULL,'Ras Al Khaimah','UAE',NULL,NULL,'Maya John',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1021,1,10,1,1,1,1,'2','Saeed','Al Zaabi','Demo Street 21','+97150 555 1020','+97152 555 2020','Sharjah','UAE',NULL,'DEMO-TRN-1021','Zaabi Palace',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1022,1,10,1,1,1,1,'2','Anita','Joseph','Demo Street 22','+97150 555 1021',NULL,'Dubai','UAE','demo22@example.com',NULL,'Anita Salon',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1023,3,10,1,1,1,1,'2','Faisal','Al Qasimi','Demo Street 23','+97150 555 1022',NULL,'Ajman','UAE',NULL,NULL,'Qasimi Residence',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1024,4,10,1,1,1,1,'2','Reem','Nasser','Demo Street 24','+97150 555 1023',NULL,'Umm Al Quwain','UAE',NULL,NULL,'Reem Nasser',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1025,6,10,1,1,1,1,'2','Tariq','Aziz','Demo Street 25','+97150 555 1024','+97152 555 2024','Ras Al Khaimah','UAE','demo25@example.com',NULL,'Aziz Catering',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1026,3,10,1,1,1,1,'2','Helen','Thomas','Demo Street 26','+97150 555 1025',NULL,'Sharjah','UAE',NULL,'DEMO-TRN-1026','Thomas Apartments',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1027,1,10,1,1,1,1,'2','Nabil','Siddiq','Demo Street 27','+97150 555 1026',NULL,'Dubai','UAE',NULL,NULL,'Nabil Pharmacy',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1028,10,10,1,1,1,1,'2','Sneha','Kulkarni','Demo Street 28','+97150 555 1027',NULL,'Ajman','UAE','demo28@example.com',NULL,'Kulkarni Residence',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1029,2,10,1,1,1,1,'2','Adil','Hussain','Demo Street 29','+97150 555 1028','+97152 555 2028','Umm Al Quwain','UAE',NULL,NULL,'Hussain Electronics',strftime('%s','now'));
INSERT OR IGNORE INTO `Com_Customer` (IDCustomer, IDGroup, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, Phone2, City, Country, Email, TRN, CustomerName, CreatedAt) VALUES(1030,1,10,1,1,1,1,'2','Salma','Rashid','Demo Street 30','+97150 555 1029',NULL,'Ras Al Khaimah','UAE',NULL,NULL,'Salma Rashid',strftime('%s','now'));

-- ====== Com_Supplier (synthetic demo suppliers) ======
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1001,10,1,1,1,1,'2','Cash',NULL,'Demo Supplier Street',NULL,NULL,'UAE','seed_1001','Cash');
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1002,10,1,1,1,1,'2','Gulf Refrigeration Parts LLC',NULL,'Demo Supplier Street','+9716 555 0001','Sharjah','UAE','seed_1002','Gulf Refrigeration Parts LLC');
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1003,10,1,1,1,1,'2','Emirates Electrical Supply',NULL,'Demo Supplier Street','+9714 555 0002','Dubai','UAE','seed_1003','Emirates Electrical Supply');
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1004,10,1,1,1,1,'2','Desert Tools Trading',NULL,'Demo Supplier Street','+9716 555 0003','Ajman','UAE','seed_1004','Desert Tools Trading');
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1005,10,1,1,1,1,'2','Al Noor Hardware',NULL,'Demo Supplier Street','+9716 555 0004','Sharjah','UAE','seed_1005','Al Noor Hardware');
INSERT OR IGNORE INTO `Com_Supplier` (IDSupplier, IDDirector, Sale, Work, Parts, Bulk, Mark, FirstName, LastName, Address, Phone1, City, Country, UpdateID, SupplierName) VALUES(1006,10,1,1,1,1,'2','Cool Air Spares',NULL,'Demo Supplier Street','+9714 555 0005','Dubai','UAE','seed_1006','Cool Air Spares');
INSERT OR IGNORE INTO `Com_SupplierContact` (IDContact, IDSupplier, ContactName, PhoneNumber, Position) VALUES(1,1002,'Sales Desk','+9716 555 0101','Sales');
INSERT OR IGNORE INTO `Com_SupplierContact` (IDContact, IDSupplier, ContactName, PhoneNumber, Position) VALUES(2,1003,'Counter','+9714 555 0102','Orders');

-- ====== Demo transactions (synthetic) ======
-- Triggers roll these rows up into Com_Main / Com_MainCash per day.

-- Work orders
INSERT OR IGNORE INTO `Work_Work` (IDWork, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, IDStage, Date_Order, Time_Order, Finalized) VALUES(1,'WD-2612-001',20261201,20261201,1001,1,10,11,10,10,10,1,1,20261201,0,0);
INSERT OR IGNORE INTO `Work_Work` (IDWork, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, IDStage, Date_Order, Time_Order, Finalized) VALUES(2,'WD-2612-002',20261210,20261210,1002,1,10,11,10,10,10,2,2,20261210,0,0);
INSERT OR IGNORE INTO `Work_Work` (IDWork, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, IDStage, Date_Order, Time_Order, Finalized) VALUES(3,'WD-2612-003',20261220,20261220,1003,1,10,11,10,10,10,7,5,20261220,0,0);
INSERT OR IGNORE INTO `Work_WorkSub` (IDWork, IDCategory, Description, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub) VALUES(1,2,'Split AC service',1,250.0,250.0,0.0,5,12.5,262.5);
INSERT OR IGNORE INTO `Work_WorkSub` (IDWork, IDCategory, Description, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub) VALUES(1,1,'Gas refill',1,350.0,350.0,0.0,5,17.5,367.5);
INSERT OR IGNORE INTO `Work_WorkSub` (IDWork, IDCategory, Description, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub) VALUES(2,3,'Compressor change',1,900.0,900.0,50.0,5,42.5,892.5);
INSERT OR IGNORE INTO `Work_WorkSub` (IDWork, IDCategory, Description, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub) VALUES(3,6,'Chiller service',1,1200.0,1200.0,0.0,5,60.0,1260.0);
INSERT OR IGNORE INTO `Work_Payment` (IDWork, IDD, IDPaid, IDLogin, IDCashier, PaymentType, Description, CashIN, Paid) VALUES(1,20261201,20261201,1,10,'Cash','Advance',300.0,300.0);
INSERT OR IGNORE INTO `Work_Payment` (IDWork, IDD, IDPaid, IDLogin, IDCashier, PaymentType, Description, CashIN, Paid) VALUES(2,20261210,20261210,1,10,'Bank Transfer','Payment',500.0,500.0);
INSERT OR IGNORE INTO `Work_Payment` (IDWork, IDD, IDPaid, IDLogin, IDCashier, PaymentType, Description, CashIN, Paid) VALUES(3,20261220,20261220,1,10,'Cash','Full payment',1200.0,1200.0);
INSERT OR IGNORE INTO `Work_WorkExpense` (IDWork, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, ExpDescription, Work_Exp, Work_ExpPaid) VALUES(2,20261210,20261210,1,10,1002,'Spare parts',400.0,400.0);

-- Sales
INSERT OR IGNORE INTO `Sale_Sale` (IDSale, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, Date_Order, Finalized) VALUES(1,'SD-2612-001',20261201,20261201,1004,1,10,11,10,10,10,1,20261201,0);
INSERT OR IGNORE INTO `Sale_Sale` (IDSale, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, Date_Order, Finalized) VALUES(2,'SD-2612-002',20261210,20261210,1005,1,10,11,10,10,10,1,20261210,0);
INSERT OR IGNORE INTO `Sale_Sale` (IDSale, Bill_No, IDD, IDPaid, IDCustomer, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, IDStatus, Date_Order, Finalized) VALUES(3,'SD-2612-003',20261220,20261220,1006,1,10,11,10,10,10,4,20261220,0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(1,2001,2,60.0,120.0,0.0,5,6.0,126.0,90.0,90.0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(1,2005,1,1399.0,1399.0,0.0,5,69.95,1468.95,1050.0,1050.0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(2,2002,3,75.0,225.0,10.0,5,10.75,225.75,165.0,165.0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(2,2009,5,25.0,125.0,0.0,5,6.25,131.25,60.0,60.0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(3,2004,1,650.0,650.0,0.0,5,32.5,682.5,480.0,480.0);
INSERT OR IGNORE INTO `Sale_SaleSub` (IDSale, IDProduct, Qty, Rate, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, PAmountSub, SaleCostSub) VALUES(3,2010,2,70.0,140.0,0.0,5,7.0,147.0,90.0,90.0);
INSERT OR IGNORE INTO `Sale_SalePayment` (IDSale, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, CashIN, Paid) VALUES(1,20261201,20261201,1,10,20261201,300.0,'Cash','Part payment',300.0,300.0);
INSERT OR IGNORE INTO `Sale_SalePayment` (IDSale, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, CashIN, Paid) VALUES(2,20261210,20261210,1,10,20261210,500.0,'Card','Full payment',500.0,500.0);
INSERT OR IGNORE INTO `Sale_SalePayment` (IDSale, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, CashIN, Paid) VALUES(3,20261220,20261220,1,10,20261220,800.0,'Bank Transfer','Payment',800.0,800.0);
INSERT OR IGNORE INTO `Sale_SaleExp` (IDSale, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, ExpDescription, Sale_Exp, Sale_ExpPaid) VALUES(3,20261220,20261220,1,10,1003,'Delivery charge',50.0,50.0);

-- Purchases
INSERT OR IGNORE INTO `Sale_Purchase` (IDPurchase, Bill_No, IDD, IDPaid, IDSupplier, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, Finalized) VALUES(1,'PD-2612-001',20261205,20261205,1002,1,10,11,10,10,10,0);
INSERT OR IGNORE INTO `Sale_Purchase` (IDPurchase, Bill_No, IDD, IDPaid, IDSupplier, IDLogin, IDCashier, IDProducer, IDDirector, IDExecutor, IDHelper, Finalized) VALUES(2,'PD-2612-002',20261215,20261215,1003,1,10,11,10,10,10,0);
INSERT OR IGNORE INTO `Sale_PurchaseSub` (IDPurchase, IDProduct, Qty_Box, Qty_Unit, Rate_Box, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, FOCAmountSub, Type, IDSupplier, P_Rate, S_Rate) VALUES(1,2003,10,10,10.0,100.0,0.0,5,5.0,105.0,0,'0',1002,10.0,15.0);
INSERT OR IGNORE INTO `Sale_PurchaseSub` (IDPurchase, IDProduct, Qty_Box, Qty_Unit, Rate_Box, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, FOCAmountSub, Type, IDSupplier, P_Rate, S_Rate) VALUES(1,2007,10,10,35.0,350.0,0.0,5,17.5,367.5,0,'0',1002,35.0,60.0);
INSERT OR IGNORE INTO `Sale_PurchaseSub` (IDPurchase, IDProduct, Qty_Box, Qty_Unit, Rate_Box, AmountSub, DiscountSub, VatSub, VAmountSub, TAmountSub, FOCAmountSub, Type, IDSupplier, P_Rate, S_Rate) VALUES(2,2013,5,5,120.0,600.0,0.0,5,30.0,630.0,0,'0',1003,120.0,185.0);
INSERT OR IGNORE INTO `Sale_PurchPayment` (IDPurchase, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, Paid) VALUES(1,20261205,20261205,1,10,20261205,200.0,'Cash','Advance',200.0);
INSERT OR IGNORE INTO `Sale_PurchPayment` (IDPurchase, IDD, IDPaid, IDLogin, IDCashier, PaymentDate, PaymentAmount, PaymentType, Description, Paid) VALUES(2,20261215,20261215,1,10,20261215,600.0,'Bank Transfer','Payment',600.0);
INSERT OR IGNORE INTO `Sale_PurchExp` (IDPurchase, IDD, IDPaid, IDLogin, IDCashier, IDSupplier, ExpDescription, Purch_Exp, Purch_ExpPaid) VALUES(2,20261215,20261215,1,10,1004,'Freight',30.0,30.0);

-- Daily expenses
INSERT OR IGNORE INTO `Exp_Daily` (IDDaily, IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Total, Balance) VALUES(1,1,20261201,20261201,1,1,10,1001,'ED-2612-001',0,90.0,60.0);
INSERT OR IGNORE INTO `Exp_Daily` (IDDaily, IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Total, Balance) VALUES(2,2,20261210,20261210,1,1,10,1002,'ED-2612-002',0,126.0,26.0);
INSERT OR IGNORE INTO `Exp_Daily` (IDDaily, IDCategory, IDD, IDPaid, IDLogin, IDBatch, IDCashier, IDSupplier, Bill_No, VAT, Total, Balance) VALUES(3,3,20261220,20261220,1,1,10,1001,'ED-2612-003',0,60.0,0.0);
INSERT OR IGNORE INTO `Exp_DailySub` (IDDaily, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES(1,7,1,40.0,40.0,0,0.0);
INSERT OR IGNORE INTO `Exp_DailySub` (IDDaily, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES(1,3,1,50.0,50.0,0,0.0);
INSERT OR IGNORE INTO `Exp_DailySub` (IDDaily, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES(2,10,1,120.0,120.0,5,6.0);
INSERT OR IGNORE INTO `Exp_DailySub` (IDDaily, IDDescriptionSub, Qty, Rate, AmountSub, VatSub, VAmountSub) VALUES(3,12,1,60.0,60.0,0,0.0);
UPDATE `Exp_Daily` SET Paid = 30.0 WHERE IDDaily = 1;
UPDATE `Exp_Daily` SET Paid = 100.0 WHERE IDDaily = 2;
UPDATE `Exp_Daily` SET Paid = 60.0 WHERE IDDaily = 3;

-- Monthly expenses (lookup rows + one monthly master with two subs)
INSERT OR IGNORE INTO `Exp_MonthlyCategory` (IDCategory, Category) VALUES (1, 'Utilities');
INSERT OR IGNORE INTO `Exp_MonthlyCategory` (IDCategory, Category) VALUES (2, 'Rent');
INSERT OR IGNORE INTO `Exp_MonthlyCategory` (IDCategory, Category) VALUES (3, 'Office Supplies');
INSERT OR IGNORE INTO `Exp_MonthlyDescription` (IDDescription, Description) VALUES (1, 'Electricity');
INSERT OR IGNORE INTO `Exp_MonthlyDescription` (IDDescription, Description) VALUES (2, 'Shop Rent');
INSERT OR IGNORE INTO `Exp_MonthlyDescription` (IDDescription, Description) VALUES (3, 'Stationery');
INSERT OR IGNORE INTO `Exp_Monthly` (IDMonthly, IDMonth, IDD, IDCashier, IDPaid, IDLogin, IDCategory) VALUES(1, 202612, 20261201, 10, 20261201, 1, 1);
INSERT OR IGNORE INTO `Exp_MonthlySub` (IDMonthly, IDD, IDPaid, IDCashier, IDSupplier, IDLogin, Bill_No, IDDescription, VAT, AmountSub, VAmountSub, DiscountSub, TotalSub, PaidSub, BalanceSub, Finalized) VALUES(1,20261201,20261201,10,1001,1,'EM-2612-001',1,5,450.0,22.5,0.0,472.5,450.0,22.5,0);
INSERT OR IGNORE INTO `Exp_MonthlySub` (IDMonthly, IDD, IDPaid, IDCashier, IDSupplier, IDLogin, Bill_No, IDDescription, VAT, AmountSub, VAmountSub, DiscountSub, TotalSub, PaidSub, BalanceSub, Finalized) VALUES(1,20261201,20261201,10,1005,1,'EM-2612-002',3,5,120.0,6.0,0.0,126.0,60.0,66.0,0);

