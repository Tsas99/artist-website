-- AlterTable
ALTER TABLE "Exhibition" ADD COLUMN     "exhibitionType" TEXT,
ADD COLUMN     "mediums" TEXT[] DEFAULT ARRAY[]::TEXT[];
