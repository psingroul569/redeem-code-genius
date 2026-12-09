import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/ff/Header";
import { Footer } from "@/components/ff/Footer";
import { Breadcrumbs } from "@/components/ff/Breadcrumbs";
import { useTheme } from "@/hooks/useTheme";
import { useSEO } from "@/hooks/useSEO";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_URL } from "@/constants";
import {
  calculateSensitivity,
  DeviceRamTier,
  PlaystyleTier,
  ScreenSizeTier,
} from "@/lib/ffTools";
import { Crosshair, Copy, Check, ArrowRight } from "lucide-react";

const RAM_OPTIONS: Array<{ id: DeviceRamTier; label: string }> = [
  { id: "low", label: "2GB – 3GB RAM" },
  { id: "mid", label: "4GB – 6GB RAM" },
  { id: "high", label: "8GB+ RAM" },
  { id: "ios", label: "iPhone / iPad" },
];

const SCREEN_OPTIONS: Array<{ id: ScreenSizeTier; label: string }> = [
  { id: "compact", label: 'Compact (< 6.1")' },
  { id: "standard", label: 'Standard (6.1" – 6.6")' },
  { id: "large", label: 'Large (> 6.6" / Tablet)' },
];

const STYLE_OPTIONS: Array<{ id: PlaystyleTier; label: string }> = [
  { id: "one-tap", label: "One-Tap Headshot" },
  { id: "smg-rush", label: "SMG Drag Rusher" },
  { id: "balanced", label: "Balanced BR / CS" },
  { id: "sniper", label: "AWM / Sniper" },
];

const FAQS = [
  {
    q: "Why does this Free Fire sensitivity calculator go up to 200?",
    a: "Following the Free Fire OB44+ sensitivity overhaul, Garena doubled the maximum sensitivity slider from 100 to 200 across General, Red Dot, 2x, 4x, Sniper, and Free Look.",
  },
  {
    q: "Which General sensitivity is best for one-tap headshots?",
    a: "Most Android players get the cleanest upward drag between 165 and 195 depending on screen size and RAM, paired with a 42%–48% fire button size.",
  },
  {
    q: "Should I change my phone DPI too?",
    a: "Only raise DPI in small steps (20–40 at a time) inside Developer Options if your 60Hz display feels sluggish. High-refresh phones (90Hz/120Hz) usually perform well with the 0–200 in-game sliders alone.",
  },
];

const SensitivityCalculator: React.FC = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();

  const [ram, setRam] = useState<DeviceRamTier>("mid");
  const [screen, setScreen] = useState<ScreenSizeTier>("standard");
  const [playstyle, setPlaystyle] = useState<PlaystyleTier>("one-tap");
  const [copied, setCopied] = useState(false);

  useSEO({
    title: "Free Fire Headshot Sensitivity Calculator (OB46 / 0–200 Scale)",
    description:
      "Calculate the best Free Fire & FF MAX headshot sensitivity (0–200 scale) by device RAM, screen size, and playstyle. Includes fire button size & DPI tips.",
    path: "/free-fire-sensitivity-calculator",
  });

  const result = useMemo(
    () => calculateSensitivity({ ram, screen, playstyle }),
    [ram, screen, playstyle],
  );

  const sliders = [
    { label: "General", value: result.general },
    { label: "Red Dot", value: result.redDot },
    { label: "2x Scope", value: result.scope2x },
    { label: "4x Scope", value: result.scope4x },
    { label: "Sniper Scope", value: result.sniperScope },
    { label: "Free Look", value: result.freeLook },
  ];

  const handleCopyAll = async () => {
    const summary = [
      `Free Fire Sensitivity (${ram.toUpperCase()} / ${playstyle}):`,
      ...sliders.map((s) => `- ${s.label}: ${s.value}`),
      `- Fire Button Size: ${result.fireButtonPercent}%`,
      `- DPI Note: ${result.recommendedDpi}`,
      `From: ${DEFAULT_URL}/free-fire-sensitivity-calculator`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      toast({ title: "Sensitivity copied!" });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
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
            name: "Sensitivity Calculator",
            item: `${DEFAULT_URL}/free-fire-sensitivity-calculator`,
          },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Free Fire Headshot Sensitivity Calculator",
        url: `${DEFAULT_URL}/free-fire-sensitivity-calculator`,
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
            { label: "Sensitivity Calculator", active: true },
          ]}
        />

        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 border border-success/20 text-success text-[10px] font-tech font-bold uppercase tracking-widest mb-4">
            <Crosshair size={12} /> Updated 0–200 Scale
          </div>
          <h1 className="font-display text-3xl md:text-5xl text-foreground uppercase italic tracking-tight mb-4">
            Free Fire <span className="text-success">Sensitivity</span> Calculator
          </h1>
          <p className="text-sm md:text-base text-t-body leading-relaxed">
            Pick your device RAM, screen size, and combat playstyle to generate calibrated 0–200 headshot sensitivity settings for Free Fire &amp; Free Fire MAX. Need skins or vouchers? Grab today&apos;s{" "}
            <Link to="/" className="text-success font-bold underline hover:no-underline">
              Free Fire redeem code today
            </Link>
            .
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 mb-12">
          <div className="lg:col-span-5 bg-card border border-border rounded-3xl p-6 space-y-6">
            <div>
              <div className="text-[10px] font-tech font-bold uppercase tracking-widest text-t-muted mb-2.5">
                1. Device RAM / Platform
              </div>
              <div className="grid grid-cols-2 gap-2">
                {RAM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRam(opt.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-tech font-bold uppercase tracking-wider border transition-all ${
                      ram === opt.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-surface border-border text-t-muted hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-tech font-bold uppercase tracking-widest text-t-muted mb-2.5">
                2. Screen Size
              </div>
              <div className="grid gap-2">
                {SCREEN_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScreen(opt.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-tech font-bold uppercase tracking-wider border text-left transition-all ${
                      screen === opt.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-surface border-border text-t-muted hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-tech font-bold uppercase tracking-widest text-t-muted mb-2.5">
                3. Primary Playstyle
              </div>
              <div className="grid grid-cols-2 gap-2">
                {STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlaystyle(opt.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-tech font-bold uppercase tracking-wider border transition-all ${
                      playstyle === opt.id
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-surface border-border text-t-muted hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-card border border-border rounded-3xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl uppercase italic tracking-tight">Recommended Settings</h2>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="px-4 py-2 rounded-xl bg-success text-primary-foreground text-xs font-tech font-bold uppercase tracking-widest inline-flex items-center gap-1.5"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy All"}
                </button>
              </div>

              <div className="space-y-4 mb-6">
                {sliders.map((s) => (
                  <div key={s.label}>
                    <div className="flex justify-between text-xs font-tech uppercase tracking-wider mb-1">
                      <span className="text-t-body font-bold">{s.label}</span>
                      <span className="font-mono font-black text-success">{s.value} / 200</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-surface border border-border overflow-hidden">
                      <div
                        className="h-full bg-success transition-all duration-300"
                        style={{ width: `${(s.value / 200) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-border">
              <div className="bg-surface border border-border rounded-2xl p-4">
                <div className="text-[10px] font-tech uppercase tracking-widest text-t-muted mb-1">
                  Fire Button Size
                </div>
                <div className="font-display text-2xl text-foreground">{result.fireButtonPercent}%</div>
              </div>
              <div className="bg-surface border border-border rounded-2xl p-4">
                <div className="text-[10px] font-tech uppercase tracking-widest text-t-muted mb-1">
                  Display / DPI Note
                </div>
                <div className="text-xs text-foreground font-semibold">{result.recommendedDpi}</div>
              </div>
              <div className="sm:col-span-2 bg-success-bg border border-success-border rounded-2xl p-4 text-xs text-t-body leading-relaxed">
                <strong className="text-success uppercase font-tech tracking-wider">Pro Tip:</strong> {result.tip}
              </div>
            </div>
          </div>
        </div>

        <section className="mb-12">
          <h2 className="text-2xl font-display uppercase italic tracking-tight text-foreground mb-4">
            Sensitivity FAQ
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
            to="/free-fire-max-redeem-code-today"
            className="p-4 rounded-2xl bg-card border border-border hover:border-success/50 flex items-center justify-between"
          >
            <span className="font-display text-sm uppercase">Free Fire MAX Codes</span>
            <ArrowRight size={16} className="text-success shrink-0" />
          </Link>
          <Link
            to="/free-fire-stylish-name-generator"
            className="p-4 rounded-2xl bg-card border border-border hover:border-success/50 flex items-center justify-between"
          >
            <span className="font-display text-sm uppercase">Stylish Name Generator</span>
            <ArrowRight size={16} className="text-success shrink-0" />
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default SensitivityCalculator;
