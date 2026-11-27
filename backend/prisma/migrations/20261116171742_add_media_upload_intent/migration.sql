/*
  Warnings:

  - A unique constraint covering the columns `[publicId]` on the table `WorkMedia` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateTable
CREATE TABLE "MediaUploadIntent" (
    "id" TEXT NOT NULL,
    "workId" INTEGER NOT NULL,
    "publicId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaUploadIntent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MediaUploadIntent_publicId_key" ON "MediaUploadIntent"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkMedia_publicId_key" ON "WorkMedia"("publicId");
