-- AlterTable
ALTER TABLE "Exhibition" ADD COLUMN     "curator" TEXT,
ADD COLUMN     "supportedBy" TEXT;

-- AlterTable
ALTER TABLE "Work" ADD COLUMN     "curator" TEXT,
ADD COLUMN     "organizer" TEXT,
ADD COLUMN     "supportedBy" TEXT;
