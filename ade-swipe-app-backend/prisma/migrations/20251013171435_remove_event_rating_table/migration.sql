/*
  Warnings:

  - You are about to drop the `EventComment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `EventRating` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."EventComment" DROP CONSTRAINT "EventComment_eventId_fkey";

-- DropForeignKey
ALTER TABLE "public"."EventComment" DROP CONSTRAINT "EventComment_userId_fkey";

-- DropForeignKey
ALTER TABLE "public"."EventRating" DROP CONSTRAINT "EventRating_eventId_fkey";

-- DropTable
DROP TABLE "public"."EventComment";

-- DropTable
DROP TABLE "public"."EventRating";
