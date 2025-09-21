/*
  Warnings:

  - You are about to drop the `Song` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `SongArtist` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "public"."SongFeedbackAction" AS ENUM ('LIKE', 'DISLIKE');

-- CreateEnum
CREATE TYPE "public"."EvidenceType" AS ENUM ('ARTIST', 'GENRE', 'FACET', 'SONG');

-- DropForeignKey
ALTER TABLE "public"."SongArtist" DROP CONSTRAINT "SongArtist_artistId_fkey";

-- DropForeignKey
ALTER TABLE "public"."SongArtist" DROP CONSTRAINT "SongArtist_songId_fkey";

-- DropTable
DROP TABLE "public"."Song";

-- DropTable
DROP TABLE "public"."SongArtist";

-- CreateTable
CREATE TABLE "public"."EventGenre" (
    "eventId" TEXT NOT NULL,
    "genreId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "EventGenre_pkey" PRIMARY KEY ("eventId","genreId")
);

-- CreateTable
CREATE TABLE "public"."EventFacet" (
    "eventId" TEXT NOT NULL,
    "facetId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "EventFacet_pkey" PRIMARY KEY ("eventId","facetId")
);

-- CreateTable
CREATE TABLE "public"."UserArtistFeedback" (
    "userId" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "action" "public"."SongFeedbackAction" NOT NULL DEFAULT 'LIKE',
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserArtistFeedback_pkey" PRIMARY KEY ("userId","artistId")
);

-- CreateTable
CREATE TABLE "public"."Recommendation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "rank" INTEGER NOT NULL,
    "rationale" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Recommendation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."RecommendationEvidence" (
    "id" TEXT NOT NULL,
    "recommendationId" TEXT NOT NULL,
    "type" "public"."EvidenceType" NOT NULL,
    "artistId" TEXT,
    "genreId" TEXT,
    "facetId" TEXT,
    "weight" DOUBLE PRECISION NOT NULL,
    "contribution" DOUBLE PRECISION NOT NULL,
    "note" TEXT,

    CONSTRAINT "RecommendationEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventGenre_genreId_idx" ON "public"."EventGenre"("genreId");

-- CreateIndex
CREATE INDEX "EventFacet_facetId_idx" ON "public"."EventFacet"("facetId");

-- CreateIndex
CREATE INDEX "UserArtistFeedback_userId_createdAt_idx" ON "public"."UserArtistFeedback"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserArtistFeedback_artistId_idx" ON "public"."UserArtistFeedback"("artistId");

-- CreateIndex
CREATE INDEX "UserArtistFeedback_action_idx" ON "public"."UserArtistFeedback"("action");

-- CreateIndex
CREATE INDEX "Recommendation_userId_score_idx" ON "public"."Recommendation"("userId", "score");

-- CreateIndex
CREATE INDEX "Recommendation_eventId_idx" ON "public"."Recommendation"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "Recommendation_userId_eventId_key" ON "public"."Recommendation"("userId", "eventId");

-- CreateIndex
CREATE INDEX "RecommendationEvidence_recommendationId_idx" ON "public"."RecommendationEvidence"("recommendationId");

-- CreateIndex
CREATE INDEX "RecommendationEvidence_type_idx" ON "public"."RecommendationEvidence"("type");

-- CreateIndex
CREATE INDEX "RecommendationEvidence_artistId_idx" ON "public"."RecommendationEvidence"("artistId");

-- CreateIndex
CREATE INDEX "RecommendationEvidence_genreId_idx" ON "public"."RecommendationEvidence"("genreId");

-- CreateIndex
CREATE INDEX "RecommendationEvidence_facetId_idx" ON "public"."RecommendationEvidence"("facetId");

-- AddForeignKey
ALTER TABLE "public"."EventGenre" ADD CONSTRAINT "EventGenre_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EventGenre" ADD CONSTRAINT "EventGenre_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "public"."Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EventFacet" ADD CONSTRAINT "EventFacet_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EventFacet" ADD CONSTRAINT "EventFacet_facetId_fkey" FOREIGN KEY ("facetId") REFERENCES "public"."Facet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserArtistFeedback" ADD CONSTRAINT "UserArtistFeedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserArtistFeedback" ADD CONSTRAINT "UserArtistFeedback_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Recommendation" ADD CONSTRAINT "Recommendation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Recommendation" ADD CONSTRAINT "Recommendation_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RecommendationEvidence" ADD CONSTRAINT "RecommendationEvidence_recommendationId_fkey" FOREIGN KEY ("recommendationId") REFERENCES "public"."Recommendation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RecommendationEvidence" ADD CONSTRAINT "RecommendationEvidence_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RecommendationEvidence" ADD CONSTRAINT "RecommendationEvidence_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "public"."Genre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."RecommendationEvidence" ADD CONSTRAINT "RecommendationEvidence_facetId_fkey" FOREIGN KEY ("facetId") REFERENCES "public"."Facet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
