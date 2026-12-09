import { handleSsrPage } from "../cf/ssr";
import type { PagesContext } from "./types";

export function onRequestGet(context: PagesContext): Promise<Response> {
  return handleSsrPage(context, {
    path: "/free-fire-max-redeem-code-today",
    titlePrefix: "Free Fire MAX Redeem Code Today",
    titleSuffix: "Working FF MAX Codes",
    description: (shortDate) =>
      `Free Fire MAX Redeem Code Today (${shortDate}) - latest working 12-character FF MAX codes for bundles, gun skins, gloo walls, and vouchers.`,
    h1Html: 'FREE FIRE MAX REDEEM<br /><span class="accent">CODE TODAY</span>',
    schemaName: "Free Fire MAX Redeem Code Today",
  });
}
