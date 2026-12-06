-- CreateEnum
CREATE TYPE "TitleKind" AS ENUM ('SERIES', 'SINGLE');

-- CreateEnum
CREATE TYPE "VideoOrientation" AS ENUM ('PORTRAIT', 'LANDSCAPE');

-- CreateEnum
CREATE TYPE "TitleStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContentCategory" AS ENUM ('DRAMA', 'THRILLER', 'COMEDY', 'DOCUMENTARY', 'ACTION', 'MYSTERY', 'MUSIC', 'ROMANCE');

-- CreateEnum
CREATE TYPE "PlacementSurface" AS ENUM ('HERO', 'TRENDING');

-- CreateTable
CREATE TABLE "Title" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "kind" "TitleKind" NOT NULL,
    "orientation" "VideoOrientation" NOT NULL,
    "category" "ContentCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "synopsis" TEXT NOT NULL,
    "badge" TEXT,
    "ageLabel" TEXT,
    "year" INTEGER NOT NULL,
    "poster" TEXT NOT NULL,
    "freeThrough" INTEGER NOT NULL DEFAULT 0,
    "viewsLabel" TEXT NOT NULL DEFAULT '0',
    "likesLabel" TEXT NOT NULL DEFAULT '0',
    "savesLabel" TEXT NOT NULL DEFAULT '0',
    "status" "TitleStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Title_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Episode" (
    "id" TEXT NOT NULL,
    "titleId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "seasonNumber" INTEGER,
    "name" TEXT NOT NULL,
    "plot" TEXT NOT NULL,
    "durationLabel" TEXT NOT NULL,
    "poster" TEXT NOT NULL,
    "src" TEXT NOT NULL,
    "bunnyVideoId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Episode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TitleTag" (
    "titleId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,

    CONSTRAINT "TitleTag_pkey" PRIMARY KEY ("titleId","tag")
);

-- CreateTable
CREATE TABLE "HomepagePlacement" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "surface" "PlacementSurface" NOT NULL,
    "brandId" TEXT,
    "showOnBoth" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL,
    "titleId" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "kicker" TEXT NOT NULL DEFAULT '',
    "deck" TEXT NOT NULL DEFAULT '',
    "meta" TEXT NOT NULL DEFAULT '',
    "castLine" TEXT NOT NULL DEFAULT '',
    "image" TEXT NOT NULL,
    "imageAlt" TEXT NOT NULL DEFAULT '',
    "rank" TEXT NOT NULL DEFAULT '',
    "genre" TEXT NOT NULL DEFAULT '',
    "yearLabel" TEXT NOT NULL DEFAULT '',
    "resolution" TEXT NOT NULL DEFAULT '',
    "synopsis" TEXT NOT NULL DEFAULT '',
    "badgeLabel" TEXT NOT NULL DEFAULT '',
    "badgeTone" TEXT NOT NULL DEFAULT 'neutral',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomepagePlacement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LiveChannel" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "LiveChannel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Title_brandId_status_idx" ON "Title"("brandId", "status");

-- CreateIndex
CREATE INDEX "Title_status_idx" ON "Title"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Title_brandId_slug_key" ON "Title"("brandId", "slug");

-- CreateIndex
CREATE INDEX "Episode_titleId_idx" ON "Episode"("titleId");

-- CreateIndex
CREATE UNIQUE INDEX "Episode_titleId_number_key" ON "Episode"("titleId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "HomepagePlacement_key_key" ON "HomepagePlacement"("key");

-- CreateIndex
CREATE INDEX "HomepagePlacement_surface_position_idx" ON "HomepagePlacement"("surface", "position");

-- CreateIndex
CREATE INDEX "HomepagePlacement_brandId_surface_idx" ON "HomepagePlacement"("brandId", "surface");

-- CreateIndex
CREATE UNIQUE INDEX "LiveChannel_slug_key" ON "LiveChannel"("slug");

-- CreateIndex
CREATE INDEX "LiveChannel_brandId_position_idx" ON "LiveChannel"("brandId", "position");

-- AddForeignKey
ALTER TABLE "Title" ADD CONSTRAINT "Title_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Episode" ADD CONSTRAINT "Episode_titleId_fkey" FOREIGN KEY ("titleId") REFERENCES "Title"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TitleTag" ADD CONSTRAINT "TitleTag_titleId_fkey" FOREIGN KEY ("titleId") REFERENCES "Title"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepagePlacement" ADD CONSTRAINT "HomepagePlacement_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepagePlacement" ADD CONSTRAINT "HomepagePlacement_titleId_fkey" FOREIGN KEY ("titleId") REFERENCES "Title"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiveChannel" ADD CONSTRAINT "LiveChannel_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;
