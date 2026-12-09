import { createHtmlRewriter, type PagesContext } from "../functions/types";

const PUBLIC_CODES_ENDPOINT = "https://svgbxhbjgyjwoloxzkbz.supabase.co/functions/v1/public-codes";
const SITE_URL = "https://freefireredeemcodetoday.com";
const CACHE_TTL_SECONDS = 300;

export interface PublicCodeRow {
  id?: string;
  code: string;
  reward: string;
  category?: string | null;
  slug: string;
  status?: string | null;
  probability?: number | null;
  recent_claims?: number | null;
  likes?: number | null;
  dislikes?: number | null;
  citations?: Array<{ uri: string; title: string }> | null;
  synced_at?: string | null;
}

interface PublicCodesResponse {
  region?: string;
  hourKey?: string | null;
  syncedAt?: string | null;
  codes?: PublicCodeRow[];
}

export interface SsrPageOptions {
  path: string;
  titlePrefix: string;
  titleSuffix: string;
  description: (shortDate: string) => string;
  h1Html: string;
  fixedRegion?: string;
  categoryFilter?: string;
  schemaName: string;
}

const EUROPE_COUNTRIES = new Set([
  "GB", "DE", "FR", "ES", "IT", "NL", "PL", "PT", "SE", "NO", "DK", "FI",
  "BE", "AT", "CH", "IE", "CZ", "RO", "HU", "GR", "UA", "TR", "RU",
]);

function regionFromCountry(country?: string): string {
  const code = (country || "").toUpperCase();
  if (code === "IN" || code === "BD" || code === "NP") return "INDIA";
  if (code === "BR") return "BRAZIL";
  if (code === "ID") return "INDONESIA";
  if (EUROPE_COUNTRIES.has(code)) return "EUROPE";
  return "GLOBAL";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

async function fetchRegionCodes(
  region: string,
  waitUntil: (p: Promise<unknown>) => void,
): Promise<PublicCodesResponse | null> {
  const cacheStorage = (caches as unknown as { default?: Cache }).default;
  const cacheKey = new Request(`https://cache.internal/public-codes?region=${encodeURIComponent(region)}`);

  if (cacheStorage) {
    const cached = await cacheStorage.match(cacheKey);
    if (cached) {
      try {
        return (await cached.json()) as PublicCodesResponse;
      } catch {
        // Ignore corrupt cache entry
      }
    }
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${PUBLIC_CODES_ENDPOINT}?region=${encodeURIComponent(region)}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const payload = (await res.json()) as PublicCodesResponse;

    if (cacheStorage && Array.isArray(payload.codes) && payload.codes.length > 0) {
      const toCache = new Response(JSON.stringify(payload), {
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
        },
      });
      waitUntil(cacheStorage.put(cacheKey, toCache));
    }

    return payload;
  } catch (err) {
    console.error("SSR public-codes fetch failed:", err);
    return null;
  }
}

function renderSsrCodesHtml(codes: PublicCodeRow[], region: string): string {
  const items = codes
    .slice(0, 12)
    .map((item) => {
      const code = escapeHtml(item.code || "");
      const reward = escapeHtml(item.reward || "Free Fire Reward");
      const category = escapeHtml(item.category || "Bundle");
      const status = escapeHtml(item.status || "Working");
      return (
        `<article style="border:1px solid hsl(var(--border));border-radius:16px;padding:16px;background:hsl(var(--surface))">` +
        `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:11px;text-transform:uppercase;letter-spacing:.08em">` +
        `<span>${category} &middot; ${escapeHtml(region)}</span>` +
        `<strong style="color:hsl(var(--success))">${status}</strong>` +
        `</div>` +
        `<div style="font-family:monospace;font-size:1.125rem;font-weight:800;letter-spacing:.08em;margin-bottom:6px">${code}</div>` +
        `<p style="margin:0;font-size:14px">${reward}</p>` +
        `</article>`
      );
    })
    .join("");

  return (
    `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px">` +
    items +
    `</div>`
  );
}

function buildSsrJsonLd(
  codes: PublicCodeRow[],
  region: string,
  syncedAt: string | null,
  options: SsrPageOptions,
  dateLabel: string,
): string {
  const now = new Date();
  const dateModified = syncedAt ? new Date(syncedAt).toISOString() : now.toISOString();
  const visibleCodes = codes.slice(0, 20);
  const pageUrl = `${SITE_URL}${options.path}`;

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${options.schemaName} (${dateLabel})`,
    numberOfItems: visibleCodes.length,
    itemListElement: visibleCodes.map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: c.code,
      description: `${c.reward} (${region} region) - status: ${c.status || "Working"}.`,
    })),
  };

  const liveBlog = {
    "@context": "https://schema.org",
    "@type": "LiveBlogPosting",
    headline: `${options.titlePrefix} (${dateLabel}): ${options.titleSuffix}`,
    description: options.description(dateLabel),
    url: pageUrl,
    coverageStartTime: new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0),
    ).toISOString(),
    datePublished: "2023-01-01T00:00:00Z",
    dateModified,
    liveBlogUpdate: visibleCodes.slice(0, 8).map((c) => ({
      "@type": "BlogPosting",
      headline: `${c.code} - ${c.reward}`,
      articleBody: `Verified ${c.reward} code (${c.code}) for ${region} server. Status: ${c.status || "Working"}.`,
      datePublished: c.synced_at ? new Date(c.synced_at).toISOString() : dateModified,
    })),
  };

  return `<script id="ssr-schema" type="application/ld+json">${safeJsonForScript([itemList, liveBlog])}</script>`;
}

/**
 * Edge-rewrites the SPA shell HTML with route-specific SEO metadata, canonical
 * URL, live codes, and structured data before returning it to crawlers or browsers.
 */
export async function handleSsrPage(context: PagesContext, options: SsrPageOptions): Promise<Response> {
  const indexReq = new Request(new URL("/", context.request.url).toString(), {
    headers: context.request.headers,
  });
  const assetResponse = await context.env.ASSETS.fetch(indexReq);
  const contentType = assetResponse.headers.get("content-type") || "";
  if (!assetResponse.ok || !contentType.includes("text/html")) {
    return assetResponse;
  }

  const region = options.fixedRegion || regionFromCountry(context.request.cf?.country);
  const payload = await fetchRegionCodes(region, (p) => context.waitUntil(p));
  const rawCodes = Array.isArray(payload?.codes) ? payload.codes : [];
  const filtered =
    options.categoryFilter && rawCodes.some((c) => c.category === options.categoryFilter)
      ? rawCodes.filter((c) => c.category === options.categoryFilter)
      : rawCodes;
  const syncedAt = payload?.syncedAt || null;

  const now = new Date();
  const shortDate = now.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
  const titleText = `${options.titlePrefix} (${shortDate}) - ${options.titleSuffix}`;
  const descText = options.description(shortDate);
  const canonicalUrl = `${SITE_URL}${options.path}`;

  let rewriter = createHtmlRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(escapeHtml(titleText));
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", descText);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", canonicalUrl);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", canonicalUrl);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", titleText);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", descText);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", titleText);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", descText);
      },
    })
    .on("#root-skeleton h1", {
      element(el) {
        el.setInnerContent(options.h1Html, { html: true });
      },
    })
    .on("#root-skeleton .date", {
      element(el) {
        el.setInnerContent(escapeHtml(shortDate.toUpperCase()));
      },
    })
    .on("#root-skeleton .sk-node", {
      element(el) {
        el.setInnerContent(`&bull; Active Node: ${escapeHtml(region)}`, { html: true });
      },
    });

  if (rawCodes.length > 0) {
    const codesHtml = renderSsrCodesHtml(filtered, region);
    const ssrJsonScript = `<script id="ff-ssr-codes" type="application/json">${safeJsonForScript({
      region,
      syncedAt,
      codes: rawCodes.slice(0, 24),
    })}</script>`;
    const ssrSchemaScript = buildSsrJsonLd(filtered, region, syncedAt, options, shortDate);

    rewriter = rewriter
      .on("head", {
        element(el) {
          el.append(ssrSchemaScript + ssrJsonScript, { html: true });
        },
      })
      .on("#root-skeleton .sk-codes", {
        element(el) {
          el.setInnerContent(codesHtml, { html: true });
        },
      });
  }

  const transformed = rewriter.transform(assetResponse);
  const headers = new Headers(transformed.headers);
  // HTML is tailored by cf.country; the underlying public-codes JSON is cached per region in caches.default.
  headers.set("Cache-Control", "public, max-age=0, s-maxage=0, must-revalidate");
  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
}
