-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_key_key" ON "Category"("key");

-- CreateIndex
CREATE INDEX "Category_position_idx" ON "Category"("position");

-- Seed the catalogue genres that already exist on titles.
INSERT INTO "Category" ("id", "key", "label", "position", "createdAt", "updatedAt") VALUES
  ('cat_drama', 'DRAMA', 'Drama', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_thriller', 'THRILLER', 'Thriller', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_comedy', 'COMEDY', 'Comedy', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_documentary', 'DOCUMENTARY', 'Documentary', 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_action', 'ACTION', 'Action', 4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_mystery', 'MYSTERY', 'Mystery', 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_music', 'MUSIC', 'Music', 6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('cat_romance', 'ROMANCE', 'Romance', 7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- AlterTable: store category as free text keyed by Category.key
ALTER TABLE "Title" ALTER COLUMN "category" TYPE TEXT USING "category"::text;

-- DropEnum
DROP TYPE "ContentCategory";
