"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";

export type AppMode = "anime" | "donghua" | "movies" | "series" | "manga";

export interface ModeInfo {
  id: AppMode;
  label: string;
  icon: string;
  tagline: string;
  description: string;
  path: string;
  color: string;
}

export const APP_MODES: Record<AppMode, ModeInfo> = {
  anime: {
    id: "anime",
    label: "Anime",
    icon: "anime",
    tagline: "Japanese Animation",
    description: "Trending seasonal anime, movies & isekai sagas",
    path: "/",
    color: "#e50914",
  },
  donghua: {
    id: "donghua",
    label: "Donghua",
    icon: "donghua",
    tagline: "Chinese 3D & 2D Animation",
    description: "Top cultivation sagas, 3D CGI blockbusters & 2D Chinese donghua",
    path: "/donghua",
    color: "#06b6d4",
  },
  movies: {
    id: "movies",
    label: "Movies",
    icon: "movies",
    tagline: "Blockbusters & Cinema",
    description: "Hollywood blockbusters, global cinema, sci-fi & action hits",
    path: "/movies",
    color: "#3b82f6",
  },
  series: {
    id: "series",
    label: "Series",
    icon: "series",
    tagline: "TV Shows & Dramas",
    description: "Binge-worthy TV series, crime sagas, sitcoms & acclaimed dramas",
    path: "/series",
    color: "#10b981",
  },
  manga: {
    id: "manga",
    label: "Manga",
    icon: "manga",
    tagline: "Manhwa & Webtoons",
    description: "Mihon-style manga catalog, webtoons, comics & instant reader",
    path: "/manga",
    color: "#f59e0b",
  },
};

interface ModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode, navigate?: boolean) => void;
  modeInfo: ModeInfo;
  modesList: ModeInfo[];
}

const ModeContext = createContext<ModeContextType>({
  mode: "anime",
  setMode: () => {},
  modeInfo: APP_MODES.anime,
  modesList: Object.values(APP_MODES),
});

export function useAppMode() {
  return useContext(ModeContext);
}

const STORAGE_KEY = "animewatch_mode";

export function ModeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setModeState] = useState<AppMode>("anime");

  // Sync mode state directly based on URL pathname
  useEffect(() => {
    if (pathname.startsWith("/donghua")) {
      setModeState("donghua");
      try {
        localStorage.setItem(STORAGE_KEY, "donghua");
      } catch {
        /* ignore */
      }
    } else if (pathname.startsWith("/movies")) {
      setModeState("movies");
      try {
        localStorage.setItem(STORAGE_KEY, "movies");
      } catch {
        /* ignore */
      }
    } else if (pathname.startsWith("/series")) {
      setModeState("series");
      try {
        localStorage.setItem(STORAGE_KEY, "series");
      } catch {
        /* ignore */
      }
    } else if (pathname.startsWith("/manga")) {
      setModeState("manga");
      try {
        localStorage.setItem(STORAGE_KEY, "manga");
      } catch {
        /* ignore */
      }
    } else if (pathname === "/") {
      setModeState("anime");
      try {
        localStorage.setItem(STORAGE_KEY, "anime");
      } catch {
        /* ignore */
      }
    }
  }, [pathname]);

  const setMode = useCallback(
    (newMode: AppMode, navigate = true) => {
      setModeState(newMode);
      try {
        localStorage.setItem(STORAGE_KEY, newMode);
      } catch {
        /* ignore */
      }

      if (navigate && typeof window !== "undefined") {
        const targetPath = APP_MODES[newMode].path;
        if (pathname !== targetPath) {
          router.push(targetPath);
        }
      }
    },
    [pathname, router]
  );

  const modeInfo = useMemo(() => APP_MODES[mode] || APP_MODES.anime, [mode]);
  const modesList = useMemo(() => Object.values(APP_MODES), []);

  return (
    <ModeContext.Provider value={{ mode, setMode, modeInfo, modesList }}>
      {children}
    </ModeContext.Provider>
  );
}
