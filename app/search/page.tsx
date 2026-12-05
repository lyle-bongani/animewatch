import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnimeCard } from "@/components/AnimeCard";
import { MangaCard } from "@/components/MangaCard";
import { SearchFilters } from "@/components/SearchFilters";
import { searchAnime, getTrending } from "@/lib/anilist";
import {
  getCinemetaMovies,
  getCinemetaSeries,
  resolveCinemetaGenre,
  searchCinemeta,
} from "@/lib/cinemeta";
import { getAsuraLatest, searchAsura, type AsuraSeriesCard } from "@/lib/asura";
import type { Anime } from "@/lib/types";

type SP = Promise<{
  q?: string;
  type?: string;
  page?: string;
  genre?: string;
  format?: string;
  status?: string;
  season?: string;
  year?: string;
  sort?: string;
}>;

interface ShortcutPreset {
  title: string;
  type?: string;
  genre?: string;
  sort?: string;
  status?: string;
}

const SHORTCUTS: Record<string, ShortcutPreset> = {
  trending: { title: "Trending Now", type: "anime", sort: "TRENDING_DESC" },
  popular: { title: "Popular Anime", type: "anime", sort: "POPULARITY_DESC" },
  top: { title: "Top Rated", type: "anime", sort: "SCORE_DESC" },
  airing: { title: "Airing Now", type: "anime", status: "RELEASING", sort: "TRENDING_DESC" },
  new: { title: "New Releases", type: "anime", sort: "START_DATE_DESC" },
  movies: { title: "Movies & Blockbusters", type: "movies" },
  movie: { title: "Movies & Blockbusters", type: "movies" },
  series: { title: "TV Shows & Series", type: "series" },
  tv: { title: "TV Shows & Series", type: "series" },
  "action movies": { title: "Action Movies", type: "movies", genre: "Action" },
  "scifi movies": { title: "Sci-Fi Movies", type: "movies", genre: "Sci-Fi" },
  "drama movies": { title: "Drama Movies", type: "movies", genre: "Drama" },
  "comedy movies": { title: "Comedy Movies", type: "movies", genre: "Comedy" },
  "crime series": { title: "Crime & Mystery Series", type: "series", genre: "Crime" },
  "drama series": { title: "Drama Series", type: "series", genre: "Drama" },
  "action series": { title: "Action Series", type: "series", genre: "Action" },
  "comedy series": { title: "Comedy Series", type: "series", genre: "Comedy" },
};

function sortCinemaItems(items: Anime[], sortKey?: string, yearFilter?: number): Anime[] {
  let list = yearFilter ? items.filter((item) => item.seasonYear === yearFilter) : [...items];
  if (sortKey === "SCORE_DESC") {
    list = list.sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0));
  } else if (sortKey === "START_DATE_DESC") {
    list = list.sort((a, b) => (b.seasonYear ?? 0) - (a.seasonYear ?? 0));
  } else if (sortKey === "START_DATE") {
    list = list.sort((a, b) => (a.seasonYear ?? 9999) - (b.seasonYear ?? 9999));
  }
  return list;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { q, genre, type } = await searchParams;
  if (q && !SHORTCUTS[q.trim().toLowerCase()]) {
    return { title: `Search: ${q} — AnimeWatch` };
  }
  if (genre) {
    return { title: `${genre} — Browse Catalog — AnimeWatch` };
  }
  if (type === "movies") return { title: "Movies Catalog — AnimeWatch" };
  if (type === "series") return { title: "TV Series Catalog — AnimeWatch" };
  return { title: "Browse Catalog — AnimeWatch" };
}

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const {
    q = "",
    type = "all",
    page = "1",
    genre,
    format,
    status,
    season,
    year,
    sort,
  } = await searchParams;

  const rawQuery = q.trim();
  const shortcut = SHORTCUTS[rawQuery.toLowerCase()];

  const effectiveQuery = shortcut ? "" : rawQuery;
  const effectiveType = (type && type !== "all" ? type : shortcut?.type || type || "all").toLowerCase();
  const effectiveGenre = genre || shortcut?.genre;
  const effectiveStatus = status || shortcut?.status;
  const effectiveSort = sort || shortcut?.sort;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const parsedYear = year ? parseInt(year, 10) || undefined : undefined;
  const hasFilters = !!(effectiveGenre || format || effectiveStatus || season || parsedYear || effectiveSort);

  let heading = "Browse Catalog";
  if (effectiveQuery) {
    heading = `Results for "${effectiveQuery}"`;
  } else if (shortcut && !genre && !format && !status && !season && !year && !sort) {
    heading = shortcut.title;
  } else if (effectiveGenre) {
    const typeLabel =
      effectiveType === "movies"
        ? "Movies"
        : effectiveType === "series"
        ? "TV Series"
        : effectiveType === "anime"
        ? "Anime"
        : "Catalog";
    heading = `${effectiveGenre} ${typeLabel}`;
  } else if (effectiveType === "movies") {
    heading = "Movies & Blockbusters";
  } else if (effectiveType === "series") {
    heading = "TV Shows & Series";
  } else if (effectiveType === "manga") {
    heading = "Manga & Webtoons";
  } else if (effectiveType === "anime") {
    heading = effectiveSort === "SCORE_DESC" ? "Top Rated Anime" : effectiveSort === "TRENDING_DESC" ? "Trending Anime" : "Anime Catalog";
  } else if (hasFilters) {
    heading = "Filtered Catalog";
  }

  let animeItems: Anime[] = [];
  let movieItems: Anime[] = [];
  let seriesItems: Anime[] = [];
  let mangaItems: AsuraSeriesCard[] = [];
  let hasNextPage = false;

  const cinemetaSkip = (pageNum - 1) * 24;
  const wantsAnime = effectiveType === "all" || effectiveType === "anime";
  const wantsMovies = effectiveType === "all" || effectiveType === "movies";
  const wantsSeries = effectiveType === "all" || effectiveType === "series";
  const wantsManga = effectiveType === "manga" || (effectiveType === "all" && !!effectiveQuery);

  const shouldFetchDefaultTrending =
    !effectiveQuery && !hasFilters && effectiveType === "all" && pageNum === 1;

  if (shouldFetchDefaultTrending) {
    const [trend, movies, series] = await Promise.all([
      getTrending(18).catch(() => []),
      getCinemetaMovies(undefined, 12, 0).catch(() => []),
      getCinemetaSeries(undefined, 12, 0).catch(() => []),
    ]);
    animeItems = trend;
    movieItems = movies;
    seriesItems = series;
    hasNextPage = true;
  } else {
    const filters = {
      genres: effectiveGenre ? [effectiveGenre] : undefined,
      format: format || undefined,
      status: effectiveStatus || undefined,
      season: season || undefined,
      seasonYear: parsedYear,
      sort: effectiveSort ? [effectiveSort] : undefined,
    };

    const movieGenre = resolveCinemetaGenre(effectiveGenre, "movie");
    const seriesGenre = resolveCinemetaGenre(effectiveGenre, "series");

    const skipCinemaBecauseAnimeOnlyGenre = !!effectiveGenre && !movieGenre && !seriesGenre;
    const skipCinemaBecauseAnimeParams = !!(format && format !== "MOVIE" && format !== "TV") || !!season;

    const animePromise = wantsAnime
      ? searchAnime(effectiveQuery, pageNum, 24, filters).catch(() => ({
          media: [],
          hasNextPage: false,
          currentPage: pageNum,
        }))
      : Promise.resolve({ media: [], hasNextPage: false, currentPage: pageNum });

    const cinemetaSearchPromise =
      (wantsMovies || wantsSeries) && effectiveQuery && pageNum === 1
        ? searchCinemeta(effectiveQuery, 24).catch(() => [])
        : Promise.resolve([] as Anime[]);

    const moviesCatalogPromise =
      wantsMovies && !effectiveQuery && !skipCinemaBecauseAnimeOnlyGenre && !skipCinemaBecauseAnimeParams && (!effectiveGenre || movieGenre)
        ? getCinemetaMovies(movieGenre || undefined, 24, cinemetaSkip).catch(() => [])
        : Promise.resolve([] as Anime[]);

    const seriesCatalogPromise =
      wantsSeries && !effectiveQuery && !skipCinemaBecauseAnimeOnlyGenre && !skipCinemaBecauseAnimeParams && (!effectiveGenre || seriesGenre)
        ? getCinemetaSeries(seriesGenre || undefined, 24, cinemetaSkip).catch(() => [])
        : Promise.resolve([] as Anime[]);

    const mangaPromise = wantsManga
      ? effectiveQuery
        ? pageNum === 1
          ? searchAsura(effectiveQuery).catch(() => [])
          : Promise.resolve([])
        : getAsuraLatest(pageNum).catch(() => [])
      : Promise.resolve([]);

    const [animeRes, cinemetaSearched, moviesCatalog, seriesCatalog, asuraRes] = await Promise.all([
      animePromise,
      cinemetaSearchPromise,
      moviesCatalogPromise,
      seriesCatalogPromise,
      mangaPromise,
    ]);

    if (wantsAnime) {
      animeItems = animeRes.media;
    }

    if (effectiveQuery) {
      const searchedMovies = cinemetaSearched.filter((item) => item.format === "MOVIE");
      const searchedSeries = cinemetaSearched.filter((item) => item.format !== "MOVIE");
      if (wantsMovies) movieItems = sortCinemaItems(searchedMovies, effectiveSort, parsedYear);
      if (wantsSeries) seriesItems = sortCinemaItems(searchedSeries, effectiveSort, parsedYear);
    } else {
      if (wantsMovies) movieItems = sortCinemaItems(moviesCatalog, effectiveSort, parsedYear);
      if (wantsSeries) seriesItems = sortCinemaItems(seriesCatalog, effectiveSort, parsedYear);
    }

    mangaItems = asuraRes;
    hasNextPage =
      animeRes.hasNextPage ||
      movieItems.length >= 20 ||
      seriesItems.length >= 20 ||
      mangaItems.length >= 15;
  }

  // Combine video media items while preventing duplicate IDs
  const combinedMedia: Anime[] = [];
  const seenIds = new Set<string>();

  for (const item of [...movieItems, ...seriesItems, ...animeItems]) {
    const key = `${item.format || "MEDIA"}-${item.id}`;
    if (!seenIds.has(key)) {
      seenIds.add(key);
      combinedMedia.push(item);
    }
  }

  const totalResultsCount = combinedMedia.length + mangaItems.length;

  const buildTypeUrl = (t: string) => {
    const params = new URLSearchParams();
    if (effectiveQuery) params.set("q", effectiveQuery);
    if (t !== "all") params.set("type", t);
    if (effectiveGenre) params.set("genre", effectiveGenre);
    if (t === "all" || t === "anime") {
      if (format) params.set("format", format);
      if (effectiveStatus) params.set("status", effectiveStatus);
      if (season) params.set("season", season);
    }
    if (parsedYear) params.set("year", String(parsedYear));
    if (effectiveSort) params.set("sort", effectiveSort);
    return `/search?${params.toString()}`;
  };

  const buildPageUrl = (targetPage: number) => {
    const params = new URLSearchParams();
    if (effectiveQuery) params.set("q", effectiveQuery);
    if (effectiveType !== "all") params.set("type", effectiveType);
    if (effectiveGenre) params.set("genre", effectiveGenre);
    if (format) params.set("format", format);
    if (effectiveStatus) params.set("status", effectiveStatus);
    if (season) params.set("season", season);
    if (parsedYear) params.set("year", String(parsedYear));
    if (effectiveSort) params.set("sort", effectiveSort);
    params.set("page", String(targetPage));
    return `/search?${params.toString()}`;
  };

  const TYPE_TABS = [
    { id: "all", label: "All Results" },
    { id: "anime", label: "Anime" },
    { id: "movies", label: "Movies" },
    { id: "series", label: "TV Series" },
    { id: "manga", label: "Manga" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-12 sm:pt-8">
      {/* Breadcrumb Navigation */}
      <div className="mb-4 flex items-center gap-2 text-xs sm:text-sm text-muted">
        <Link href="/" className="hover:text-foreground transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-foreground font-medium">
          {effectiveQuery ? `"${effectiveQuery}"` : effectiveGenre ? effectiveGenre : heading}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl text-white tracking-tight">
            {heading}
          </h1>
          {(effectiveQuery || hasFilters || effectiveType !== "all") && (
            <p className="mt-1 text-xs sm:text-sm text-muted">
              {totalResultsCount} title(s) found
              {effectiveType === "all" ? " across Anime, Movies, Series, and Manga" : ""}
            </p>
          )}
        </div>

        {/* Content Type Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {TYPE_TABS.map((tab) => {
            const isActive = effectiveType === tab.id;
            return (
              <Link
                key={tab.id}
                href={buildTypeUrl(tab.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-accent text-white shadow-md shadow-accent/25 scale-105"
                    : "border border-border/80 bg-surface text-muted hover:text-foreground hover:bg-surface-2"
                }`}
              >
                {tab.id === "all" && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                  </svg>
                )}
                {tab.id === "anime" && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                )}
                {tab.id === "movies" && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m2 8 20 0M7 4v4M17 4v4" />
                  </svg>
                )}
                {tab.id === "series" && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="2" y="7" width="20" height="15" rx="2" />
                    <polyline points="17 2 12 7 7 2" />
                  </svg>
                )}
                {tab.id === "manga" && (
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                )}
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Advanced Filter drawer */}
      {effectiveType !== "manga" && (
        <Suspense
          fallback={
            <div className="mb-6 h-20 w-full animate-pulse rounded-xl border border-border bg-surface" />
          }
        >
          <SearchFilters />
        </Suspense>
      )}

      {/* Empty State */}
      {totalResultsCount === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center rounded-2xl border border-dashed border-border/80 bg-surface/40 p-6">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-surface-2 text-muted mb-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {effectiveQuery
              ? `No matches found for "${effectiveQuery}"`
              : "No titles found for the selected filters"}
          </h2>
          <p className="mt-1 max-w-sm text-xs sm:text-sm text-muted">
            Try switching category tabs or clearing some filters to discover more titles.
          </p>
          <Link
            href="/search"
            className="mt-5 rounded-full bg-accent px-6 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-accent-hover transition-colors shadow-lg shadow-accent/25"
          >
            Clear Search & Filters
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Combined / Filtered Video Media Grid */}
          {combinedMedia.length > 0 && (
            <div>
              {mangaItems.length > 0 && (
                <div className="mb-4 flex items-center gap-2">
                  <span className="h-4 w-1 rounded bg-accent" />
                  <h2 className="text-base font-bold text-foreground">Anime, Movies & TV Series</h2>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4">
                {combinedMedia.map((item) => (
                  <AnimeCard
                    key={`${item.format}-${item.id}`}
                    anime={item}
                    mode={
                      item.format === "MOVIE"
                        ? "movies"
                        : String(item.id).startsWith("tt")
                        ? "series"
                        : "anime"
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {/* Manga / Webtoons Grid */}
          {mangaItems.length > 0 && (
            <div>
              {combinedMedia.length > 0 && (
                <div className="mb-4 flex items-center gap-2">
                  <span className="h-4 w-1 rounded bg-amber-500" />
                  <h2 className="text-base font-bold text-foreground">Manga & Webtoons</h2>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-4">
                {mangaItems.map((comic) => (
                  <MangaCard key={comic.slug} comic={comic} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      {(pageNum > 1 || hasNextPage) && (
        <div className="mt-12 flex items-center justify-center gap-3">
          {pageNum > 1 && (
            <Link
              href={buildPageUrl(pageNum - 1)}
              className="rounded-xl border border-border bg-surface px-5 py-2.5 text-xs font-bold text-foreground hover:bg-surface-2 transition-colors"
            >
              ← Previous Page
            </Link>
          )}
          <span className="text-xs font-semibold text-muted">Page {pageNum}</span>
          {hasNextPage && (
            <Link
              href={buildPageUrl(pageNum + 1)}
              className="rounded-xl border border-border bg-surface px-5 py-2.5 text-xs font-bold text-foreground hover:bg-surface-2 transition-colors"
            >
              Next Page →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
