import { handleSsrPage } from "../cf/ssr";
import type { PagesContext } from "./types";

export function onRequestGet(context: PagesContext): Promise<Response> {
  return handleSsrPage(context, {
    path: "/free-fire-redeem-code-today-india",
    titlePrefix: "Free Fire Redeem Code Today India",
    titleSuffix: "IND Server Working Codes",
    description: (shortDate) =>
      `Free Fire Redeem Code Today India (${shortDate}) - verified IND server codes for diamonds, gun skins, and bundles on reward.ff.garena.com. Checked hourly.`,
    h1Html: 'FREE FIRE REDEEM CODE<br /><span class="accent">TODAY INDIA</span>',
    fixedRegion: "INDIA",
    schemaName: "Free Fire Redeem Code Today India",
  });
}
