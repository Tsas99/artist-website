-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "funders" TEXT[] DEFAULT ARRAY[]::TEXT[];
