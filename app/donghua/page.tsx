import { HeroSpotlight } from "@/components/HeroSpotlight";
import { DonghuaPageClient } from "@/components/DonghuaPageClient";
import {
  getDonghuaBySort,
  getDonghuaCatalogPages,
  getAnimeByIds,
  DONGHUA_LIST_IDS,
} from "@/lib/anilist";
import { is3D, type Anime } from "@/lib/types";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chinese Anime (Donghua) - AnimeWatch",
  description:
    "Explore the largest catalog of Chinese 2D & 3D animation (Donghua). Stream Soul Land, Link Click, Battle Through the Heavens, Renegade Immortal, and 100+ series.",
};

export const revalidate = 1800;

export default async function DonghuaPage() {
  const [trending, allPopularPages, donghuaListTop, popular3D, ongoing, ongoing3D, newest] =
    await Promise.all([
      getDonghuaBySort(["TRENDING_DESC"], 10),
      getDonghuaCatalogPages(["POPULARITY_DESC"], 2, 50),
      getAnimeByIds(DONGHUA_LIST_IDS),
      getDonghuaBySort(["POPULARITY_DESC"], 48, { tags: ["Full CGI", "CGI"] }),
      getDonghuaBySort(["UPDATED_AT_DESC", "TRENDING_DESC"], 48, { status: "RELEASING" }),
      getDonghuaBySort(["UPDATED_AT_DESC", "TRENDING_DESC"], 36, {
        status: "RELEASING",
        tags: ["Full CGI", "CGI"],
      }),
      getDonghuaBySort(["START_DATE_DESC", "POPULARITY_DESC"], 36),
    ]);

  // Merge curated top donghua with full 100-item catalog pages without duplicates
  const allPopular: Anime[] = [];
  const seenPopular = new Set<string>();
  for (const item of [...donghuaListTop, ...allPopularPages]) {
    if (item.isAdult) continue;
    const key = String(item.id);
    if (!seenPopular.has(key)) {
      seenPopular.add(key);
      allPopular.push(item);
    }
  }

  const popular2D = allPopularPages.filter((a) => !a.isAdult && !is3D(a)).slice(0, 48);
  const filtered3D = popular3D.filter((a) => !a.isAdult);
  const filteredOngoing = ongoing.filter((a) => !a.isAdult);
  const filteredOngoing3D = ongoing3D.filter((a) => !a.isAdult);
  const filteredNewest = newest.filter((a) => !a.isAdult);

  return (
    <div className="-mt-16 pb-12">
      <HeroSpotlight items={trending.length > 0 ? trending : allPopular.slice(0, 8)} />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-8 sm:px-8">
        <DonghuaPageClient
          allPopular={allPopular}
          ongoing={filteredOngoing}
          popular3D={filtered3D}
          popular2D={popular2D}
          ongoing3D={filteredOngoing3D}
          newest={filteredNewest}
        />
      </div>
    </div>
  );
}
