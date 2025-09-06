-- CreateTable
CREATE TABLE "public"."EventComment" (
    "id" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "EventComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventComment_eventId_key" ON "public"."EventComment"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "EventComment_userId_key" ON "public"."EventComment"("userId");

-- AddForeignKey
ALTER TABLE "public"."EventComment" ADD CONSTRAINT "EventComment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "public"."Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."EventComment" ADD CONSTRAINT "EventComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
