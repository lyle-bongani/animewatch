"use client";

import { useState } from "react";
import { AnimeRow } from "./AnimeRow";
import { AnimeGrid } from "./AnimeGrid";
import { DonghuaBrowser } from "./DonghuaBrowser";
import type { Anime } from "@/lib/types";
import type { DonghuaStyleFilter } from "./DonghuaPageClient";

interface DonghuaTabsProps {
  allPopular: Anime[];
  ongoing: Anime[];
  newest: Anime[];
  styleFilter: DonghuaStyleFilter;
}

type DonghuaTabId = "popular" | "ongoing" | "newest" | "explore";

export function DonghuaTabs({
  allPopular,
  ongoing,
  newest,
  styleFilter,
}: DonghuaTabsProps) {
  const [activeTab, setActiveTab] = useState<DonghuaTabId>("popular");

  const stylePrefix =
    styleFilter === "3d" ? "3D CGI " : styleFilter === "2d" ? "2D " : "";

  const tabs: { id: DonghuaTabId; label: string; count?: number }[] = [
    { id: "popular", label: `Popular ${stylePrefix}Donghua`, count: allPopular.length },
    { id: "ongoing", label: `Ongoing ${stylePrefix}Airing`, count: ongoing.length },
    { id: "newest", label: `New ${stylePrefix}Releases`, count: newest.length },
    { id: "explore", label: "Search & Filter All" },
  ];

  const renderCatalogPanel = (title: string, rowTitle: string, items: Anime[], anchorId: string) => (
    <div>
      {items.length > 0 && (
        <AnimeRow title={rowTitle} items={items.slice(0, 10)} numbered href={`#${anchorId}`} />
      )}
      <div className={items.length > 0 ? "mt-8" : ""}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3
            id={anchorId}
            className="text-base font-bold uppercase tracking-wider text-muted scroll-mt-20"
          >
            {title} ({items.length})
          </h3>
          <button
            type="button"
            onClick={() => setActiveTab("explore")}
            className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>Browse &amp; Filter Hundreds More</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        {items.length > 10 ? (
          <AnimeGrid items={items.slice(10)} />
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-border/70 bg-surface-2/40 p-8 text-center text-sm text-muted">
            No {stylePrefix.toLowerCase()}titles matched this tab yet — try switching to All or exploring the full catalog.
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* Tab Headers */}
      <div className="mb-8 border-b border-border/40 pb-px">
        <div className="flex flex-wrap gap-5 text-sm font-semibold sm:gap-7 sm:text-base">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-3.5 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? "text-accent font-bold" : "text-muted hover:text-foreground"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span className="ml-1.5 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted">
                    {tab.count}
                  </span>
                )}
                {isActive && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Panels */}
      <div className="relative z-10 flex flex-col gap-6">
        {activeTab === "popular" &&
          renderCatalogPanel(
            `All Popular ${stylePrefix}Donghua`,
            `Top 10 ${stylePrefix}Donghua Series`,
            allPopular,
            "more-popular"
          )}

        {activeTab === "ongoing" &&
          renderCatalogPanel(
            `All Ongoing ${stylePrefix}Donghua`,
            `Top 10 ${stylePrefix}Airing Now`,
            ongoing,
            "more-ongoing"
          )}

        {activeTab === "newest" &&
          renderCatalogPanel(
            `Newest ${stylePrefix}Releases`,
            `Top 10 Fresh ${stylePrefix}Releases`,
            newest,
            "more-newest"
          )}

        {activeTab === "explore" && (
          <div className="animate-fade-in">
            <DonghuaBrowser forcedType={styleFilter} />
          </div>
        )}
      </div>
    </div>
  );
}
