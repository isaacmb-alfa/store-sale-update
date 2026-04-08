/*
  Warnings:

  - You are about to drop the column `segment` on the `categories` table. All the data in the column will be lost.
  - Added the required column `segment_id` to the `categories` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "categories" DROP COLUMN "segment",
ADD COLUMN     "segment_id" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "segments" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT 'bg-emerald-100',
    "textColor" TEXT NOT NULL DEFAULT 'text-emerald-800',
    "description" TEXT,

    CONSTRAINT "segments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "segments_name_key" ON "segments"("name");

-- CreateIndex
CREATE UNIQUE INDEX "segments_slug_key" ON "segments"("slug");

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_segment_id_fkey" FOREIGN KEY ("segment_id") REFERENCES "segments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
