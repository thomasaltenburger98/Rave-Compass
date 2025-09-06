-- AlterTable
ALTER TABLE "public"."Event" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "public"."ETA" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "estimatedMinutes" INTEGER NOT NULL,
    "distanceKm" DOUBLE PRECISION,
    "transportMode" TEXT NOT NULL DEFAULT 'walking',
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ETA_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ETA_userId_idx" ON "public"."ETA"("userId");

-- CreateIndex
CREATE INDEX "ETA_eventId_idx" ON "public"."ETA"("eventId");

-- CreateIndex
CREATE INDEX "ETA_lastUpdated_idx" ON "public"."ETA"("lastUpdated");

-- CreateIndex
CREATE UNIQUE INDEX "ETA_userId_eventId_key" ON "public"."ETA"("userId", "eventId");

-- AddForeignKey
ALTER TABLE "public"."ETA" ADD CONSTRAINT "ETA_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ETA" ADD CONSTRAINT "ETA_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
