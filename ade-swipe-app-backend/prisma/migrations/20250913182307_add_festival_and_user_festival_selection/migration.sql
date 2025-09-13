-- AlterTable
ALTER TABLE "public"."Event" ADD COLUMN     "festivalId" TEXT;

-- CreateTable
CREATE TABLE "public"."Festival" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "city" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "image" TEXT,
    "website" TEXT,
    "ticketUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Festival_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserFestivalSelection" (
    "userId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "selectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserFestivalSelection_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE INDEX "Festival_city_idx" ON "public"."Festival"("city");

-- CreateIndex
CREATE INDEX "Festival_startDate_idx" ON "public"."Festival"("startDate");

-- CreateIndex
CREATE INDEX "Festival_country_idx" ON "public"."Festival"("country");

-- CreateIndex
CREATE INDEX "UserFestivalSelection_festivalId_idx" ON "public"."UserFestivalSelection"("festivalId");

-- CreateIndex
CREATE INDEX "UserFestivalSelection_selectedAt_idx" ON "public"."UserFestivalSelection"("selectedAt");

-- CreateIndex
CREATE INDEX "Event_festivalId_idx" ON "public"."Event"("festivalId");

-- AddForeignKey
ALTER TABLE "public"."Event" ADD CONSTRAINT "Event_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "public"."Festival"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserFestivalSelection" ADD CONSTRAINT "UserFestivalSelection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserFestivalSelection" ADD CONSTRAINT "UserFestivalSelection_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "public"."Festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
