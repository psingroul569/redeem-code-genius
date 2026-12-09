import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SITE_URL = "https://freefireredeemcodetoday.com";

function targetPageForRegion(region: string): string {
  if (region.toUpperCase() === "INDIA") return `${SITE_URL}/free-fire-redeem-code-today-india`;
  return `${SITE_URL}/`;
}

/**
 * Optional off-page drop broadcaster called when genuinely new Free Fire
 * redeem codes are published. Sends to configured Telegram / Discord / social
 * webhooks and silently skips unconfigured channels.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const { region = "GLOBAL", code, reward, category } = await req.json();
    if (!code) {
      return new Response(JSON.stringify({ error: "code required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const landingUrl = targetPageForRegion(String(region));
    const rewardLabel = reward ? String(reward) : "Free Fire Reward";
    const catLabel = category ? ` [${category}]` : "";
    const textMessage =
      `🔥 New Free Fire Redeem Code (${String(region).toUpperCase()})${catLabel}\n\n` +
      `Code: ${String(code)}\n` +
      `Reward: ${rewardLabel}\n\n` +
      `Claim fast before cap fills:\n${landingUrl}\n\n` +
      `#FreeFire #FreeFireRedeemCodeToday`;

    const sent: string[] = [];
    const skipped: string[] = [];

    const tgToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    const tgChatId = Deno.env.get("TELEGRAM_CHAT_ID");
    if (tgToken && tgChatId) {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: tgChatId, text: textMessage, disable_web_page_preview: false }),
      });
      if (res.ok) sent.push("telegram");
      else skipped.push(`telegram:${res.status}`);
    } else {
      skipped.push("telegram:unconfigured");
    }

    const discordWebhook = Deno.env.get("DISCORD_WEBHOOK_URL");
    if (discordWebhook) {
      const res = await fetch(discordWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: textMessage }),
      });
      if (res.ok) sent.push("discord");
      else skipped.push(`discord:${res.status}`);
    } else {
      skipped.push("discord:unconfigured");
    }

    const socialWebhook = Deno.env.get("SOCIAL_WEBHOOK_URL");
    if (socialWebhook) {
      const res = await fetch(socialWebhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region, code, reward: rewardLabel, category, url: landingUrl, text: textMessage }),
      });
      if (res.ok) sent.push("social_webhook");
      else skipped.push(`social_webhook:${res.status}`);
    } else {
      skipped.push("social_webhook:unconfigured");
    }

    return new Response(JSON.stringify({ sent, skipped }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "unknown_error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
