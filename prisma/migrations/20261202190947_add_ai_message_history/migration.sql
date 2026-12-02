/*
  Warnings:

  - You are about to drop the column `conversationId` on the `ai_messages` table. All the data in the column will be lost.
  - You are about to drop the `ai_conversations` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `userId` to the `ai_messages` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "ai_conversations" DROP CONSTRAINT "ai_conversations_userId_fkey";

-- DropForeignKey
ALTER TABLE "ai_messages" DROP CONSTRAINT "ai_messages_conversationId_fkey";

-- DropIndex
DROP INDEX "ai_messages_conversationId_createdAt_idx";

-- AlterTable
ALTER TABLE "ai_messages" DROP COLUMN "conversationId",
ADD COLUMN     "userId" TEXT NOT NULL;

-- DropTable
DROP TABLE "ai_conversations";

-- CreateIndex
CREATE INDEX "ai_messages_userId_createdAt_idx" ON "ai_messages"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
