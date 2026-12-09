import { handleSsrPage } from "../cf/ssr";
import type { PagesContext } from "./types";

export function onRequestGet(context: PagesContext): Promise<Response> {
  return handleSsrPage(context, {
    path: "/free-fire-diamond-redeem-code-today",
    titlePrefix: "Free Fire Diamond Redeem Code Today",
    titleSuffix: "Free Diamonds & Vouchers",
    description: (shortDate) =>
      `Free Fire Diamond Redeem Code Today (${shortDate}) - verified FF diamond codes and Diamond Royale vouchers checked hourly. Safe, no login generators.`,
    h1Html: 'FREE FIRE DIAMOND<br /><span class="accent">REDEEM CODE TODAY</span>',
    categoryFilter: "Diamond",
    schemaName: "Free Fire Diamond Redeem Code Today",
  });
}
