// Public read-only proxy for the ESHL calendar.
// Deploy as a Cloudflare Worker. Do NOT add a Supabase service_role key here.
const SUPABASE_URL = "https://wccbqwnstzzdvukiafws.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0OCbPDTBxp-c5f7yruQv_w_Sk9uGtLI";
const ALLOWED_ORIGIN = "https://eshlshelkovo.github.io";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (origin && origin !== ALLOWED_ORIGIN) {
      return new Response("Forbidden", { status: 403, headers: cors });
    }
    if (request.method !== "GET" || url.pathname !== "/events") {
      return new Response("Not found", { status: 404, headers: cors });
    }

    const upstream = new URL("/rest/v1/events", SUPABASE_URL);
    upstream.searchParams.set("select", "*");
    upstream.searchParams.set("order", "date.asc,time.asc");

    try {
      const response = await fetch(upstream.toString(), {
        headers: {
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": "Bearer " + SUPABASE_ANON_KEY,
          "Accept": "application/json"
        },
        cf: { cacheTtl: 15, cacheEverything: true }
      });

      const headers = new Headers(cors);
      headers.set("Content-Type", response.headers.get("Content-Type") || "application/json; charset=utf-8");
      headers.set("Cache-Control", "public, max-age=15");
      if (!response.ok) {
        return new Response(JSON.stringify({
          error: "Calendar data source returned an error",
          status: response.status
        }), { status: 502, headers });
      }
      return new Response(await response.text(), { status: 200, headers });
    } catch (error) {
      return new Response(JSON.stringify({ error: "Calendar data source is unavailable" }), {
        status: 502,
        headers: { ...cors, "Content-Type": "application/json; charset=utf-8" }
      });
    }
  }
};
