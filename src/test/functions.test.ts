import { describe, it, expect, vi, afterEach } from "vitest";
import { onRequestGet as sitemapOnRequestGet } from "../../functions/sitemap.xml";
import type { PagesContext } from "../../functions/types";

function makeContext(assetResponse: Response): PagesContext {
  return {
    request: new Request("https://freefireredeemcodetoday.com/sitemap.xml"),
    env: {
      ASSETS: {
        fetch: vi.fn().mockResolvedValue(assetResponse),
      },
    },
    params: {},
    waitUntil: vi.fn(),
    next: vi.fn(),
  };
}

describe("Cloudflare Pages sitemap.xml function", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the live upstream XML sitemap when upstream succeeds", async () => {
    const liveXml = '<?xml version="1.0" encoding="UTF-8"?><urlset><url><loc>https://freefireredeemcodetoday.com/</loc></url></urlset>';
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(liveXml, { status: 200 })));

    const fallback = new Response("<fallback />", { status: 200 });
    const ctx = makeContext(fallback);
    const res = await sitemapOnRequestGet(ctx);

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("application/xml");
    expect(await res.text()).toBe(liveXml);
    expect(ctx.env.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("falls back to static ASSETS sitemap.xml when upstream fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    const fallback = new Response("<urlset>fallback</urlset>", { status: 200 });
    const ctx = makeContext(fallback);
    const res = await sitemapOnRequestGet(ctx);

    expect(ctx.env.ASSETS.fetch).toHaveBeenCalledTimes(1);
    expect(await res.text()).toBe("<urlset>fallback</urlset>");
  });
});
