import type { PagesContext } from "./types";

const SUPABASE_SITEMAP_URL = "https://svgbxhbjgyjwoloxzkbz.supabase.co/functions/v1/sitemap";

/**
 * Proxies /sitemap.xml to the live Supabase sitemap edge function so crawlers
 * receive dynamic hourly lastmod timestamps and published blog URLs, with a
 * static asset fallback if the upstream call fails.
 */
export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const upstream = await fetch(SUPABASE_SITEMAP_URL, {
      signal: controller.signal,
      headers: { Accept: "application/xml, text/xml" },
    });
    clearTimeout(timeout);

    if (upstream.ok) {
      const xml = await upstream.text();
      if (xml.includes("<urlset")) {
        return new Response(xml, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=900, s-maxage=1800",
          },
        });
      }
    }
  } catch (err) {
    console.error("Dynamic sitemap fetch failed, serving static fallback:", err);
  }

  return context.env.ASSETS.fetch(context.request);
}
