-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'VENDEDOR';

-- AlterTable
ALTER TABLE "categories" ALTER COLUMN "segment" SET DEFAULT 'snacks';
