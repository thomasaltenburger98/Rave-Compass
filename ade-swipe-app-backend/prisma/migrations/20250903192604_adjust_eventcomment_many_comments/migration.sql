-- DropIndex
DROP INDEX "public"."EventComment_eventId_key";

-- DropIndex
DROP INDEX "public"."EventComment_userId_key";

-- AlterTable
ALTER TABLE "public"."EventComment" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "EventComment_eventId_idx" ON "public"."EventComment"("eventId");

-- CreateIndex
CREATE INDEX "EventComment_userId_idx" ON "public"."EventComment"("userId");
