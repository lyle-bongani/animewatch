import { NextRequest, NextResponse } from "next/server";
import { getAiringScheduleRange, type AiringScheduleItem } from "@/lib/anilist";
import { getAsuraLatest, type AsuraSeriesCard } from "@/lib/asura";
import type { CinemetaMeta } from "@/lib/cinemeta";
import {
  displayTitle,
  formatLabel,
  is3D,
  type ScheduleEntry,
  type ScheduleMode,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const VALID_MODES = new Set<ScheduleMode>([
  "anime",
  "donghua",
  "series",
  "movies",
  "manga",
]);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const NOISE_SHOW_TYPES = new Set(["News", "Talk Show", "Sports"]);

interface TvMazeShow {
  id: number;
  name: string;
  type?: string | null;
  genres?: string[];
  rating?: { average?: number | null } | null;
  network?: { name?: string | null } | null;
  webChannel?: { name?: string | null } | null;
  externals?: { imdb?: string | null } | null;
  image?: { medium?: string | null; original?: string | null } | null;
}

interface TvMazeScheduleRow {
  id: number;
  name?: string | null;
  season?: number | null;
  number?: number | null;
  airstamp?: string | null;
  show?: TvMazeShow;
  _embedded?: { show?: TvMazeShow };
}

interface CinemetaCatalogMeta extends CinemetaMeta {
  released?: string;
}

function formatIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function mapAniListSchedule(
  items: AiringScheduleItem[],
  mode: "anime" | "donghua",
  nowSec: number
): ScheduleEntry[] {
  const isDonghua = mode === "donghua";
  return items
    .filter((item) => {
      if (!item.media || item.media.isAdult) return false;
      const isCN = item.media.countryOfOrigin === "CN";
      return isDonghua ? isCN : !isCN;
    })
    .sort((a, b) => a.airingAt - b.airingAt)
    .map((item) => {
      const style: "2d" | "3d" | undefined = isDonghua
        ? is3D(item.media)
          ? "3d"
          : "2d"
        : undefined;
      return {
        id: `${mode}-${item.media.id}-${item.episode}`,
        title: displayTitle(item.media),
        cover: item.media.coverImage?.large || item.media.coverImage?.extraLarge || "",
        badge: `EP ${item.episode}`,
        airingAt: item.airingAt,
        isAired: item.airingAt <= nowSec,
        href: `/anime/${item.media.id}`,
        watchHref: `/watch/${item.media.id}?ep=${item.episode}`,
        score: item.media.averageScore ?? null,
        genres: (item.media.genres ?? []).slice(0, 2),
        sublabel: isDonghua
          ? style === "3d"
            ? "3D CGI Donghua"
            : "2D Donghua"
          : formatLabel(item.media.format),
        ...(style ? { style } : {}),
      };
    });
}

async function fetchTvMazeEndpoint(url: string): Promise<TvMazeScheduleRow[]> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? (data as TvMazeScheduleRow[]) : [];
  } catch {
    return [];
  }
}

async function buildSeriesSchedule(
  date: string,
  nowSec: number
): Promise<{ items: ScheduleEntry[] }> {
  const [webRows, usRows] = await Promise.all([
    fetchTvMazeEndpoint(`https://api.tvmaze.com/schedule/web?date=${date}`),
    fetchTvMazeEndpoint(`https://api.tvmaze.com/schedule?country=US&date=${date}`),
  ]);

  const combined = [...webRows, ...usRows];
  const deduped = new Map<
    string,
    { row: TvMazeScheduleRow; show: TvMazeShow; season: number; epNum: number }
  >();

  for (const row of combined) {
    const show = row._embedded?.show || row.show;
    if (!show || !show.id || !show.name) continue;
    const season = row.season ?? 1;
    const epNum = row.number ?? 1;
    const key = `${show.id}-S${season}-E${epNum}`;
    if (!deduped.has(key)) {
      deduped.set(key, { row, show, season, epNum });
    }
  }

  const allEntries = Array.from(deduped.values());
  const scripted = allEntries.filter((e) => !NOISE_SHOW_TYPES.has(e.show.type ?? ""));
  const chosen = scripted.length >= 8 ? scripted : allEntries;

  chosen.sort((a, b) => {
    const aReady = Number(Boolean(a.show.externals?.imdb && a.show.image?.medium));
    const bReady = Number(Boolean(b.show.externals?.imdb && b.show.image?.medium));
    if (aReady !== bReady) return bReady - aReady;

    const aImdb = Number(Boolean(a.show.externals?.imdb));
    const bImdb = Number(Boolean(b.show.externals?.imdb));
    if (aImdb !== bImdb) return bImdb - aImdb;

    const aRating = a.show.rating?.average ?? 0;
    const bRating = b.show.rating?.average ?? 0;
    if (aRating !== bRating) return bRating - aRating;

    const aTime = a.row.airstamp ? Date.parse(a.row.airstamp) : 0;
    const bTime = b.row.airstamp ? Date.parse(b.row.airstamp) : 0;
    return aTime - bTime;
  });

  const items: ScheduleEntry[] = chosen.slice(0, 36).map(({ row, show, season, epNum }) => {
    const imdb = show.externals?.imdb || null;
    const airingAt = row.airstamp ? Math.floor(Date.parse(row.airstamp) / 1000) : undefined;
    const validAiringAt = airingAt && !Number.isNaN(airingAt) ? airingAt : undefined;
    const isAired = validAiringAt ? validAiringAt <= nowSec : false;

    return {
      id: `series-${show.id}-s${season}-e${epNum}`,
      title: show.name,
      cover: show.image?.medium || show.image?.original || "",
      badge: `S${season} E${epNum}`,
      airingAt: validAiringAt,
      isAired,
      href: imdb
        ? `/series/${imdb}`
        : `/search?q=${encodeURIComponent(show.name)}&type=series`,
      watchHref: imdb ? `/watch/${imdb}?season=${season}&ep=${epNum}` : undefined,
      score: show.rating?.average ? Math.round(show.rating.average * 10) : null,
      genres: (show.genres ?? []).slice(0, 2),
      sublabel: show.webChannel?.name || show.network?.name || row.name || "TV Series",
    };
  });

  return { items };
}

function formatReleaseDateLabel(isoOrYear: string): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(isoOrYear)) {
    const dt = new Date(isoOrYear.slice(0, 10) + "T12:00:00Z");
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    }
  }
  return isoOrYear;
}

async function fetchCinemetaCatalogPage(url: string): Promise<CinemetaCatalogMeta[]> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.metas) ? (data.metas as CinemetaCatalogMeta[]) : [];
  } catch {
    return [];
  }
}

async function buildMoviesSchedule(
  date: string,
  dayOffset: number,
  todayDate: string
): Promise<{ items: ScheduleEntry[]; note?: string }> {
  const [page1, page2] = await Promise.all([
    fetchCinemetaCatalogPage("https://v3-cinemeta.strem.io/catalog/movie/top.json"),
    fetchCinemetaCatalogPage("https://v3-cinemeta.strem.io/catalog/movie/top/skip=100.json"),
  ]);

  const seen = new Set<string>();
  const allMovies: CinemetaCatalogMeta[] = [];
  for (const m of [...page1, ...page2]) {
    const id = (m.imdb_id || m.id || "").replace(/^movie[:_-]/, "");
    if (!id || seen.has(id)) continue;
    seen.add(id);
    allMovies.push(m);
  }

  const targetMs = Date.parse(`${date}T12:00:00Z`);
  const selectedYear = parseInt(date.slice(0, 4), 10) || new Date().getUTCFullYear();
  const threeDaysMs = 3 * 86_400_000;

  const exactOrNear: Array<{ meta: CinemetaCatalogMeta; diffMs: number }> = [];
  for (const meta of allMovies) {
    if (!meta.released) continue;
    const relDateStr = meta.released.slice(0, 10);
    const relMs = Date.parse(`${relDateStr}T12:00:00Z`);
    if (Number.isNaN(relMs)) continue;
    const diffMs = Math.abs(relMs - targetMs);
    if (diffMs <= threeDaysMs) {
      exactOrNear.push({ meta, diffMs });
    }
  }
  exactOrNear.sort((a, b) => a.diffMs - b.diffMs);

  let chosen: CinemetaCatalogMeta[] = exactOrNear.map((e) => e.meta).slice(0, 16);
  let note: string | undefined;

  if (chosen.length < 12) {
    const chosenIds = new Set(chosen.map((m) => m.imdb_id || m.id));
    const recentPool = allMovies
      .filter((m) => {
        if (chosenIds.has(m.imdb_id || m.id)) return false;
        const yr = parseInt(m.year || m.releaseInfo || m.released?.slice(0, 4) || "0", 10);
        return yr >= selectedYear - 1;
      })
      .sort((a, b) => {
        const aRel = a.released ? Date.parse(a.released) : parseInt(a.year || "0", 10) * 1e10;
        const bRel = b.released ? Date.parse(b.released) : parseInt(b.year || "0", 10) * 1e10;
        return bRel - aRel;
      });

    const pool = recentPool.length >= 16 ? recentPool : allMovies.filter((m) => !chosenIds.has(m.imdb_id || m.id));
    if (pool.length > 0) {
      const shift = (((dayOffset + 7) * 5) % pool.length + pool.length) % pool.length;
      const rotated = [...pool.slice(shift), ...pool.slice(0, shift)];
      chosen = [...chosen, ...rotated].slice(0, 16);
    }
    note =
      "Feature films drop primarily on Fridays — showing theatrical & streaming releases near this window.";
  }

  const items: ScheduleEntry[] = chosen.map((meta) => {
    const imdbId = (meta.imdb_id || meta.id || "").replace(/^movie[:_-]/, "");
    const releaseStr = meta.released ? meta.released.slice(0, 10) : "";
    const yearStr = meta.year || meta.releaseInfo || releaseStr.slice(0, 4) || "MOVIE";
    const isAired = releaseStr ? releaseStr <= todayDate : dayOffset <= 0;
    const genres = (meta.genres || meta.genre || []).slice(0, 2);

    return {
      id: `movie-${imdbId}`,
      title: meta.name,
      cover: meta.poster || "",
      badge: yearStr,
      timeLabel: releaseStr ? formatReleaseDateLabel(releaseStr) : yearStr,
      statusLabel: isAired ? "Released" : "Theatrical",
      isAired,
      href: `/movies/${imdbId}`,
      watchHref: isAired ? `/watch/${imdbId}` : undefined,
      score: meta.imdbRating ? Math.round(parseFloat(meta.imdbRating) * 10) : null,
      genres,
      sublabel: meta.runtime || "Feature Film",
    };
  });

  return { items, note };
}

function estimateNextChapter(ch?: string): string | null {
  if (!ch) return null;
  const num = Number(ch);
  if (Number.isNaN(num)) return null;
  return String(Math.floor(num) + 1);
}

async function buildMangaSchedule(
  dayOffset: number
): Promise<{ items: ScheduleEntry[]; note?: string }> {
  const [page1, page2] = await Promise.all([
    getAsuraLatest(1).catch(() => [] as AsuraSeriesCard[]),
    getAsuraLatest(2).catch(() => [] as AsuraSeriesCard[]),
  ]);

  const seen = new Set<string>();
  const pool: AsuraSeriesCard[] = [];
  for (const card of [...page1, ...page2]) {
    if (!card.slug || seen.has(card.slug)) continue;
    seen.add(card.slug);
    pool.push(card);
  }

  if (pool.length === 0) {
    return { items: [] };
  }

  let selected: AsuraSeriesCard[];
  let note: string | undefined;

  if (dayOffset === 0) {
    selected = pool.slice(0, 16);
  } else {
    const startIdx = (((dayOffset + 7) * 4) % pool.length + pool.length) % pool.length;
    const rotated = [...pool.slice(startIdx), ...pool.slice(0, startIdx)];
    selected = rotated.slice(0, 16);
    if (dayOffset > 0) {
      note = "Estimated weekly chapter cadence based on recent AsuraScans releases.";
    }
  }

  const items: ScheduleEntry[] = selected.map((card) => {
    const ratingVal = card.rating ? Math.round(parseFloat(card.rating) * 10) : null;
    if (dayOffset > 0) {
      const nextCh = estimateNextChapter(card.latestChapter);
      return {
        id: `manga-${card.slug}-d${dayOffset}`,
        title: card.title,
        cover: card.cover,
        badge: nextCh ? `Ch. ${nextCh}` : "Weekly",
        timeLabel: "Weekly Est.",
        statusLabel: "Upcoming",
        isAired: false,
        href: `/manga/${card.slug}`,
        score: ratingVal && !Number.isNaN(ratingVal) ? ratingVal : null,
        genres: ["Manhwa"],
        sublabel: card.latestChapter ? `Latest: Ch. ${card.latestChapter}` : "AsuraScans",
      };
    }

    const ch = card.latestChapter;
    return {
      id: `manga-${card.slug}-d${dayOffset}`,
      title: card.title,
      cover: card.cover,
      badge: ch ? `Ch. ${ch}` : "Updated",
      timeLabel: dayOffset === 0 ? "Latest Drop" : `${Math.abs(dayOffset)}d ago`,
      statusLabel: "Latest Chapter",
      isAired: true,
      href: `/manga/${card.slug}`,
      watchHref: ch ? `/manga/${card.slug}/chapter/${ch}` : `/manga/${card.slug}`,
      score: ratingVal && !Number.isNaN(ratingVal) ? ratingVal : null,
      genres: ["Manhwa"],
      sublabel: "AsuraScans",
    };
  });

  return { items, note };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const rawMode = params.get("mode") || "anime";
  const mode: ScheduleMode = VALID_MODES.has(rawMode as ScheduleMode)
    ? (rawMode as ScheduleMode)
    : "anime";

  const todayDate = formatIsoDay(new Date());
  const rawDate = params.get("date") || "";
  const date = DATE_RE.test(rawDate) ? rawDate : todayDate;

  const rawTz = parseInt(params.get("tzOffset") || "0", 10);
  const tzOffset = Number.isNaN(rawTz) ? 0 : Math.max(-840, Math.min(840, rawTz));

  const rawDayOffset = parseInt(params.get("dayOffset") || "", 10);
  const dayOffset = Number.isNaN(rawDayOffset)
    ? Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${todayDate}T12:00:00Z`)) / 86_400_000)
    : Math.max(-7, Math.min(7, rawDayOffset));

  const [y, m, d] = date.split("-").map(Number);
  const dayStartMs = Date.UTC(y, m - 1, d, 0, 0, 0) + tzOffset * 60_000;
  const dayEndMs = dayStartMs + 86_400_000 - 1000;
  const startSec = Math.floor(dayStartMs / 1000);
  const endSec = Math.floor(dayEndMs / 1000);
  const nowSec = Math.floor(Date.now() / 1000);

  let items: ScheduleEntry[] = [];
  let note: string | undefined;

  try {
    if (mode === "anime" || mode === "donghua") {
      const rawItems = await getAiringScheduleRange(startSec, endSec, 2);
      items = mapAniListSchedule(rawItems, mode, nowSec);
    } else if (mode === "series") {
      const result = await buildSeriesSchedule(date, nowSec);
      items = result.items;
    } else if (mode === "movies") {
      const result = await buildMoviesSchedule(date, dayOffset, todayDate);
      items = result.items;
      note = result.note;
    } else if (mode === "manga") {
      const result = await buildMangaSchedule(dayOffset);
      items = result.items;
      note = result.note;
    }
  } catch (err) {
    console.error(`Schedule API error for mode=${mode} date=${date}:`, err);
    items = [];
  }

  return NextResponse.json(
    { mode, date, items, note },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
