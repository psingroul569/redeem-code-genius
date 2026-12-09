import { useEffect, useState, useCallback, Suspense, lazy } from "react";
import React from "react";
import { Link } from "react-router-dom";
import { AppView, RedeemCode } from "@/types";
import { TOPIC_PAGE_LIST } from "@/data/topicPages";
import { useTheme } from "@/hooks/useTheme";
import { Header } from "@/components/ff/Header";
import { CodeCard } from "@/components/ff/CodeCard";
import { Schema } from "@/components/ff/Schema";
import { Footer } from "@/components/ff/Footer";
import { AuthorityHub } from "@/components/ff/AuthorityHub";
import OnPageContent from "@/components/ff/OnPageContent";
import { LatestBlogPosts } from "@/components/ff/LatestBlogPosts";
import { NotifyMeButton } from "@/components/ff/NotifyMeButton";
import { supabase } from "@/integrations/supabase/client";
import { formatRelativeTime } from "@/lib/time";

// These four ship in the main bundle rather than as lazy chunks: they carry
// the page's actual crawlable text (FAQ/how-to/verification copy) and its
// structured data. Lazy-loading them risked Googlebot's render pass timing
// out before the chunk fetched, which would mean the page's most
// keyword-relevant content never made it into the indexed snapshot.
const ContentView = lazy(() => import("@/components/ff/ContentView").then((m) => ({ default: m.ContentView })));
const CodeDetailView = lazy(() =>
  import("@/components/ff/CodeDetailView").then((m) => ({ default: m.CodeDetailView })),
);

const REGIONS = ["GLOBAL", "INDIA", "BRAZIL", "INDONESIA", "EUROPE"];
const CATEGORIES = ["All", "Diamond", "Skin", "Bundle", "Voucher", "Pet"];
const REGION_OFFSETS: Record<string, number> = {
  GLOBAL: 3,
  INDIA: 8,
  BRAZIL: 13,
  INDONESIA: 18,
  EUROPE: 23,
};

const CACHE_TTL_MS = 75 * 60 * 1000;

const detectRegionFromTimezone = (): string => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (tz.includes("Calcutta") || tz.includes("Asia/Kolkata")) return "INDIA";
  if (tz.includes("Sao_Paulo") || tz.includes("Brazil")) return "BRAZIL";
  if (tz.includes("Jakarta")) return "INDONESIA";
  if (tz.includes("Europe")) return "EUROPE";
  return "GLOBAL";
};

const getRegionCacheKey = (region: string) => `region-codes-cache:${region}`;

const readCachedRegion = (
  region: string,
  allowStale = false,
): { codes: RedeemCode[]; lastSyncTime: string; cachedAt: number } | null => {
  try {
    const raw = localStorage.getItem(getRegionCacheKey(region));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.codes?.length || !parsed?.cachedAt) return null;
    if (!allowStale && Date.now() - parsed.cachedAt > CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeCachedRegion = (region: string, codes: RedeemCode[], lastSyncTime: string) => {
  try {
    localStorage.setItem(
      getRegionCacheKey(region),
      JSON.stringify({
        codes,
        lastSyncTime,
        cachedAt: Date.now(),
      }),
    );
  } catch {
    // ignore cache errors
  }
};

const formatDateLabel = () =>
  new Date().toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }).toUpperCase();

const formatSyncLabel = (syncedAt: string | null): string => {
  if (!syncedAt) return "CHECKING";
  try {
    return new Date(syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "CHECKING";
  }
};

interface SsrCodeItem {
  id?: string;
  code: string;
  reward: string;
  category?: string | null;
  slug: string;
  status?: string | null;
  probability?: number | null;
  synced_at?: string | null;
  likes?: number | null;
  dislikes?: number | null;
  recent_claims?: number | null;
  citations?: RedeemCode["citations"];
}

const readSsrCodes = (region: string): { codes: RedeemCode[]; syncedAt: string | null } | null => {
  try {
    const el = document.getElementById("ff-ssr-codes");
    if (!el?.textContent) return null;
    const parsed = JSON.parse(el.textContent) as {
      region?: string;
      syncedAt?: string | null;
      codes?: SsrCodeItem[];
    };
    if (parsed.region !== region || !Array.isArray(parsed.codes) || parsed.codes.length === 0) return null;
    return {
      syncedAt: parsed.syncedAt || null,
      codes: parsed.codes.map((d) => ({
        id: d.id,
        code: d.code,
        reward: d.reward,
        category: (d.category as RedeemCode["category"]) || "Bundle",
        slug: d.slug,
        server: region,
        status: (d.status as RedeemCode["status"]) || "Working",
        probability: d.probability || 85,
        lastTested: formatRelativeTime(d.synced_at),
        likes: d.likes || 0,
        dislikes: d.dislikes || 0,
        recentClaims: d.recent_claims || 0,
        releaseDate: d.synced_at
          ? new Date(d.synced_at).toLocaleDateString("en-US", { day: "2-digit", month: "long", year: "numeric" })
          : new Date().toLocaleDateString("en-US", { day: "2-digit", month: "long", year: "numeric" }),
        citations: Array.isArray(d.citations) ? d.citations : [],
      })),
    };
  } catch {
    return null;
  }
};

// Lazy-load the sync service to reduce initial JS parse on mobile
const getSyncService = (() => {
  let cached: typeof import("@/services/codesSyncService")["codesSyncService"] | null = null;
  return async () => {
    if (cached) return cached;
    const mod = await import("@/services/codesSyncService");
    cached = mod.codesSyncService;
    return cached;
  };
})();

const Index = () => {
  const { theme, toggleTheme } = useTheme();
  const initialRegion = detectRegionFromTimezone();
  const initialCache = readCachedRegion(initialRegion);
  const initialSsr = !initialCache ? readSsrCodes(initialRegion) : null;
  const initialCodes = initialCache?.codes ?? initialSsr?.codes;

  const [currentView, setCurrentView] = useState<AppView>("home");
  const [selectedCode, setSelectedCode] = useState<RedeemCode | null>(null);
  const [activeRegion, setActiveRegion] = useState(initialRegion);
  const [displayCodes, setDisplayCodes] = useState<RedeemCode[]>(initialCodes ?? []);
  const [isLoadingCodes, setIsLoadingCodes] = useState(!initialCodes?.length);
  const [lastSyncTime, setLastSyncTime] = useState<string>(
    initialCache?.lastSyncTime || (initialSsr?.syncedAt ? formatSyncLabel(initialSsr.syncedAt) : "CHECKING"),
  );
  const [lastSyncIso, setLastSyncIso] = useState<string | null>(initialSsr?.syncedAt ?? null);
  const [nextUpdateText, setNextUpdateText] = useState("--:--");
  const [isOverdue, setIsOverdue] = useState(false);
  const [dateStr] = useState(formatDateLabel);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");

  useEffect(() => {
    const now = new Date();
    const dayMonthYear = now.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
    document.title = `Free Fire Redeem Code Today (${dayMonthYear}) - Latest Working Codes`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc)
      metaDesc.setAttribute(
        "content",
        `Free Fire Redeem Code Today (${dayMonthYear}) - unofficial fan list of the latest FF redeem codes for diamonds, skins and bundles. Not affiliated with Garena.`,
      );
  }, []);

  const loadRegionData = useCallback(async (region: string, updateUi = true) => {
    const svc = await getSyncService();
    const tryLoadCodes = async (attempt = 1): Promise<{ codes: RedeemCode[]; syncedAt: string | null } | null> => {
      try {
        const { codes, syncedAt } = await svc.getCodesByRegion(region);
        if (codes.length > 0) return { codes, syncedAt };
        return null;
      } catch {
        if (attempt < 3) return tryLoadCodes(attempt + 1);
        return null;
      }
    };

    const loaded = await tryLoadCodes();
    if (!loaded) {
      const stale = readCachedRegion(region, true);
      if (updateUi) {
        if (stale?.codes?.length) {
          setDisplayCodes(stale.codes);
          setLastSyncTime(stale.lastSyncTime || "CACHED");
        }
        setIsLoadingCodes(false);
      }
      return;
    }

    let timeLabel = formatSyncLabel(loaded.syncedAt);
    try {
      timeLabel = await svc.getLastSyncTime(region);
    } catch {
      // Keep derived label
    }
    writeCachedRegion(region, loaded.codes, timeLabel);
    if (updateUi) {
      setDisplayCodes(loaded.codes);
      setIsLoadingCodes(false);
      setLastSyncTime(timeLabel);
      if (loaded.syncedAt) setLastSyncIso(loaded.syncedAt);
    }
  }, []);

  useEffect(() => {
    const cached = readCachedRegion(activeRegion);
    const ssr = !cached ? readSsrCodes(activeRegion) : null;
    const immediate = cached?.codes ?? ssr?.codes;
    if (immediate?.length) {
      setDisplayCodes(immediate);
      setIsLoadingCodes(false);
      setLastSyncTime(cached?.lastSyncTime || formatSyncLabel(ssr?.syncedAt ?? null));
    } else {
      setDisplayCodes([]);
      setIsLoadingCodes(true);
      setLastSyncTime("CHECKING");
    }
    loadRegionData(activeRegion, true);
  }, [activeRegion, loadRegionData]);

  useEffect(() => {
    if (displayCodes.length > 0) return;
    const retry = setInterval(() => {
      loadRegionData(activeRegion, true);
    }, 15000);
    return () => clearInterval(retry);
  }, [activeRegion, displayCodes.length, loadRegionData]);

  // Defer realtime subscription to reduce main-thread work at load.
  // Channel is tracked in a ref so it can actually be torn down — the previous
  // version returned its cleanup from inside the setTimeout callback, where
  // React never sees it, so channels piled up on every region switch and kept
  // a WebSocket open forever (also blocking back/forward cache).
  useEffect(() => {
    let cancelled = false;
    let channel: import("@supabase/supabase-js").RealtimeChannel | null = null;
    const closeChannel = () => {
      if (channel) {
        supabase.removeChannel(channel);
        channel = null;
      }
    };

    const timer = setTimeout(() => {
      if (cancelled) return;
      channel = supabase
        .channel(`synced-codes-realtime-${activeRegion}`)
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "synced_codes", filter: `region=eq.${activeRegion}` },
          () => {
            loadRegionData(activeRegion, true);
          },
        )
        .subscribe();

      window.addEventListener("pagehide", closeChannel, { once: true });
    }, 3000); // delay 3s after mount

    return () => {
      cancelled = true;
      clearTimeout(timer);
      window.removeEventListener("pagehide", closeChannel);
      closeChannel();
    };
  }, [activeRegion, loadRegionData]);

  // Start ticker after 2s delay to keep first paint light.
  useEffect(() => {
    let ticker: ReturnType<typeof setInterval> | null = null;
    const startTimer = setTimeout(() => {
      ticker = setInterval(() => {
        const now = new Date();
        const offset = REGION_OFFSETS[activeRegion] || 3;
        const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), offset, 0);
        const isPast = now.getTime() >= next.getTime();
        setIsOverdue(isPast && (lastSyncTime === "--:--" || lastSyncTime === "CHECKING" || lastSyncTime === "WAITING"));
        if (isPast) next.setHours(next.getHours() + 1);
        const diffMs = next.getTime() - now.getTime();
        const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
        setNextUpdateText(
          `${Math.floor(totalSecs / 60)
            .toString()
            .padStart(2, "0")}M ${(totalSecs % 60).toString().padStart(2, "0")}S`,
        );
      }, 1000);
    }, 2000);
    return () => {
      clearTimeout(startTimer);
      if (ticker) clearInterval(ticker);
    };
  }, [activeRegion, lastSyncTime]);

  const handleSetView = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo(0, 0);
  };

  const filteredCodes = displayCodes.filter((code) => {
    if (activeCategory !== "All" && code.category !== activeCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const haystack = `${code.code} ${code.reward} ${code.description || ""}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-success selection:text-primary-foreground">
      <Schema currentView={currentView} selectedCode={selectedCode} codes={displayCodes} lastSyncIso={lastSyncIso} />
      <Header
        currentView={currentView}
        setView={handleSetView}
        isSyncing={false}
        syncingRegion={null}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="w-full">
        {currentView === "home" ? (
          <>
            <section className="relative w-full pt-8 pb-2 px-4 flex flex-col items-center">
              <div className="max-w-7xl mx-auto text-center">
                <h1 className="font-display text-[clamp(2.5rem,10vw,6rem)] text-foreground uppercase tracking-tighter leading-[0.85] text-glow mb-6">
                  FREE FIRE REDEEM <br /> <span className="text-success italic">CODE TODAY</span>
                </h1>
                <div className="flex flex-col items-center gap-2">
                  <span className="text-2xl font-display text-secondary date-glow">{dateStr}</span>
                  <div className="flex items-center gap-2 text-[10px] text-t-muted font-tech uppercase tracking-widest mt-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-success inline-block" aria-hidden="true" />
                    Active Node: <span className="text-foreground font-bold">{activeRegion}</span>
                  </div>
                </div>
              </div>
              <div className="w-full max-w-7xl mx-auto mt-12 px-4 md:px-8">
                <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex w-full md:w-auto bg-surface p-1 rounded-2xl border border-border overflow-x-auto no-scrollbar">
                    {REGIONS.map((region) => (
                      <button
                        key={region}
                        onClick={() => setActiveRegion(region)}
                        className={`px-5 py-2.5 rounded-xl text-[11px] font-tech font-bold uppercase tracking-[0.15em] transition-all whitespace-nowrap ${activeRegion === region ? "bg-primary text-primary-foreground" : "text-t-muted hover:text-foreground"}`}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-row items-center gap-3 w-full md:w-auto">
                    <div className="flex-1 md:flex-initial bg-surface px-5 py-3 rounded-2xl border border-border flex items-center justify-center gap-4">
                      <span className="w-4 h-4 rounded bg-muted inline-block" aria-hidden="true" />
                      <div className="flex flex-col justify-center">
                        <span className="text-[10px] text-t-muted font-tech uppercase tracking-widest flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-success inline-block" aria-hidden="true" />
                          LAST UPDATE: <span className="text-foreground font-mono font-bold">{lastSyncTime}</span>
                        </span>
                      </div>
                    </div>
                    <div
                      className={`flex-1 md:flex-initial px-6 py-3 rounded-2xl border transition-all flex items-center justify-center gap-5 ${isOverdue ? "bg-destructive/10 border-destructive/20" : "bg-success-bg border-success-border"}`}
                    >
                      {isOverdue ? (
                        <span className="w-4.5 h-4.5 rounded-full bg-destructive inline-block animate-pulse" aria-hidden="true" />
                      ) : (
                        <span className="w-4.5 h-4.5 rounded-full bg-success inline-block" aria-hidden="true" />
                      )}
                      <div className="flex flex-col">
                        <span className="text-[8px] text-t-muted font-tech uppercase tracking-widest">
                          {isOverdue ? "Update Pending" : "Next Update"}
                        </span>
                        <span
                          className={`font-mono text-sm font-black ${isOverdue ? "text-destructive" : "text-success"}`}
                        >
                          {nextUpdateText}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
            <section aria-label="Intro" className="max-w-4xl mx-auto px-4 md:px-8 pt-8 pb-2">
              <p className="mb-4 text-xs md:text-sm text-t-body border border-border rounded-xl px-4 py-3 text-center">
                <strong>Disclaimer:</strong> This is an independent fan site. We are <strong>not Garena</strong> and are not affiliated with or endorsed by Garena International. We never ask for your game login, password or personal information. All codes are redeemed on Garena's own official site,{" "}
                <a href="https://reward.ff.garena.com" target="_blank" rel="noopener noreferrer nofollow" className="underline">reward.ff.garena.com</a>. Free Fire is a trademark of Garena International.
              </p>
              <p className="text-center text-sm md:text-base text-t-body leading-relaxed">
                Looking for the <strong>Free Fire Redeem Code Today</strong>? You're on the right page. We publish the latest publicly announced <strong>Free Fire redeem code today</strong> for {dateStr}, re-checked hourly against the code lists shown on Garena's rewards portal at{" "}
                <a href="https://reward.ff.garena.com" target="_blank" rel="noopener noreferrer nofollow" className="text-success font-bold underline hover:no-underline">reward.ff.garena.com</a>. Copy any <strong>FF redeem code today</strong> below, paste it on Garena's own site and claim diamonds, skins and bundles for the India, Brazil, Indonesia, Europe and Global servers. Codes can expire or hit their claim limit at any time.
              </p>
            </section>

            <section id="codes" className="max-w-7xl mx-auto px-4 md:px-8 py-12 min-h-[1200px] lg:min-h-[1600px]">
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 mb-8">
                <div className="relative flex-1 md:max-w-xs">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by reward, e.g. Diamonds, Titan Scar..."
                    aria-label="Search codes"
                    className="w-full bg-surface border border-border rounded-2xl py-3 px-4 text-xs text-foreground placeholder:text-t-muted focus:border-success outline-none transition-all"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label="Filter by category">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      aria-pressed={activeCategory === cat}
                      className={`px-4 py-2 rounded-xl text-[10px] font-tech font-bold uppercase tracking-widest whitespace-nowrap transition-all ${activeCategory === cat ? "bg-primary text-primary-foreground" : "bg-surface border border-border text-t-muted hover:text-foreground"}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <NotifyMeButton region={activeRegion} />
              </div>
              {isLoadingCodes && displayCodes.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 animate-pulse">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-52 rounded-2xl bg-surface border border-border" />
                  ))}
                </div>
              ) : filteredCodes.length === 0 ? (
                <div className="text-center py-20 px-4 bg-card border border-border rounded-2xl">
                  <p className="text-sm text-t-body mb-4">
                    {displayCodes.length === 0
                      ? `Live codes for ${activeRegion} are temporarily syncing. Please retry or switch server regions.`
                      : `No codes match "${searchQuery}"${activeCategory !== "All" ? ` in ${activeCategory}` : ""}. Try a different search or category.`}
                  </p>
                  {displayCodes.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsLoadingCodes(true);
                        loadRegionData(activeRegion, true);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-tech font-bold uppercase tracking-widest"
                    >
                      Refresh {activeRegion} Codes
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  {filteredCodes.map((code, idx) => (
                    <CodeCard
                      key={`${activeRegion}-${code.code}-${idx}`}
                      data={code}
                      onSelect={() => {
                        setSelectedCode(code);
                        handleSetView("code-detail");
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
            <section className="max-w-7xl mx-auto px-4 md:px-8 pb-8" aria-label="Freshness and sourcing">
              <p className="text-center text-xs md:text-sm text-t-muted font-tech uppercase tracking-widest">
                Codes last verified:{" "}
                <time
                  dateTime={lastSyncIso ?? new Date().toISOString()}
                  className="text-foreground font-bold"
                >
                  {lastSyncIso
                    ? new Date(lastSyncIso).toLocaleString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        timeZoneName: "short",
                      })
                    : `${dateStr} - ${lastSyncTime}`}
                </time>
              </p>
              <div className="mt-6 grid md:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded-2xl p-5">
                  <h2 className="font-display uppercase tracking-tight text-foreground text-base mb-2">
                    About this site
                  </h2>
                  <p className="text-sm text-t-body leading-relaxed">
                    FF Redeem Codes Today has monitored Garena's official Free Fire code releases since 2023.
                    Our team tracks official social channels, in-game event banners, and partner streams across
                    the India, Brazil, Indonesia, Europe, and Global server regions. Every code is verified
                    before listing and removed within 60 minutes of expiration.
                  </p>
                </div>
                <div className="bg-card border border-border rounded-2xl p-5">
                  <h2 className="font-display uppercase tracking-tight text-foreground text-base mb-2">
                    How we source codes
                  </h2>
                  <ul className="text-sm text-t-body leading-relaxed list-disc list-inside space-y-1">
                    <li>Official Garena handles on X (Twitter), Instagram, Facebook, and YouTube.</li>
                    <li>In-game event banners and partner livestream drops on Booyah and YouTube.</li>
                    <li>Hourly automated checks against{" "}
                      <a
                        href="https://reward.ff.garena.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-success font-bold underline hover:no-underline"
                      >
                        reward.ff.garena.com
                      </a>{" "}
                      from each region.
                    </li>
                    <li>Expired or capped codes are pulled from the list automatically.</li>
                  </ul>
                </div>
              </div>
              <div className="mt-6 grid sm:grid-cols-3 gap-4">
                {TOPIC_PAGE_LIST.map((hub) => (
                  <Link
                    key={hub.key}
                    to={hub.path}
                    className="bg-card border border-border hover:border-success/50 rounded-2xl p-4 transition-colors block"
                  >
                    <div className="text-[10px] font-tech uppercase tracking-widest text-success font-bold mb-1">
                      {hub.breadcrumb}
                    </div>
                    <div className="font-display text-sm uppercase tracking-tight text-foreground">
                      {hub.shortTitle}
                    </div>
                  </Link>
                ))}
              </div>
              <div className="mt-4 grid sm:grid-cols-2 gap-4">
                <Link
                  to="/free-fire-stylish-name-generator"
                  className="bg-surface border border-border hover:border-success/50 rounded-2xl p-4 transition-colors flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] font-tech uppercase tracking-widest text-t-muted font-bold mb-0.5">
                      Free Utility Tool
                    </div>
                    <div className="font-display text-sm uppercase tracking-tight text-foreground">
                      Free Fire Stylish Name Generator
                    </div>
                  </div>
                  <span className="text-xs font-tech font-bold uppercase text-success">Open &rarr;</span>
                </Link>
                <Link
                  to="/free-fire-sensitivity-calculator"
                  className="bg-surface border border-border hover:border-success/50 rounded-2xl p-4 transition-colors flex items-center justify-between"
                >
                  <div>
                    <div className="text-[10px] font-tech uppercase tracking-widest text-t-muted font-bold mb-0.5">
                      0–200 Scale
                    </div>
                    <div className="font-display text-sm uppercase tracking-tight text-foreground">
                      Free Fire Headshot Sensitivity Calculator
                    </div>
                  </div>
                  <span className="text-xs font-tech font-bold uppercase text-success">Open &rarr;</span>
                </Link>
              </div>
            </section>
            <div style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 800px' }}>
              <OnPageContent />
            </div>
            <div style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 1200px' }}>
              <AuthorityHub />
            </div>
            <LatestBlogPosts />
          </>
        ) : (
          <Suspense
            fallback={
              <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
              </div>
            }
          >
            {currentView === "code-detail" && selectedCode ? (
              <CodeDetailView code={selectedCode} setView={handleSetView} lastSyncTime={Date.now()} />
            ) : (
              <ContentView
                currentView={currentView}
                setView={handleSetView}
                selectedArticleId={null}
                setSelectedArticleId={() => {}}
              />
            )}
          </Suspense>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Index;
