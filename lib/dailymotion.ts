export interface DailymotionVideo {
  id: string;
  title: string;
  allow_embed?: boolean;
  embed_url?: string;
  language?: string;
  source?: "donghuastream" | "dailymotion";
  thumbnail_240_url?: string;
  thumbnail_480_url?: string;
  thumbnail_720_url?: string;
  duration?: number;
  views_total?: number;
  created_time?: number;
  channel?: string;
  owner?: {
    screenname?: string;
    username?: string;
  };
}

export interface DailymotionSearchResponse {
  list: DailymotionVideo[];
  has_more: boolean;
  page: number;
  limit: number;
  total: number;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function formatViews(views?: number): string {
  if (!views) return "0 views";
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M views`;
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K views`;
  return `${views} views`;
}

const DAILYMOTION_PLAYER_ID =
  process.env.NEXT_PUBLIC_DAILYMOTION_PLAYER_ID || "x19jsm";

export function getDailymotionEmbedUrl(videoId: string, autoplay = false): string {
  const params = new URLSearchParams({
    video: videoId,
  });
  if (autoplay) params.set("autoplay", "true");
  return `https://geo.dailymotion.com/player/${DAILYMOTION_PLAYER_ID}.html?${params.toString()}`;
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "from",
  "season",
  "part",
  "movie",
  "series",
]);

function extractTitleTokens(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

export async function searchDailymotion(
  query: string,
  limit = 15,
  minMinutes = 3
): Promise<DailymotionVideo[]> {
  try {
    const fields = [
      "id",
      "title",
      "allow_embed",
      "embed_url",
      "language",
      "thumbnail_240_url",
      "thumbnail_480_url",
      "thumbnail_720_url",
      "duration",
      "views_total",
      "created_time",
      "channel",
      "owner.screenname",
    ].join(",");

    let url = `https://api.dailymotion.com/videos?search=${encodeURIComponent(
      query
    )}&fields=${fields}&limit=${limit}&flags=no_live`;

    if (minMinutes > 0) {
      url += `&longer_than=${minMinutes}`;
    }

    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
      },
      next: { revalidate: 1800 }, // 30 min cache
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      console.error(`Dailymotion API returned HTTP ${res.status}`);
      return [];
    }

    const data = (await res.json()) as DailymotionSearchResponse;
    let list = data.list || [];

    // If longer_than returned 0 results, retry without duration filter as fallback
    if (list.length === 0 && minMinutes > 0) {
      const fallbackUrl = `https://api.dailymotion.com/videos?search=${encodeURIComponent(
        query
      )}&fields=${fields}&limit=${limit}&flags=no_live`;
      const fallbackRes = await fetch(fallbackUrl, {
        headers: { Accept: "application/json" },
        next: { revalidate: 1800 },
        signal: AbortSignal.timeout(6000),
      });
      if (fallbackRes.ok) {
        const fallbackData = (await fallbackRes.json()) as DailymotionSearchResponse;
        list = fallbackData.list || [];
      }
    }

    return list.filter((v) => v.allow_embed !== false);
  } catch (err) {
    console.error("Dailymotion search failed:", err);
    return [];
  }
}

const DONGHUASTREAM_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

/**
 * Resolves exact unlisted Dailymotion, Rumble, and OK.ru episode embeds from donghuastream.org
 */
export async function resolveDonghuaStreamEmbeds(
  title: string,
  ep: string
): Promise<DailymotionVideo[]> {
  const cleanEp = String(parseInt(ep, 10) || ep).trim();
  const titleTokens = extractTitleTokens(title);
  const titleHasMovie = /\bmovie\b/i.test(title);

  try {
    const searchUrl = `https://donghuastream.org/?s=${encodeURIComponent(title)}`;
    const searchRes = await fetch(searchUrl, {
      headers: DONGHUASTREAM_HEADERS,
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(7000),
    });

    if (!searchRes.ok) return [];
    const searchHtml = await searchRes.text();

    const seriesMatches = Array.from(
      searchHtml.matchAll(/href=["'](https:\/\/donghuastream\.org\/anime\/[^"'#?]+)["']/gi)
    ).map((m) => m[1]);

    const uniqueSeries = Array.from(new Set(seriesMatches));
    if (uniqueSeries.length === 0) return [];

    const titleSlug = titleTokens.join("-");
    const requiredTokens = Math.max(1, Math.min(2, titleTokens.length));

    // Rank series URLs by token overlap with the requested title, rejecting unrelated sidebar links
    const rankedSeries = uniqueSeries
      .map((url) => {
        const slugPart = url.split("/anime/")[1]?.replace(/\/+$/, "").toLowerCase() || url.toLowerCase();
        const slugWords = slugPart.split(/[^a-z0-9]+/).filter(Boolean);
        let matched = 0;
        for (const tok of titleTokens) {
          if (slugWords.includes(tok) || slugPart.includes(tok)) matched++;
        }
        let score = matched * 10;
        if (titleSlug && slugPart === titleSlug) {
          score += 50;
        }
        if (!titleHasMovie && slugPart.includes("movie")) {
          score -= 25;
        }
        // Prefer exact series over sequel suffixes unless title specifies sequel/season
        if (titleSlug && slugPart !== titleSlug && slugPart.startsWith(titleSlug + "-")) {
          score -= 10;
        }
        return { url, score, matched };
      })
      .filter((item) => item.matched >= requiredTokens && item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const epBoundaryRegex = new RegExp(`(?:episode|ep)-0*${cleanEp}(?:[^0-9]|$)`, "i");
    let targetEpisodeUrl: string | null = null;

    for (const candidate of rankedSeries) {
      try {
        const seriesRes = await fetch(candidate.url, {
          headers: DONGHUASTREAM_HEADERS,
          next: { revalidate: 1800 },
          signal: AbortSignal.timeout(7000),
        });
        if (!seriesRes.ok) continue;
        const seriesHtml = await seriesRes.text();

        const allLinks = Array.from(
          seriesHtml.matchAll(/href=["'](https:\/\/donghuastream\.org\/[^"'#?]+)["']/gi)
        ).map((m) => m[1]);

        const matchedEp = allLinks.find(
          (link) => !link.includes("/anime/") && epBoundaryRegex.test(link)
        );
        if (matchedEp) {
          targetEpisodeUrl = matchedEp;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!targetEpisodeUrl) return [];

    const epRes = await fetch(targetEpisodeUrl, {
      headers: DONGHUASTREAM_HEADERS,
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(7000),
    });
    if (!epRes.ok) return [];
    const epHtml = await epRes.text();

    const b64Matches = Array.from(epHtml.matchAll(/value=["']([A-Za-z0-9+/=]{30,})["']/g));
    const resolved: DailymotionVideo[] = [];
    const seenUrls = new Set<string>();

    for (const match of b64Matches) {
      let decoded = "";
      try {
        decoded = Buffer.from(match[1], "base64").toString("utf-8");
      } catch {
        continue;
      }

      const srcMatch = decoded.match(/<iframe[^>]+src=["']([^"']+)["']/i);
      if (!srcMatch) continue;

      let embedSrc = srcMatch[1].trim();
      if (embedSrc.startsWith("//")) {
        embedSrc = `https:${embedSrc}`;
      }

      let providerLabel = "";
      let dmVideoId = "";
      if (embedSrc.includes("geo.dailymotion.com/player/")) {
        providerLabel = "Dailymotion HD";
        const vidParam = embedSrc.match(/[?&]video=([a-zA-Z0-9]+)/i);
        dmVideoId = vidParam ? vidParam[1] : `ds-${resolved.length}`;
      } else if (embedSrc.includes("dailymotion.com/embed/video/")) {
        const vidMatch = embedSrc.match(/dailymotion\.com\/embed\/video\/([a-zA-Z0-9]+)/i);
        if (!vidMatch) continue;
        dmVideoId = vidMatch[1];
        embedSrc = getDailymotionEmbedUrl(dmVideoId);
        providerLabel = "Dailymotion HD";
      } else if (embedSrc.includes("rumble.com/embed/")) {
        providerLabel = "Rumble HD";
        dmVideoId = `rumble-${resolved.length}`;
      } else if (embedSrc.includes("ok.ru/videoembed/")) {
        providerLabel = "OK.ru HD";
        dmVideoId = `okru-${resolved.length}`;
      } else {
        continue;
      }

      if (seenUrls.has(embedSrc)) continue;
      seenUrls.add(embedSrc);

      resolved.push({
        id: dmVideoId,
        title: `${title} — Episode ${cleanEp} (${providerLabel})`,
        allow_embed: true,
        embed_url: embedSrc,
        source: "donghuastream",
        owner: { screenname: "DonghuaStream" },
      });
    }

    // Prioritize Dailymotion embeds first
    resolved.sort((a, b) => {
      const aDm = a.embed_url?.includes("dailymotion.com") ? 0 : 1;
      const bDm = b.embed_url?.includes("dailymotion.com") ? 0 : 1;
      return aDm - bDm;
    });

    return resolved;
  } catch (err) {
    console.error("DonghuaStream resolver failed:", err);
    return [];
  }
}

const JUNK_TITLE_REGEX =
  /\b(reaction|amv|trailer|teaser|preview|gameplay|walkthrough|pirate\s+warriors|unlimited\s+world|momen|lucu|funny|compilation|review|explained|recap|cast|interview|opening|ending|ost|shorts|clip|top\s+\d+|vs\.?)\b/i;

const ENGLISH_SUB_REGEX =
  /\b(eng(?:lish)?\s*sub|sub\s*eng|multi(?:ple)?\s*sub|en\s*sub)\b/i;

const FOREIGN_DUB_SUB_REGEX =
  /\b(hindi|urdu|vf|vostfr|indo(?:nesia)?|sub\s*indo|espa[nñ]ol|arabic|tagalog|dubbing|french|german|spanish)\b/i;

/**
 * Strictly filters out unrelated/junk Dailymotion videos and wrong episode numbers,
 * then ranks matches by English sub preference and full episode duration.
 */
export function filterAndRankDailymotionVideos(
  videos: DailymotionVideo[],
  title: string,
  ep: string
): DailymotionVideo[] {
  const cleanEp = String(parseInt(ep, 10) || ep).trim();
  const titleTokens = extractTitleTokens(title);
  const explicitEpRegex = /\b(?:episode|ep\.?|e)\s*0*(\d+)\b/gi;
  const standaloneEpRegex = cleanEp
    ? new RegExp(`(?:^|[^0-9])0*${cleanEp}(?:$|[^0-9])`)
    : null;
  const strictPrefixRegex = cleanEp
    ? new RegExp(`\\b(?:episode|ep\\.?)\\s*0*${cleanEp}\\b`, "i")
    : null;

  const scored: { video: DailymotionVideo; score: number }[] = [];

  for (const video of videos) {
    if (video.allow_embed === false) continue;

    const vTitle = video.title || "";
    if (!vTitle || JUNK_TITLE_REGEX.test(vTitle)) continue;

    // Enforce title token overlap
    const vTitleLower = vTitle.toLowerCase();
    if (titleTokens.length > 0) {
      let matchedTokens = 0;
      for (const tok of titleTokens) {
        if (vTitleLower.includes(tok)) matchedTokens++;
      }
      const requiredTokens = Math.min(2, titleTokens.length);
      const ratio = matchedTokens / titleTokens.length;
      if (matchedTokens < requiredTokens && ratio < 0.5) continue;
    }

    // Enforce exact episode number match if ep is specified
    if (cleanEp) {
      const explicitMatches = Array.from(vTitle.matchAll(explicitEpRegex)).map((m) =>
        String(parseInt(m[1], 10))
      );
      if (explicitMatches.length > 0) {
        if (!explicitMatches.includes(cleanEp)) continue;
      } else if (standaloneEpRegex && !standaloneEpRegex.test(vTitle)) {
        continue;
      }
    }

    let score = 0;
    if (ENGLISH_SUB_REGEX.test(vTitle)) score += 60;
    if (FOREIGN_DUB_SUB_REGEX.test(vTitle)) score -= 50;
    if (video.duration && video.duration >= 600 && video.duration <= 2100) {
      score += 30;
    }
    if (strictPrefixRegex && strictPrefixRegex.test(vTitle)) {
      score += 25;
    }
    score += Math.min(10, Math.log10((video.views_total || 1) + 1));

    scored.push({
      video: { ...video, source: video.source || "dailymotion" },
      score,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.video);
}
