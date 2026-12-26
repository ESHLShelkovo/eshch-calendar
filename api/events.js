// Public read-only Vercel Function for the ESHL calendar.
const SUPABASE_URL = "https://wccbqwnstzzdvukiafws.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0OCbPDTBxp-c5f7yruQv_w_Sk9uGtLI";
const ALLOWED_ORIGIN = "https://eshlshelkovo.github.io";

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=30");

  const origin = req.headers.origin || "";
  if (origin && origin !== ALLOWED_ORIGIN) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const upstream = new URL("/rest/v1/events", SUPABASE_URL);
    upstream.searchParams.set("select", "*");
    upstream.searchParams.set("order", "date.asc,time.asc");

    const response = await fetch(upstream.toString(), {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: "Bearer " + SUPABASE_ANON_KEY,
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "Calendar data source returned an error",
        status: response.status
      });
    }

    const events = await response.json();
    if (!Array.isArray(events)) {
      return res.status(502).json({ error: "Invalid calendar data" });
    }
    return res.status(200).json(events);
  } catch (error) {
    return res.status(502).json({ error: "Calendar data source is unavailable" });
  }
};
