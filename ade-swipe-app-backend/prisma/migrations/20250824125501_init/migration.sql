-- CreateEnum
CREATE TYPE "public"."FeedbackAction" AS ENUM ('LIKE', 'DISLIKE');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Genre" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Genre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SubGenre" (
    "id" TEXT NOT NULL,
    "genreId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubGenre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Facet" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Facet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Artist" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT,
    "musicBrainzId" TEXT,
    "discogsId" TEXT,
    "lastfmName" TEXT,
    "deezerId" TEXT,
    "soundcloudUrl" TEXT,
    "appleId" TEXT,
    "spotifyId" TEXT,
    "genreId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Artist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ArtistSubgenre" (
    "artistId" TEXT NOT NULL,
    "subgenreId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ArtistSubgenre_pkey" PRIMARY KEY ("artistId","subgenreId")
);

-- CreateTable
CREATE TABLE "public"."ArtistFacet" (
    "artistId" TEXT NOT NULL,
    "facetId" TEXT NOT NULL,
    "weight" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ArtistFacet_pkey" PRIMARY KEY ("artistId","facetId")
);

-- CreateTable
CREATE TABLE "public"."Event" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "venue" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3),
    "image" TEXT,
    "ticketUrl" TEXT,
    "sourceUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Lineup" (
    "eventId" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "stage" TEXT,
    "slotTime" TIMESTAMP(3),

    CONSTRAINT "Lineup_pkey" PRIMARY KEY ("eventId","artistId")
);

-- CreateTable
CREATE TABLE "public"."Feedback" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "artistId" TEXT NOT NULL,
    "action" "public"."FeedbackAction" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."UserGenreProfile" (
    "userId" TEXT NOT NULL,
    "genreScores" JSONB NOT NULL,
    "subgenreScores" JSONB NOT NULL,
    "facetScores" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserGenreProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE INDEX "SubGenre_genreId_idx" ON "public"."SubGenre"("genreId");

-- CreateIndex
CREATE UNIQUE INDEX "Artist_musicBrainzId_key" ON "public"."Artist"("musicBrainzId");

-- CreateIndex
CREATE UNIQUE INDEX "Artist_discogsId_key" ON "public"."Artist"("discogsId");

-- CreateIndex
CREATE UNIQUE INDEX "Artist_deezerId_key" ON "public"."Artist"("deezerId");

-- CreateIndex
CREATE INDEX "Artist_name_idx" ON "public"."Artist"("name");

-- CreateIndex
CREATE INDEX "Artist_genreId_idx" ON "public"."Artist"("genreId");

-- CreateIndex
CREATE INDEX "ArtistSubgenre_subgenreId_idx" ON "public"."ArtistSubgenre"("subgenreId");

-- CreateIndex
CREATE INDEX "ArtistFacet_facetId_idx" ON "public"."ArtistFacet"("facetId");

-- CreateIndex
CREATE INDEX "Event_city_idx" ON "public"."Event"("city");

-- CreateIndex
CREATE INDEX "Event_startAt_idx" ON "public"."Event"("startAt");

-- CreateIndex
CREATE INDEX "Lineup_artistId_idx" ON "public"."Lineup"("artistId");

-- CreateIndex
CREATE INDEX "Feedback_userId_createdAt_idx" ON "public"."Feedback"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Feedback_artistId_idx" ON "public"."Feedback"("artistId");

-- CreateIndex
CREATE UNIQUE INDEX "Feedback_userId_artistId_key" ON "public"."Feedback"("userId", "artistId");

-- AddForeignKey
ALTER TABLE "public"."SubGenre" ADD CONSTRAINT "SubGenre_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "public"."Genre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Artist" ADD CONSTRAINT "Artist_genreId_fkey" FOREIGN KEY ("genreId") REFERENCES "public"."Genre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ArtistSubgenre" ADD CONSTRAINT "ArtistSubgenre_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ArtistSubgenre" ADD CONSTRAINT "ArtistSubgenre_subgenreId_fkey" FOREIGN KEY ("subgenreId") REFERENCES "public"."SubGenre"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ArtistFacet" ADD CONSTRAINT "ArtistFacet_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ArtistFacet" ADD CONSTRAINT "ArtistFacet_facetId_fkey" FOREIGN KEY ("facetId") REFERENCES "public"."Facet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Lineup" ADD CONSTRAINT "Lineup_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Lineup" ADD CONSTRAINT "Lineup_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Feedback" ADD CONSTRAINT "Feedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Feedback" ADD CONSTRAINT "Feedback_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "public"."Artist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."UserGenreProfile" ADD CONSTRAINT "UserGenreProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
