import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const SELECT_COLUMNS =
  "id,code,reward,category,slug,status,probability,recent_claims,likes,dislikes,citations,synced_at,source";

interface CodeRow {
  id: string;
  code: string;
  reward: string;
  category: string;
  slug: string;
  status: string;
  probability: number;
  recent_claims: number;
  likes: number;
  dislikes: number;
  citations: unknown;
  synced_at: string;
  source?: string;
}

function effectiveStatus(row: CodeRow): "Working" | "Limited" | "Expired" {
  if (row.status === "Expired") return "Expired";
  const likes = row.likes ?? 0;
  const dislikes = row.dislikes ?? 0;
  // Crowd-verified auto-expiry: zero manual admin work needed to pull dead codes.
  if (dislikes >= 6 && dislikes >= likes * 2) return "Expired";
  if (row.status === "Limited" || (dislikes >= 3 && dislikes > likes)) return "Limited";
  return "Working";
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const region = String(url.searchParams.get("region") || body?.region || "GLOBAL").toUpperCase();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const nowIso = now.toISOString();
    const cutoff18hIso = new Date(now.getTime() - 18 * 60 * 60 * 1000).toISOString();

    // 1. Active manual codes (if any)
    const { data: manualRows, error: manualError } = await supabase
      .from("synced_codes")
      .select(SELECT_COLUMNS)
      .eq("region", region)
      .eq("source", "manual")
      .in("status", ["Working", "Limited"])
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("synced_at", { ascending: false });

    if (manualError) throw manualError;

    // 2. Latest non-empty sync log so an empty hourly check never blanks out existing codes
    const { data: latestLog, error: latestError } = await supabase
      .from("sync_log")
      .select("hour_key, synced_at")
      .eq("region", region)
      .gt("code_count", 0)
      .order("synced_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestError) throw latestError;

    // 3. Recent AI codes from the last 18h (prioritizing latest hour_key, rolling back cleanly)
    const { data: recentAiRows, error: aiError } = await supabase
      .from("synced_codes")
      .select(SELECT_COLUMNS)
      .eq("region", region)
      .eq("source", "ai")
      .in("status", ["Working", "Limited"])
      .gte("synced_at", cutoff18hIso)
      .order("synced_at", { ascending: false })
      .limit(60);

    if (aiError) throw aiError;

    // Deduplicate by code (manual rows take precedence, then newest AI rows)
    const seen = new Set<string>();
    const combined: CodeRow[] = [];
    const expiredIdsToMark: string[] = [];

    for (const row of [...((manualRows as CodeRow[]) ?? []), ...((recentAiRows as CodeRow[]) ?? [])]) {
      const key = String(row.code || "").trim().toUpperCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);

      const nextStatus = effectiveStatus(row);
      if (nextStatus === "Expired") {
        if (row.id && row.status !== "Expired") expiredIdsToMark.push(row.id);
        continue;
      }

      combined.push({ ...row, status: nextStatus });
    }

    // Best-effort persist crowd-expired statuses so they stay retired
    if (expiredIdsToMark.length > 0) {
      await supabase.from("synced_codes").update({ status: "Expired" }).in("id", expiredIdsToMark);
    }

    // Rank Working before Limited, manual first, then net positive votes & recency
    combined.sort((a, b) => {
      if (a.status !== b.status) return a.status === "Working" ? -1 : 1;
      const aManual = a.source === "manual" ? 1 : 0;
      const bManual = b.source === "manual" ? 1 : 0;
      if (aManual !== bManual) return bManual - aManual;
      const aScore = (a.likes ?? 0) - (a.dislikes ?? 0);
      const bScore = (b.likes ?? 0) - (b.dislikes ?? 0);
      if (aScore !== bScore) return bScore - aScore;
      return new Date(b.synced_at).getTime() - new Date(a.synced_at).getTime();
    });

    const codes = combined.slice(0, 24);

    return new Response(
      JSON.stringify({
        region,
        hourKey: latestLog?.hour_key ?? null,
        syncedAt: latestLog?.synced_at ?? (codes[0]?.synced_at ?? null),
        codes,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "unknown_error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
