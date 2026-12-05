"use client";

import { useEffect, useMemo, useState } from "react";
import { DonghuaTabs } from "@/components/DonghuaTabs";
import { ReleaseScheduleStrip } from "@/components/ReleaseScheduleStrip";
import { is3D, type Anime } from "@/lib/types";

export type DonghuaStyleFilter = "all" | "2d" | "3d";

interface DonghuaPageClientProps {
  allPopular: Anime[];
  ongoing: Anime[];
  popular3D: Anime[];
  popular2D: Anime[];
  ongoing3D: Anime[];
  newest: Anime[];
}

const STYLE_STORAGE_KEY = "animewatch_donghua_style";

function dedupeAnimeList(lists: Anime[][]): Anime[] {
  const result: Anime[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    for (const item of list) {
      if (item.isAdult) continue;
      const key = String(item.id);
      if (!seen.has(key)) {
        seen.add(key);
        result.push(item);
      }
    }
  }
  return result;
}

export function DonghuaPageClient({
  allPopular,
  ongoing,
  popular3D,
  popular2D,
  ongoing3D,
  newest,
}: DonghuaPageClientProps) {
  const [styleFilter, setStyleFilter] = useState<DonghuaStyleFilter>("all");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STYLE_STORAGE_KEY);
      if (saved === "all" || saved === "2d" || saved === "3d") {
        setStyleFilter(saved);
      }
    } catch {
      /* ignore storage errors */
    }
  }, []);

  function handleStyleChange(next: DonghuaStyleFilter) {
    setStyleFilter(next);
    try {
      localStorage.setItem(STYLE_STORAGE_KEY, next);
    } catch {
      /* ignore storage errors */
    }
  }

  const filteredPopular = useMemo(() => {
    if (styleFilter === "all") return allPopular;
    if (styleFilter === "3d") {
      return dedupeAnimeList([popular3D, allPopular.filter(is3D)]);
    }
    return dedupeAnimeList([popular2D, allPopular.filter((a) => !is3D(a))]);
  }, [styleFilter, allPopular, popular3D, popular2D]);

  const filteredOngoing = useMemo(() => {
    if (styleFilter === "all") return ongoing;
    if (styleFilter === "3d") {
      return dedupeAnimeList([ongoing3D, ongoing.filter(is3D)]);
    }
    return ongoing.filter((a) => !is3D(a));
  }, [styleFilter, ongoing, ongoing3D]);

  const filteredNewest = useMemo(() => {
    if (styleFilter === "all") return newest;
    if (styleFilter === "3d") return newest.filter(is3D);
    return newest.filter((a) => !is3D(a));
  }, [styleFilter, newest]);

  const styleOptions: Array<{ id: DonghuaStyleFilter; label: string }> = [
    { id: "all", label: "All (2D & 3D)" },
    { id: "2d", label: "2D Donghua" },
    { id: "3d", label: "3D CGI" },
  ];

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold uppercase tracking-wider sm:text-2xl">
            <span className="mr-2.5 inline-block h-5 w-1.5 rounded bg-cyan-400 align-middle" />
            Chinese Anime (Donghua)
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            {styleFilter === "all"
              ? `Explore ${allPopular.length}+ popular, ongoing, 3D CGI, and 2D Chinese animation series.`
              : styleFilter === "3d"
              ? `Showing ${filteredPopular.length} 3D CGI donghua sagas across schedule and catalog.`
              : `Showing ${filteredPopular.length} 2D animated donghua series across schedule and catalog.`}
          </p>
        </div>

        {/* Prominent 2D / 3D Animation Style Switch */}
        <div
          role="group"
          aria-label="Donghua animation style"
          className="inline-flex items-center self-start sm:self-auto rounded-xl border border-border bg-surface-2 p-1 shadow-md"
        >
          {styleOptions.map((opt) => {
            const isActive = styleFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStyleChange(opt.id)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-cyan-500 text-slate-950 shadow-sm"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {opt.id === "3d" && <CubeIcon />}
                {opt.id === "2d" && <Layers2DIcon />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-8">
        <ReleaseScheduleStrip mode="donghua" embedded donghuaStyle={styleFilter} />
      </div>

      <DonghuaTabs
        allPopular={filteredPopular}
        ongoing={filteredOngoing}
        newest={filteredNewest}
        styleFilter={styleFilter}
      />
    </>
  );
}

function CubeIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function Layers2DIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M9 9h6v6H9z" />
    </svg>
  );
}
