import React, { useCallback, useEffect, useMemo, useState, Suspense, lazy } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/ff/Header";
import { Footer } from "@/components/ff/Footer";
import { Breadcrumbs } from "@/components/ff/Breadcrumbs";
import { CodeCard } from "@/components/ff/CodeCard";
import { NotifyMeButton } from "@/components/ff/NotifyMeButton";
import { useTheme } from "@/hooks/useTheme";
import { useSEO } from "@/hooks/useSEO";
import { codesSyncService } from "@/services/codesSyncService";
import { RedeemCode } from "@/types";
import { DEFAULT_URL, LEAD_AUTHOR, SITE_NAME } from "@/constants";
import { TOPIC_PAGES, TOPIC_PAGE_LIST, TopicPageKey } from "@/data/topicPages";
import { formatRelativeTime } from "@/lib/time";
import { ChevronDown, ChevronUp, ArrowRight } from "lucide-react";

const CodeDetailView = lazy(() =>
  import("@/components/ff/CodeDetailView").then((m) => ({ default: m.CodeDetailView })),
);

const REGIONS = ["GLOBAL", "INDIA", "BRAZIL", "INDONESIA", "EUROPE"];
const CATEGORIES = ["All", "Diamond", "Skin", "Bundle", "Voucher", "Pet"];

interface TopicCodesPageProps {
  topicKey: TopicPageKey;
}

interface SsrPayload {
  region?: string;
  syncedAt?: string | null;
  codes?: Array<{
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
  }>;
}

function readTopicSsrCodes(region: string): { codes: RedeemCode[]; syncedAt: string | null } | null {
  try {
    const el = document.getElementById("ff-ssr-codes");
    if (!el?.textContent) return null;
    const parsed = JSON.parse(el.textContent) as SsrPayload;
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
}

const TopicCodesPage: React.FC<TopicCodesPageProps> = ({ topicKey }) => {
  const config = TOPIC_PAGES[topicKey];
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [activeRegion, setActiveRegion] = useState<string>(config.defaultRegion);
  const [activeCategory, setActiveCategory] = useState<string>(config.defaultCategory);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState<RedeemCode | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const initialSsr = useMemo(() => readTopicSsrCodes(config.defaultRegion), [config.defaultRegion]);
  const [codes, setCodes] = useState<RedeemCode[]>(initialSsr?.codes ?? []);
  const [loading, setLoading] = useState<boolean>(!initialSsr?.codes?.length);
  const [lastSyncTime, setLastSyncTime] = useState<string>(
    initialSsr?.syncedAt ? new Date(initialSsr.syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "CHECKING",
  );
  const [lastSyncIso, setLastSyncIso] = useState<string | null>(initialSsr?.syncedAt ?? null);

  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  const dateUpper = dateLabel.toUpperCase();

  useSEO({
    title: `${config.titlePrefix} (${dateLabel}) - ${config.titleSuffix}`,
    description: config.descriptionTemplate(dateLabel),
    path: config.path,
  });

  useEffect(() => {
    document.getElementById("ssr-schema")?.remove();
  }, [topicKey]);

  const loadRegion = useCallback(async (region: string) => {
    setLoading(true);
    try {
      const { codes: fetched, syncedAt } = await codesSyncService.getCodesByRegion(region);
      setCodes(fetched);
      if (syncedAt) {
        setLastSyncIso(syncedAt);
        setLastSyncTime(new Date(syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      } else {
        const time = await codesSyncService.getLastSyncTime(region);
        setLastSyncTime(time);
      }
    } catch {
      // Keep any SSR/existing codes on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setActiveRegion(config.defaultRegion);
    setActiveCategory(config.defaultCategory);
    setSelectedCode(null);
    setSearchQuery("");
  }, [config.defaultRegion, config.defaultCategory]);

  useEffect(() => {
    loadRegion(activeRegion);
  }, [activeRegion, loadRegion]);

  const filteredCodes = useMemo(() => {
    return codes.filter((c) => {
      if (activeCategory !== "All" && c.category !== activeCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        if (!`${c.code} ${c.reward} ${c.description || ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [codes, activeCategory, searchQuery]);

  const jsonLd = useMemo(() => {
    const dateModified = lastSyncIso ? new Date(lastSyncIso).toISOString() : new Date().toISOString();
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${DEFAULT_URL}/` },
        { "@type": "ListItem", position: 2, name: config.breadcrumb, item: `${DEFAULT_URL}${config.path}` },
      ],
    };
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: config.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    };
    const itemListSchema = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${config.shortTitle} (${dateLabel})`,
      numberOfItems: codes.slice(0, 20).length,
      itemListElement: codes.slice(0, 20).map((c, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: c.code,
        description: `${c.reward} (${c.server} region) - status: ${c.status}.`,
      })),
    };
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: `${config.titlePrefix} (${dateLabel})`,
      url: `${DEFAULT_URL}${config.path}`,
      datePublished: "2023-01-01T00:00:00Z",
      dateModified,
      author: { "@type": "Person", name: LEAD_AUTHOR.name, url: `${DEFAULT_URL}/about-us` },
      publisher: { "@type": "Organization", name: SITE_NAME, url: `${DEFAULT_URL}/` },
    };
    return [breadcrumbSchema, faqSchema, itemListSchema, articleSchema];
  }, [codes, config, dateLabel, lastSyncIso]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-success selection:text-primary-foreground">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Header
        currentView={selectedCode ? "code-detail" : "home"}
        setView={(view) => {
          if (view === "home") {
            if (selectedCode) setSelectedCode(null);
            else navigate("/");
          } else {
            navigate("/");
          }
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="w-full">
        {selectedCode ? (
          <Suspense
            fallback={
              <div className="flex items-center justify-center min-h-[50vh]">
                <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
              </div>
            }
          >
            <CodeDetailView
              code={selectedCode}
              setView={() => setSelectedCode(null)}
              lastSyncTime={Date.now()}
            />
          </Suspense>
        ) : (
          <>
            <section className="max-w-7xl mx-auto px-4 md:px-8 pt-8 pb-4">
              <Breadcrumbs
                paths={[
                  { label: "Home", onClick: () => navigate("/") },
                  { label: config.breadcrumb, active: true },
                ]}
              />

              <div className="text-center max-w-4xl mx-auto">
                <h1 className="font-display text-[clamp(2.2rem,8vw,4.75rem)] text-foreground uppercase tracking-tighter leading-[0.9] text-glow mb-4">
                  {config.h1Lead} <br />
                  <span className="text-success italic">{config.h1Accent}</span>
                </h1>
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-tech uppercase tracking-widest text-t-muted">
                  <span className="text-lg font-display text-secondary date-glow">{dateUpper}</span>
                  <span>&middot;</span>
                  <span>Server: <strong className="text-foreground">{activeRegion}</strong></span>
                  <span>&middot;</span>
                  <span>Updated: <strong className="text-foreground font-mono">{lastSyncTime}</strong></span>
                </div>
              </div>

              <div className="mt-8 space-y-3 max-w-4xl mx-auto">
                {config.introParagraphs.map((para, idx) => (
                  <p key={idx} className="text-center text-sm md:text-base text-t-body leading-relaxed">
                    {para}
                  </p>
                ))}
                <p className="text-center text-xs text-t-muted">
                  Looking for every server? Browse the main{" "}
                  <Link to="/" className="text-success font-bold underline hover:no-underline">
                    Free Fire redeem code today
                  </Link>{" "}
                  hub. Codes are redeemed only at{" "}
                  <a
                    href="https://reward.ff.garena.com"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="underline"
                  >
                    reward.ff.garena.com
                  </a>
                  .
                </p>
              </div>
            </section>

            <section id="codes" className="max-w-7xl mx-auto px-4 md:px-8 py-8">
              <div className="flex flex-col gap-4 mb-8">
                {!config.lockRegion && (
                  <div className="flex w-full md:w-fit bg-surface p-1 rounded-2xl border border-border overflow-x-auto no-scrollbar">
                    {REGIONS.map((region) => (
                      <button
                        key={region}
                        onClick={() => setActiveRegion(region)}
                        className={`px-5 py-2.5 rounded-xl text-[11px] font-tech font-bold uppercase tracking-[0.15em] transition-all whitespace-nowrap ${
                          activeRegion === region ? "bg-primary text-primary-foreground" : "text-t-muted hover:text-foreground"
                        }`}
                      >
                        {region}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                  <div className="relative flex-1 md:max-w-xs">
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by reward or code..."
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
                        className={`px-4 py-2 rounded-xl text-[10px] font-tech font-bold uppercase tracking-widest whitespace-nowrap transition-all ${
                          activeCategory === cat
                            ? "bg-primary text-primary-foreground"
                            : "bg-surface border border-border text-t-muted hover:text-foreground"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                  <NotifyMeButton region={activeRegion} />
                </div>
              </div>

              {loading && codes.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 animate-pulse opacity-60">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-52 rounded-2xl bg-surface border border-border" />
                  ))}
                </div>
              ) : filteredCodes.length === 0 ? (
                <div className="text-center py-16 px-4 bg-card border border-border rounded-2xl">
                  <p className="text-sm text-t-body mb-4">
                    No active {activeCategory === "All" ? "" : `${activeCategory} `}codes matched on {activeRegion} right now.
                  </p>
                  {activeCategory !== "All" && (
                    <button
                      onClick={() => setActiveCategory("All")}
                      className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-tech font-bold uppercase tracking-widest"
                    >
                      Show All {activeRegion} Rewards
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
                        window.scrollTo(0, 0);
                      }}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="max-w-7xl mx-auto px-4 md:px-8 py-10">
              <h2 className="text-2xl md:text-3xl font-display text-foreground uppercase italic tracking-tight mb-6">
                {config.sectionHeading}
              </h2>
              <div className="grid md:grid-cols-3 gap-5">
                {config.highlights.map((item) => (
                  <div key={item.title} className="bg-card border border-border rounded-2xl p-6">
                    <h3 className="font-display text-base uppercase tracking-tight text-foreground mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-t-body leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="max-w-7xl mx-auto px-4 md:px-8 py-8">
              <h2 className="text-2xl md:text-3xl font-display text-foreground uppercase italic tracking-tight mb-5">
                Frequently Asked Questions
              </h2>
              <div className="space-y-3">
                {config.faqs.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={faq.q} className="border border-border rounded-xl overflow-hidden">
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between px-5 py-4 text-left bg-card hover:bg-muted/50 transition-colors"
                      >
                        <span className="font-tech text-sm font-bold text-foreground pr-4">{faq.q}</span>
                        {isOpen ? (
                          <ChevronUp size={16} className="text-success shrink-0" />
                        ) : (
                          <ChevronDown size={16} className="text-t-muted shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="px-5 py-4 bg-muted/30 border-t border-border">
                          <p className="text-sm text-t-body leading-relaxed">{faq.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="max-w-7xl mx-auto px-4 md:px-8 py-10">
              <h2 className="text-lg font-display uppercase tracking-tight text-foreground mb-4">
                More Free Fire Code Hubs
              </h2>
              <div className="grid sm:grid-cols-3 gap-4">
                <Link
                  to="/"
                  className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border hover:border-success/50 transition-colors"
                >
                  <div>
                    <div className="font-display text-sm uppercase text-foreground">All Free Fire Redeem Codes</div>
                    <div className="text-xs text-t-muted mt-0.5">All regions &amp; hourly tracker</div>
                  </div>
                  <ArrowRight size={16} className="text-success shrink-0" />
                </Link>
                {TOPIC_PAGE_LIST.filter((p) => p.key !== topicKey).map((peer) => (
                  <Link
                    key={peer.key}
                    to={peer.path}
                    className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border hover:border-success/50 transition-colors"
                  >
                    <div>
                      <div className="font-display text-sm uppercase text-foreground">{peer.shortTitle}</div>
                      <div className="text-xs text-t-muted mt-0.5">{peer.breadcrumb}</div>
                    </div>
                    <ArrowRight size={16} className="text-success shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default TopicCodesPage;
