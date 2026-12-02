/*
  Warnings:

  - A unique constraint covering the columns `[sequence]` on the table `ai_messages` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "ai_messages" ADD COLUMN     "sequence" BIGSERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "ai_messages_sequence_key" ON "ai_messages"("sequence");
