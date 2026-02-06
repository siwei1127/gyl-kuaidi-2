-- CreateTable
CREATE TABLE "CourierCompany" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "BillingRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "firstWeightKg" REAL NOT NULL DEFAULT 1,
    "firstPriceCents" INTEGER NOT NULL,
    "stepWeightKg" REAL NOT NULL DEFAULT 1,
    "stepPriceCents" INTEGER NOT NULL,
    "bagFeeCents" INTEGER NOT NULL DEFAULT 0,
    "boxFeeCents" INTEGER NOT NULL DEFAULT 0,
    "toleranceCents" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BillingRule_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "CourierCompany" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReconcileBatch" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "billMonth" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "archivedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReconcileBatch_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "CourierCompany" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReconcileOrder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "batchId" TEXT NOT NULL,
    "trackingNo" TEXT NOT NULL,
    "billedWeightKg" REAL,
    "billedTotalCents" INTEGER NOT NULL,
    "systemTotalCents" INTEGER NOT NULL,
    "diffCents" INTEGER NOT NULL,
    "abnormalType" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NORMAL',
    "conclusion" TEXT,
    "remark" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ReconcileOrder_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ReconcileBatch" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CourierCompany_name_key" ON "CourierCompany"("name");

-- CreateIndex
CREATE INDEX "BillingRule_companyId_enabled_idx" ON "BillingRule"("companyId", "enabled");

-- CreateIndex
CREATE INDEX "ReconcileBatch_billMonth_idx" ON "ReconcileBatch"("billMonth");

-- CreateIndex
CREATE INDEX "ReconcileBatch_companyId_billMonth_idx" ON "ReconcileBatch"("companyId", "billMonth");

-- CreateIndex
CREATE INDEX "ReconcileOrder_batchId_idx" ON "ReconcileOrder"("batchId");

-- CreateIndex
CREATE INDEX "ReconcileOrder_trackingNo_idx" ON "ReconcileOrder"("trackingNo");

-- CreateIndex
CREATE INDEX "ReconcileOrder_status_idx" ON "ReconcileOrder"("status");

-- CreateIndex
CREATE INDEX "ReconcileOrder_abnormalType_idx" ON "ReconcileOrder"("abnormalType");
