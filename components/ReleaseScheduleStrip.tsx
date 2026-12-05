"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { ScheduleEntry, ScheduleMode } from "@/lib/types";

interface ReleaseScheduleStripProps {
  mode: ScheduleMode;
  embedded?: boolean;
  donghuaStyle?: "all" | "2d" | "3d";
}

interface DaySlot {
  offset: number;
  dateKey: string;
  weekday: string;
  dayNum: number;
  monthShort: string;
  tag: string;
  fullLabel: string;
}

type ViewLayout = "grid" | "rows";

const VIEW_STORAGE_KEY = "animewatch_schedule_view";

const scheduleCache = new Map<string, { items: ScheduleEntry[]; note?: string }>();

const MODE_THEMES: Record<
  ScheduleMode,
  {
    title: string;
    subtitle: string;
    bar: string;
    text: string;
    pillActive: string;
    badgeBg: string;
    ctaBtn: string;
    tabActive: string;
  }
> = {
  anime: {
    title: "Anime Release Schedule",
    subtitle: "Past 7 days, today, and upcoming 7 days of Japanese anime airings.",
    bar: "bg-accent",
    text: "text-accent",
    pillActive: "bg-accent text-white border-accent shadow-md shadow-accent/25",
    badgeBg: "bg-accent/90 text-white",
    ctaBtn: "bg-accent text-white hover:bg-accent/90",
    tabActive: "bg-accent text-white shadow-sm",
  },
  donghua: {
    title: "Donghua Release Schedule",
    subtitle: "Past 7 days to next 7 days of Chinese animation episodes.",
    bar: "bg-cyan-400",
    text: "text-cyan-400",
    pillActive: "bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/25",
    badgeBg: "bg-cyan-500/90 text-slate-950",
    ctaBtn: "bg-cyan-500 text-slate-950 hover:bg-cyan-400",
    tabActive: "bg-cyan-500 text-slate-950 shadow-sm",
  },
  movies: {
    title: "Movies Release Radar",
    subtitle: "7-day recent & upcoming theatrical and streaming film window.",
    bar: "bg-blue-500",
    text: "text-blue-400",
    pillActive: "bg-blue-500 text-white border-blue-400 shadow-md shadow-blue-500/25",
    badgeBg: "bg-blue-600/90 text-white",
    ctaBtn: "bg-blue-500 text-white hover:bg-blue-400",
    tabActive: "bg-blue-500 text-white shadow-sm",
  },
  series: {
    title: "TV Series Schedule",
    subtitle: "Broadcast & streaming episode drops from 7 days back to 7 days ahead.",
    bar: "bg-emerald-500",
    text: "text-emerald-400",
    pillActive: "bg-emerald-500 text-slate-950 border-emerald-400 shadow-md shadow-emerald-500/25",
    badgeBg: "bg-emerald-500/90 text-slate-950",
    ctaBtn: "bg-emerald-500 text-slate-950 hover:bg-emerald-400",
    tabActive: "bg-emerald-500 text-slate-950 shadow-sm",
  },
  manga: {
    title: "Manga & Manhwa Drops",
    subtitle: "Recent chapter releases and weekly cadence across 15 days.",
    bar: "bg-amber-500",
    text: "text-amber-400",
    pillActive: "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/25",
    badgeBg: "bg-amber-500/90 text-slate-950",
    ctaBtn: "bg-amber-500 text-slate-950 hover:bg-amber-400",
    tabActive: "bg-amber-500 text-slate-950 shadow-sm",
  },
};

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function build15DayWindow(): { days: DaySlot[]; tzOffset: number } {
  const base = new Date();
  base.setHours(12, 0, 0, 0);
  const tzOffset = new Date().getTimezoneOffset();

  const days: DaySlot[] = [];
  for (let offset = -7; offset <= 7; offset++) {
    const d = new Date(base);
    d.setDate(base.getDate() + offset);
    const dateKey = toLocalDateKey(d);
    const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
    const monthShort = d.toLocaleDateString("en-US", { month: "short" });
    const dayNum = d.getDate();

    let tag: string;
    if (offset === 0) tag = "Today";
    else if (offset === -1) tag = "Yesterday";
    else if (offset === 1) tag = "Tomorrow";
    else if (offset < 0) tag = `${Math.abs(offset)}d ago`;
    else tag = `+${offset}d`;

    const fullLabel = `${tag} - ${weekday}, ${monthShort} ${dayNum}`;
    days.push({ offset, dateKey, weekday, dayNum, monthShort, tag, fullLabel });
  }
  return { days, tzOffset };
}

function formatClock(airingAt: number): string {
  return new Date(airingAt * 1000).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatCountdown(airingAt: number, nowSec: number): string {
  const diff = airingAt - nowSec;
  if (diff <= 0) return "Aired";
  if (diff < 3600) {
    return `In ${Math.max(1, Math.floor(diff / 60))}m`;
  }
  if (diff < 86_400) {
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    return `In ${h}h ${m}m`;
  }
  const d = Math.floor(diff / 86_400);
  const h = Math.floor((diff % 86_400) / 3600);
  return `In ${d}d ${h}h`;
}

export function ReleaseScheduleStrip({
  mode,
  embedded = false,
  donghuaStyle = "all",
}: ReleaseScheduleStripProps) {
  const theme = MODE_THEMES[mode];
  const [days, setDays] = useState<DaySlot[]>([]);
  const [tzOffset, setTzOffset] = useState<number>(0);
  const [selectedOffset, setSelectedOffset] = useState<number>(0);
  const [view, setView] = useState<ViewLayout>("grid");
  const [items, setItems] = useState<ScheduleEntry[]>([]);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [nowSec, setNowSec] = useState<number>(0);

  const stripRef = useRef<HTMLDivElement>(null);
  const todayBtnRef = useRef<HTMLButtonElement>(null);

  // Initialize local 15-day window & persisted Grid/Rows view after mount to avoid hydration mismatches
  useEffect(() => {
    const { days: builtDays, tzOffset: tz } = build15DayWindow();
    setDays(builtDays);
    setTzOffset(tz);
    setNowSec(Math.floor(Date.now() / 1000));

    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "grid" || saved === "rows") {
        setView(saved);
      }
    } catch {
      /* ignore storage access errors */
    }

    const timer = setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Center the "Today" pill horizontally on initial mount without scrolling vertically
  useEffect(() => {
    if (days.length === 0) return;
    const container = stripRef.current;
    const todayBtn = todayBtnRef.current;
    if (!container || !todayBtn) return;

    const targetLeft =
      todayBtn.offsetLeft - container.clientWidth / 2 + todayBtn.clientWidth / 2;
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: "auto" });
  }, [days.length]);

  const activeDay = useMemo(
    () => days.find((d) => d.offset === selectedOffset) ?? days.find((d) => d.offset === 0),
    [days, selectedOffset]
  );

  // Fetch active day's schedule (cached in-memory per mode+dateKey)
  useEffect(() => {
    if (!activeDay) return;
    setShowAll(false);

    const cacheKey = `${mode}:${activeDay.dateKey}`;
    const cached = scheduleCache.get(cacheKey);
    if (cached) {
      setItems(cached.items);
      setNote(cached.note);
      setLoading(false);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    fetch(
      `/api/schedule?mode=${encodeURIComponent(mode)}&date=${encodeURIComponent(
        activeDay.dateKey
      )}&tzOffset=${encodeURIComponent(String(tzOffset))}&dayOffset=${encodeURIComponent(
        String(activeDay.offset)
      )}`,
      { signal: ctrl.signal }
    )
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: ScheduleEntry[]; note?: string }) => {
        const fetched = Array.isArray(data.items) ? data.items : [];
        scheduleCache.set(cacheKey, { items: fetched, note: data.note });
        setItems(fetched);
        setNote(data.note);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setItems([]);
        setNote(undefined);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoading(false);
        }
      });

    return () => ctrl.abort();
  }, [mode, activeDay, tzOffset]);

  function handleViewChange(nextView: ViewLayout) {
    setView(nextView);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, nextView);
    } catch {
      /* ignore */
    }
  }

  function jumpToToday() {
    setSelectedOffset(0);
    const container = stripRef.current;
    const todayBtn = todayBtnRef.current;
    if (container && todayBtn) {
      const targetLeft =
        todayBtn.offsetLeft - container.clientWidth / 2 + todayBtn.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
    }
  }

  function scrollDays(dir: -1 | 1) {
    const container = stripRef.current;
    if (!container) return;
    container.scrollBy({ left: dir * 280, behavior: "smooth" });
  }

  const filteredItems = useMemo(() => {
    if (mode === "donghua" && donghuaStyle !== "all") {
      return items.filter((e) => e.style === donghuaStyle);
    }
    return items;
  }, [items, mode, donghuaStyle]);

  const visibleItems = showAll ? filteredItems : filteredItems.slice(0, 12);
  const hiddenCount = Math.max(0, filteredItems.length - visibleItems.length);
  const outerClass = embedded ? "w-full" : "mx-auto w-full max-w-7xl px-4";

  return (
    <section className={outerClass} aria-label={theme.title}>
      <div className="rounded-2xl border border-border/80 bg-surface/65 p-4 sm:p-5 backdrop-blur-md">
        {/* Header Bar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-base font-bold uppercase tracking-wider text-foreground sm:text-lg flex items-center gap-2">
                <span className={`inline-block h-5 w-1.5 rounded ${theme.bar}`} />
                <span>{theme.title}</span>
              </h2>
              {activeDay && !loading && (
                <span className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-[11px] font-semibold text-muted">
                  {filteredItems.length} {filteredItems.length === 1 ? "release" : "releases"}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">{theme.subtitle}</p>
          </div>

          {/* Right Controls: Today jump + Grid / Rows Toggle */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {selectedOffset !== 0 && (
              <button
                type="button"
                onClick={jumpToToday}
                className="rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors cursor-pointer whitespace-nowrap"
              >
                Back to Today
              </button>
            )}

            <div
              role="group"
              aria-label="Schedule layout"
              className="inline-flex items-center rounded-xl border border-border bg-surface-2 p-1"
            >
              <button
                type="button"
                onClick={() => handleViewChange("grid")}
                aria-pressed={view === "grid"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  view === "grid"
                    ? theme.tabActive
                    : "text-muted hover:text-foreground"
                }`}
              >
                <GridIcon />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => handleViewChange("rows")}
                aria-pressed={view === "rows"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  view === "rows"
                    ? theme.tabActive
                    : "text-muted hover:text-foreground"
                }`}
              >
                <RowsIcon />
                <span>Rows</span>
              </button>
            </div>
          </div>
        </div>

        {/* 15-Day Timeline Strip (-7d to +7d) */}
        <div className="relative mb-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollDays(-1)}
            aria-label="Scroll schedule backward"
            className="hidden sm:flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2/80 text-muted hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
          >
            <ChevronLeftIcon />
          </button>

          <div
            ref={stripRef}
            className="flex flex-1 items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          >
            {days.length === 0
              ? Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 w-24 shrink-0 animate-pulse rounded-xl border border-border/60 bg-surface-2/60"
                  />
                ))
              : days.map((day) => {
                  const isActive = day.offset === selectedOffset;
                  const isToday = day.offset === 0;
                  return (
                    <button
                      key={day.dateKey}
                      ref={isToday ? todayBtnRef : undefined}
                      type="button"
                      onClick={() => setSelectedOffset(day.offset)}
                      aria-current={isActive ? "date" : undefined}
                      className={`flex min-w-[84px] sm:min-w-[94px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-all cursor-pointer ${
                        isActive
                          ? theme.pillActive
                          : isToday
                          ? "border-border bg-surface-2/90 text-foreground hover:bg-surface-3"
                          : "border-border/70 bg-surface-2/50 text-muted hover:border-border hover:bg-surface-2 hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${
                          isActive ? "opacity-90" : isToday ? theme.text : "text-muted"
                        }`}
                      >
                        {day.tag}
                      </span>
                      <span className="mt-0.5 text-xs font-bold whitespace-nowrap">
                        {day.weekday}, {day.monthShort} {day.dayNum}
                      </span>
                    </button>
                  );
                })}
          </div>

          <button
            type="button"
            onClick={() => scrollDays(1)}
            aria-label="Scroll schedule forward"
            className="hidden sm:flex h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2/80 text-muted hover:text-foreground hover:bg-surface-3 transition-colors cursor-pointer"
          >
            <ChevronRightIcon />
          </button>
        </div>

        {/* Sub-header for Selected Day & Optional Source Note */}
        {activeDay && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span className="font-medium text-foreground/90">{activeDay.fullLabel}</span>
            {note && <span className="text-[11px] text-muted">{note}</span>}
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          view === "grid" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-border/60 bg-surface-2/50"
                >
                  <div className="aspect-[2/3] w-full animate-pulse bg-surface-3/60" />
                  <div className="p-2.5 space-y-1.5">
                    <div className="h-3 w-3/4 animate-pulse rounded bg-surface-3/70" />
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-surface-3/50" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/60 rounded-2xl border border-border/70 bg-surface-2/30 overflow-hidden">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-3.5 px-3.5 py-2.5">
                  <div className="h-4 w-14 animate-pulse rounded bg-surface-3/60" />
                  <div className="h-14 w-10 animate-pulse rounded bg-surface-3/70" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-1/2 animate-pulse rounded bg-surface-3/70" />
                    <div className="h-2.5 w-1/3 animate-pulse rounded bg-surface-3/50" />
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredItems.length === 0 ? (
          /* Clean Empty State */
          <div className="flex flex-col items-center justify-center rounded-xl border border-border/60 bg-surface-2/30 px-4 py-10 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-2 text-muted">
              <CalendarIcon />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {mode === "donghua" && donghuaStyle !== "all"
                ? `No scheduled ${donghuaStyle.toUpperCase()} donghua releases found for this day`
                : `No scheduled ${mode} releases found for this day`}
            </p>
            <p className="mt-1 text-xs text-muted">
              Try another day in the 15-day window or jump back to Today.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {selectedOffset !== 0 && (
                <button
                  type="button"
                  onClick={jumpToToday}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${theme.ctaBtn}`}
                >
                  Jump to Today
                </button>
              )}
              {selectedOffset < 7 && (
                <button
                  type="button"
                  onClick={() => setSelectedOffset((prev) => Math.min(7, prev + 1))}
                  className="rounded-lg border border-border bg-surface-2 px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Check Next Day
                </button>
              )}
            </div>
          </div>
        ) : view === "grid" ? (
          /* GRID VIEW */
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {visibleItems.map((entry) => {
              const primaryHref = entry.isAired && entry.watchHref ? entry.watchHref : entry.href;
              const effectiveAired =
                entry.airingAt && nowSec > 0 ? entry.airingAt <= nowSec : entry.isAired;
              const timeDisplay = entry.airingAt
                ? formatClock(entry.airingAt)
                : entry.timeLabel || "";
              const statusDisplay = entry.airingAt
                ? nowSec > 0
                  ? formatCountdown(entry.airingAt, nowSec)
                  : entry.isAired
                  ? "Aired"
                  : "Upcoming"
                : entry.statusLabel || (effectiveAired ? "Available" : "Upcoming");

              return (
                <div
                  key={entry.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border/70 bg-surface-2/40 hover:border-border hover:bg-surface-2/80 transition-all"
                >
                  <Link href={primaryHref} className="relative aspect-[2/3] w-full overflow-hidden bg-surface-3">
                    {entry.cover ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={entry.cover}
                        alt={entry.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-surface-3 px-3 text-center text-xs font-semibold text-muted">
                        {entry.title}
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                    {/* Top-left time/date pill */}
                    {timeDisplay && (
                      <span className="absolute top-2 left-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-zinc-100 backdrop-blur-sm">
                        {timeDisplay}
                      </span>
                    )}

                    {/* Top-right episode/chapter badge */}
                    <span
                      className={`absolute top-2 right-2 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shadow ${theme.badgeBg}`}
                    >
                      {entry.badge}
                    </span>

                    {/* Bottom status bar */}
                    <div className="absolute inset-x-2 bottom-1.5 flex items-center justify-between gap-1 text-[10px] font-semibold">
                      <span className="inline-flex items-center gap-1 text-zinc-100 truncate">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            effectiveAired ? "bg-emerald-400" : "bg-amber-400"
                          }`}
                        />
                        <span className="truncate">{statusDisplay}</span>
                      </span>
                      {entry.score ? (
                        <span className="inline-flex items-center gap-0.5 text-amber-400 shrink-0">
                          <StarIcon />
                          {(entry.score / 10).toFixed(1)}
                        </span>
                      ) : null}
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-2.5">
                    <div>
                      <Link
                        href={entry.href}
                        className="line-clamp-2 text-xs font-bold text-foreground hover:text-accent transition-colors leading-snug"
                      >
                        {entry.title}
                      </Link>
                      {entry.sublabel && (
                        <p className="mt-1 line-clamp-1 text-[10.5px] text-muted">
                          {entry.sublabel}
                        </p>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                      {effectiveAired && entry.watchHref ? (
                        <Link
                          href={entry.watchHref}
                          className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold transition-colors whitespace-nowrap ${theme.ctaBtn}`}
                        >
                          {mode === "manga" ? "Read Now" : "Watch"}
                        </Link>
                      ) : (
                        <Link
                          href={entry.href}
                          className="rounded-md border border-border bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-foreground hover:bg-surface-3 transition-colors whitespace-nowrap"
                        >
                          Details
                        </Link>
                      )}

                      {entry.watchHref && entry.watchHref !== entry.href && (
                        <Link
                          href={entry.href}
                          className="text-[10.5px] font-medium text-muted hover:text-foreground transition-colors whitespace-nowrap"
                        >
                          Info
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* ROWS VIEW */
          <div className="flex flex-col divide-y divide-border/60 rounded-2xl border border-border/80 bg-surface/60 overflow-hidden">
            {visibleItems.map((entry) => {
              const effectiveAired =
                entry.airingAt && nowSec > 0 ? entry.airingAt <= nowSec : entry.isAired;
              const timeDisplay = entry.airingAt
                ? formatClock(entry.airingAt)
                : entry.timeLabel || "Schedule";
              const statusDisplay = entry.airingAt
                ? nowSec > 0
                  ? formatCountdown(entry.airingAt, nowSec)
                  : entry.isAired
                  ? "Aired"
                  : "Upcoming"
                : entry.statusLabel || (effectiveAired ? "Available" : "Upcoming");

              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 sm:gap-4 px-3.5 py-2.5 hover:bg-surface-2/70 transition-colors"
                >
                  {/* Left Time Column */}
                  <div className="w-16 sm:w-20 shrink-0 text-right">
                    <div className="text-xs sm:text-sm font-bold text-foreground whitespace-nowrap">
                      {timeDisplay}
                    </div>
                    <div className="mt-0.5 inline-flex items-center justify-end gap-1 text-[10.5px] text-muted whitespace-nowrap">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          effectiveAired ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                      />
                      <span>{statusDisplay}</span>
                    </div>
                  </div>

                  {/* Poster Thumbnail */}
                  <Link
                    href={entry.href}
                    className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-surface-2 border border-border/50"
                  >
                    {entry.cover ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={entry.cover}
                        alt={entry.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[9px] font-bold text-muted">
                        N/A
                      </div>
                    )}
                  </Link>

                  {/* Middle Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={entry.href}
                        className="line-clamp-1 text-xs sm:text-sm font-bold text-foreground hover:text-accent transition-colors"
                      >
                        {entry.title}
                      </Link>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${theme.badgeBg}`}
                      >
                        {entry.badge}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                      {entry.sublabel && <span className="truncate">{entry.sublabel}</span>}
                      {entry.score ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-400">
                          <StarIcon />
                          {(entry.score / 10).toFixed(1)}
                        </span>
                      ) : null}
                      {entry.genres &&
                        entry.genres.slice(0, 2).map((g) => (
                          <span
                            key={g}
                            className="hidden sm:inline-block rounded bg-surface-2 px-1.5 py-0.2 text-[10px] text-muted border border-border/60"
                          >
                            {g}
                          </span>
                        ))}
                    </div>
                  </div>

                  {/* Right Action CTA */}
                  <div className="shrink-0">
                    {effectiveAired && entry.watchHref ? (
                      <Link
                        href={entry.watchHref}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${theme.ctaBtn}`}
                      >
                        <span>{mode === "manga" ? "Read" : "Watch"}</span>
                      </Link>
                    ) : (
                      <Link
                        href={entry.href}
                        className="inline-flex items-center rounded-lg border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors whitespace-nowrap"
                      >
                        Details
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Expand / Collapse Remaining Releases */}
        {!loading && filteredItems.length > 12 && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="rounded-xl border border-border bg-surface-2 px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-3 transition-colors cursor-pointer whitespace-nowrap"
            >
              {showAll ? "Show fewer releases" : `Show all ${filteredItems.length} releases (+${hiddenCount} more)`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function GridIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="3" y="3" width="7" height="7" rx="1.2" />
      <rect x="14" y="3" width="7" height="7" rx="1.2" />
      <rect x="3" y="14" width="7" height="7" rx="1.2" />
      <rect x="14" y="14" width="7" height="7" rx="1.2" />
    </svg>
  );
}

function RowsIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}
