-- CreateTable
CREATE TABLE "public"."ApiAccessLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApiAccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ApiAccessLog_userId_idx" ON "public"."ApiAccessLog"("userId");

-- CreateIndex
CREATE INDEX "ApiAccessLog_endpoint_idx" ON "public"."ApiAccessLog"("endpoint");

-- CreateIndex
CREATE INDEX "ApiAccessLog_createdAt_idx" ON "public"."ApiAccessLog"("createdAt");

-- CreateIndex
CREATE INDEX "ApiAccessLog_ipAddress_idx" ON "public"."ApiAccessLog"("ipAddress");
