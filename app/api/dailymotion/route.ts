import { NextResponse } from "next/server";
import {
  filterAndRankDailymotionVideos,
  resolveDonghuaStreamEmbeds,
  searchDailymotion,
  type DailymotionVideo,
} from "@/lib/dailymotion";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const ep = url.searchParams.get("ep")?.trim() ?? "";
  const native = url.searchParams.get("native")?.trim() ?? "";
  const custom = url.searchParams.get("custom")?.trim() ?? "";

  // 0. If user provided a custom keyword search in the player
  if (custom) {
    const customVideos = await searchDailymotion(custom, 18, 0);
    return NextResponse.json({
      videos: customVideos.filter((v) => v.allow_embed !== false),
      query: custom,
      total: customVideos.length,
    });
  }

  if (!q && !native) {
    return NextResponse.json({ videos: [], query: "" });
  }

  // Clean title for search: remove special brackets, colons, and season tags that throw off keyword matching
  const cleanTitle = q
    .replace(/\s*\(TV\)\s*/gi, "")
    .replace(/\s*\(Dub\)\s*/gi, "")
    .replace(/[:–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const primaryQuery = ep ? `${cleanTitle} episode ${ep}` : cleanTitle;

  // 1. Resolve exact unlisted Dailymotion/Rumble/OK.ru embeds from DonghuaStream
  //    in parallel with Dailymotion API fallback queries
  const subQuery = ep ? `${cleanTitle} episode ${ep} english sub` : `${cleanTitle} english sub`;
  const [donghuaEmbeds, dmSubResults, dmEpResults] = await Promise.all([
    ep ? resolveDonghuaStreamEmbeds(cleanTitle, ep) : Promise.resolve([]),
    searchDailymotion(subQuery, 15, 8),
    searchDailymotion(primaryQuery, 15, 8),
  ]);

  // 2. Deduplicate and strictly filter Dailymotion API results by exact title + episode
  const seenDmIds = new Set<string>();
  const rawDmCombined: DailymotionVideo[] = [];
  for (const vid of [...dmSubResults, ...dmEpResults]) {
    if (!seenDmIds.has(vid.id)) {
      seenDmIds.add(vid.id);
      rawDmCombined.push(vid);
    }
  }

  const verifiedDmVideos = filterAndRankDailymotionVideos(rawDmCombined, cleanTitle, ep);

  // Combine DonghuaStream exact embeds first, followed by strictly verified Dailymotion API matches
  const videos: DailymotionVideo[] = [...donghuaEmbeds];
  const existingIds = new Set(donghuaEmbeds.map((v) => v.id));
  for (const vid of verifiedDmVideos) {
    if (!existingIds.has(vid.id)) {
      existingIds.add(vid.id);
      videos.push(vid);
    }
  }

  return NextResponse.json({
    videos,
    query: primaryQuery,
    total: videos.length,
  });
}
