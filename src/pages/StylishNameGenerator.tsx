import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/ff/Header";
import { Footer } from "@/components/ff/Footer";
import { Breadcrumbs } from "@/components/ff/Breadcrumbs";
import { useTheme } from "@/hooks/useTheme";
import { useSEO } from "@/hooks/useSEO";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_URL } from "@/constants";
import { generateStylishNames, NameStyleCategory, QUICK_FF_SYMBOLS } from "@/lib/ffTools";
import { Copy, Check, Sparkles, ArrowRight, RotateCcw } from "lucide-react";

const CATEGORIES: Array<"All" | NameStyleCategory> = ["All", "Pro / Clan", "Gothic / Dark", "Minimal", "Symbols"];

const PRESET_NAMES = ["RAISTAR", "WHITE444", "BADGE99", "FALCON", "SHADOW", "NOBRU"];

const FAQS = [
  {
    q: "How do I change my name in Free Fire using a stylish name?",
    a: "Copy any generated nickname above, open Free Fire → tap your profile banner → tap the edit icon next to your nickname → paste the stylized text and confirm using a Name Change Card or 390 diamonds.",
  },
  {
    q: "Why does Free Fire reject some special symbols?",
    a: "Free Fire enforces a 12-character limit on some regional shards and blocks unsupported emoji glyphs. All symbols generated here (such as ꧁, ༺, 么, ツ, ★, 亗) use standard Unicode characters accepted in Free Fire and Free Fire MAX.",
  },
  {
    q: "Can I get a free Name Change Card from redeem codes?",
    a: "Occasionally Garena releases utility item codes or guild-shop discounts for Name Change Cards. Check our daily Free Fire redeem code today list to see active utility drops.",
  },
];

const StylishNameGenerator: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [nameInput, setNameInput] = useState("FALCON");
  const [activeCat, setActiveCat] = useState<"All" | NameStyleCategory>("All");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useSEO({
    title: "Free Fire Stylish Name Generator (2026) - Pro Symbols & Guild Fonts",
    description:
      "Create stylish Free Fire & FF MAX nicknames with pro clan symbols (꧁༺ ༻꧂, 么, ツ, 亗) and Unicode fonts. 1-click copy for Free Fire profile & guild names.",
    path: "/free-fire-stylish-name-generator",
  });

  const generated = useMemo(() => generateStylishNames(nameInput), [nameInput]);
  const visible = useMemo(
    () => (activeCat === "All" ? generated : generated.filter((g) => g.category === activeCat)),
    [generated, activeCat],
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast({ title: "Nickname copied!", description: text });
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast({ title: "Copy failed", description: "Select the text manually to copy.", variant: "destructive" });
    }
  };

  const jsonLd = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${DEFAULT_URL}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "FF Stylish Name Generator",
            item: `${DEFAULT_URL}/free-fire-stylish-name-generator`,
          },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Free Fire Stylish Name Generator",
        url: `${DEFAULT_URL}/free-fire-stylish-name-generator`,
        applicationCategory: "GameApplication",
        operatingSystem: "Web",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
    [],
  );

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header currentView="guides" setView={() => navigate("/")} theme={theme} onToggleTheme={toggleTheme} />

      <main className="max-w-6xl mx-auto px-4 md:px-8 py-8">
        <Breadcrumbs
          paths={[
            { label: "Home", onClick: () => navigate("/") },
            { label: "Stylish Name Generator", active: true },
          ]}
        />

        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 border border-success/20 text-success text-[10px] font-tech font-bold uppercase tracking-widest mb-4">
            <Sparkles size={12} /> Free Fire &amp; FF MAX Tool
          </div>
          <h1 className="font-display text-3xl md:text-5xl text-foreground uppercase italic tracking-tight mb-4">
            Free Fire <span className="text-success">Stylish Name</span> Generator
          </h1>
          <p className="text-sm md:text-base text-t-body leading-relaxed">
            Type your player name below to generate esports clan tags, gothic fonts, and verified Unicode symbols ready to paste into Free Fire. Looking for free rewards too? Grab today&apos;s{" "}
            <Link to="/" className="text-success font-bold underline hover:no-underline">
              Free Fire redeem code today
            </Link>
            .
          </p>
        </div>

        <div className="bg-card border border-border rounded-3xl p-5 md:p-8 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-3 mb-4">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={18}
              placeholder="Enter your FF nickname (e.g. FALCON)"
              aria-label="Enter Free Fire name"
              className="flex-1 bg-surface border border-border rounded-2xl px-4 py-3.5 text-base font-bold text-foreground placeholder:text-t-muted focus:border-success outline-none"
            />
            <button
              type="button"
              onClick={() => setNameInput("FALCON")}
              className="px-4 py-3 rounded-2xl bg-surface border border-border text-xs font-tech font-bold uppercase tracking-widest text-t-muted hover:text-foreground inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="text-[10px] font-tech uppercase tracking-widest text-t-muted mr-1">Presets:</span>
            {PRESET_NAMES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setNameInput(preset)}
                className="px-2.5 py-1 rounded-lg bg-muted text-xs font-mono text-foreground hover:bg-success/15 transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-border">
            <span className="text-[10px] font-tech uppercase tracking-widest text-t-muted mr-1">Add Symbol:</span>
            {QUICK_FF_SYMBOLS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setNameInput((prev) => `${prev}${sym}`.slice(0, 18))}
                className="px-2.5 py-1 rounded-lg bg-surface border border-border text-sm hover:border-success/50 transition-colors"
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`px-4 py-2 rounded-xl text-[10px] font-tech font-bold uppercase tracking-widest whitespace-nowrap transition-all ${
                activeCat === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface border border-border text-t-muted hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
          {visible.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-success/40 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-tech uppercase tracking-widest text-t-muted mb-1">
                    {item.category} &middot; {item.label}
                  </div>
                  <div className="text-base font-bold text-foreground truncate">{item.text}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.text)}
                  aria-label={`Copy ${item.label}`}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-tech font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-all ${
                    isCopied
                      ? "bg-success text-primary-foreground"
                      : "bg-surface border border-border text-foreground hover:border-success"
                  }`}
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  {isCopied ? "Copied" : "Copy"}
                </button>
              </div>
            );
          })}
        </div>

        <section className="mb-12">
          <h2 className="text-2xl font-display uppercase italic tracking-tight text-foreground mb-4">
            Stylish Name FAQ
          </h2>
          <div className="space-y-3">
            {FAQS.map((f) => (
              <div key={f.q} className="bg-card border border-border rounded-2xl p-5">
                <h3 className="font-tech font-bold text-sm text-foreground mb-1.5">{f.q}</h3>
                <p className="text-sm text-t-body leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid sm:grid-cols-3 gap-4">
          <Link
            to="/"
            className="p-4 rounded-2xl bg-card border border-border hover:border-success/50 flex items-center justify-between"
          >
            <span className="font-display text-sm uppercase">Free Fire Redeem Code Today</span>
            <ArrowRight size={16} className="text-success shrink-0" />
          </Link>
          <Link
            to="/free-fire-sensitivity-calculator"
            className="p-4 rounded-2xl bg-card border border-border hover:border-success/50 flex items-center justify-between"
          >
            <span className="font-display text-sm uppercase">Headshot Sensitivity Tool</span>
            <ArrowRight size={16} className="text-success shrink-0" />
          </Link>
          <Link
            to="/ff-guides"
            className="p-4 rounded-2xl bg-card border border-border hover:border-success/50 flex items-center justify-between"
          >
            <span className="font-display text-sm uppercase">FF Skins &amp; Guides</span>
            <ArrowRight size={16} className="text-success shrink-0" />
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default StylishNameGenerator;
