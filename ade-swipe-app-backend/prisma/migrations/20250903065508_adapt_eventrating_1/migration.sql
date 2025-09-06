/*
  Warnings:

  - A unique constraint covering the columns `[eventId]` on the table `EventRating` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "EventRating_eventId_key" ON "public"."EventRating"("eventId");
