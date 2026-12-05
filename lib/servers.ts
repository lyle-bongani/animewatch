import type React from "react";

export type AudioType = "sub" | "dub";
export type MediaKind = "anime" | "donghua" | "movie" | "tv";

export interface EmbedServer {
  /** Stable key used in the URL (?server=). */
  id: string;
  /** Label shown on the server button. */
  name: string;
  /** Whether this provider offers a dub track. */
  supportsDub: boolean;
  /** Supported media categories for this embed server. */
  mediaTypes: MediaKind[];
  /** Whether server is specialized for Chinese Donghua. */
  isDonghuaSpecialist?: boolean;
  /** Custom referrer policy for this iframe server if needed. */
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
  /** Build the iframe src for a given anime/donghua/series/movie. */
  build: (params: {
    anilistId?: number | string;
    malId?: number | string | null;
    imdbId?: string | null;
    tmdbId?: number | string | null;
    season?: number;
    episode: number;
    type: AudioType;
    slug: string;
    format?: string | null;
  }) => string;
}

/** Helper: Clean IMDb ID by stripping movie:/series:/anime: prefixes and extracting pure ttXXXXXXX */
function cleanImdb(id?: string | null): string {
  if (!id) return "";
  const cleaned = id.replace(/^(movie|series|anime)[:_-]/i, "").trim();
  const match = cleaned.match(/tt\d+/i);
  return match ? match[0] : cleaned.startsWith("tt") ? cleaned : "";
}

/** Helper: Clean AniList / Numeric ID */
function cleanAniId(id?: number | string | null): string {
  if (!id) return "";
  return String(id).replace(/^ani/i, "").trim();
}

export const SERVERS: EmbedServer[] = [
  {
    id: "vidnest",
    name: "HD-1",
    supportsDub: true,
    mediaTypes: ["anime", "donghua", "movie", "tv"],
    build: ({ anilistId, imdbId, tmdbId, format, season, episode, type }) => {
      const imdb = cleanImdb(imdbId || (String(anilistId).includes("tt") ? String(anilistId) : null));
      if (tmdbId || imdb) {
        const targetId = tmdbId ? String(tmdbId) : imdb;
        const isMov = format === "MOVIE" || format === "movie";
        return isMov
          ? `https://vidnest.fun/movie/${targetId}`
          : `https://vidnest.fun/tv/${targetId}/${season || 1}/${episode}`;
      }
      return `https://vidnest.fun/anime/${cleanAniId(anilistId)}/${episode}/${type}`;
    },
  },
  {
    id: "anixo",
    name: "HD-2",
    supportsDub: true,
    mediaTypes: ["anime", "donghua"],
    build: ({ anilistId, episode, type }) => {
      return `https://anixo.buzz/embed/ani/${cleanAniId(anilistId)}/${episode}/${type}?color=%23e63946`;
    },
  },
  {
    id: "vidnestpahe",
    name: "HD-3",
    supportsDub: true,
    mediaTypes: ["anime", "donghua"],
    build: ({ anilistId, episode, type }) => {
      return `https://vidnest.fun/animepahe/${cleanAniId(anilistId)}/${episode}/${type}`;
    },
  },
  {
    id: "vidfast",
    name: "HD-2",
    supportsDub: false,
    mediaTypes: ["movie", "tv"],
    build: ({ anilistId, imdbId, tmdbId, format, season, episode }) => {
      const imdb = cleanImdb(imdbId || (String(anilistId).includes("tt") ? String(anilistId) : null));
      const targetId = tmdbId ? String(tmdbId) : imdb;
      const isMov = format === "MOVIE" || format === "movie";
      return isMov
        ? `https://vidfast.vc/movie/${targetId}`
        : `https://vidfast.vc/tv/${targetId}/${season || 1}/${episode}`;
    },
  },
  {
    id: "vidnext",
    name: "HD-3",
    supportsDub: false,
    mediaTypes: ["movie", "tv"],
    build: ({ anilistId, imdbId, tmdbId, format, season, episode }) => {
      const imdb = cleanImdb(imdbId || (String(anilistId).includes("tt") ? String(anilistId) : null));
      const targetId = tmdbId ? String(tmdbId) : imdb;
      const isMov = format === "MOVIE" || format === "movie";
      return isMov
        ? `https://vidnext.pro/movie/${targetId}`
        : `https://vidnext.pro/tv/${targetId}/${season || 1}/${episode}`;
    },
  },
  {
    id: "dailymotion",
    name: "Dailymotion",
    supportsDub: false,
    isDonghuaSpecialist: true,
    mediaTypes: ["donghua", "anime"],
    build: ({ slug, episode }) => {
      const cleanSlug = slug.replace(/-/g, " ");
      return `https://www.dailymotion.com/search/${encodeURIComponent(cleanSlug + " episode " + episode)}`;
    },
  },
];

export const DEFAULT_SERVER = SERVERS[0];

export function getServersForMedia(mediaType: MediaKind): EmbedServer[] {
  return SERVERS.filter((s) => s.mediaTypes.includes(mediaType));
}

export function getServer(id?: string | null, mediaType?: MediaKind): EmbedServer {
  const pool = mediaType ? getServersForMedia(mediaType) : SERVERS;
  return pool.find((s) => s.id === id) ?? pool[0] ?? DEFAULT_SERVER;
}
