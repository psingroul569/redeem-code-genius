import { handleSsrPage } from "../cf/ssr";
import type { PagesContext } from "./types";

export function onRequestGet(context: PagesContext): Promise<Response> {
  return handleSsrPage(context, {
    path: "/",
    titlePrefix: "Free Fire Redeem Code Today",
    titleSuffix: "Latest Working Codes",
    description: (shortDate) =>
      `Free Fire Redeem Code Today (${shortDate}): unofficial fan list of the latest FF redeem codes for diamonds, skins and bundles, checked hourly. Not affiliated with Garena.`,
    h1Html: 'FREE FIRE REDEEM<br /><span class="accent">CODE TODAY</span>',
    schemaName: "Free Fire Redeem Codes Today",
  });
}
