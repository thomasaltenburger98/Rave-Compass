-- CreateTable
CREATE TABLE "public"."EventRating" (
    "id" TEXT NOT NULL,
    "mood" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "countMoodRated" INTEGER NOT NULL DEFAULT 0,
    "capacity" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "countCapacityRated" INTEGER NOT NULL DEFAULT 0,
    "eventId" TEXT NOT NULL,

    CONSTRAINT "EventRating_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."EventRating" ADD CONSTRAINT "EventRating_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
