import type { PrismaClient } from "../generated/prisma/client";
import { liveChannels } from "../src/lib/landing-content";

/**
 * Clears mock catalogue rows and reseeds only the real Live TV station shells.
 * Titles, episodes, and homepage placements come from the CMS going forward.
 */
export async function seedCatalogue(prisma: PrismaClient) {
  const brands = await prisma.brand.findMany({
    select: { id: true, slug: true },
  });
  const brandId = new Map(brands.map((brand) => [brand.slug, brand.id]));

  // Placements reference titles — delete first, then wipe the mock catalogue.
  await prisma.homepagePlacement.deleteMany();
  await prisma.title.deleteMany();

  const keepSlugs = liveChannels.map((channel) => channel.id);

  for (const [index, channel] of liveChannels.entries()) {
    const stationId = brandId.get(channel.brand);
    if (!stationId) continue;
    await prisma.liveChannel.upsert({
      where: { slug: channel.id },
      create: {
        slug: channel.id,
        name: channel.name,
        label: channel.label,
        program: channel.program,
        brandId: stationId,
        image: channel.image,
        position: index,
      },
      update: {
        name: channel.name,
        label: channel.label,
        program: channel.program,
        brandId: stationId,
        image: channel.image,
        position: index,
      },
    });
  }

  await prisma.liveChannel.deleteMany({
    where: { slug: { notIn: keepSlugs } },
  });
}
