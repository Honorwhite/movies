// Supabase Edge Function: igdb-proxy
// Deploy via Supabase Dashboard -> Edge Functions -> Create a new function ("igdb-proxy")
// and add secrets: IGDB_CLIENT_ID and IGDB_CLIENT_SECRET (Project Settings -> Edge Functions -> Secrets)

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ALLOWED_ENDPOINTS = new Set(["games", "genres", "platforms", "search", "popularity_primitives"]);

let cachedToken = "";
let tokenExpiresAt = 0;

async function getTwitchToken(clientId: string, clientSecret: string): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }
  const url = `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&grant_type=client_credentials`;
  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Twitch OAuth failed (${res.status}): ${errText}`);
  }
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (Number(data.expires_in) || 3600) * 1000;
  return cachedToken;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  try {
    const clientId = Deno.env.get("IGDB_CLIENT_ID") || "";
    const clientSecret = Deno.env.get("IGDB_CLIENT_SECRET") || "";
    if (!clientId || !clientSecret) {
      return new Response(
        JSON.stringify({ error: "IGDB_CLIENT_ID and IGDB_CLIENT_SECRET secrets are not configured" }),
        { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const endpoint = String(body?.endpoint || "games").replace(/^\/+/, "");
    const query = String(body?.query || "");

    if (!ALLOWED_ENDPOINTS.has(endpoint)) {
      return new Response(JSON.stringify({ error: "Unsupported IGDB endpoint" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
      });
    }

    let token = await getTwitchToken(clientId, clientSecret);
    let igdbRes = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        "Authorization": `Bearer ${token}`,
        "Accept": "application/json",
        "Content-Type": "text/plain",
      },
      body: query,
    });

    // Retry once if token expired early
    if (igdbRes.status === 401) {
      cachedToken = "";
      token = await getTwitchToken(clientId, clientSecret);
      igdbRes = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
        method: "POST",
        headers: {
          "Client-ID": clientId,
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "text/plain",
        },
        body: query,
      });
    }

    const text = await igdbRes.text();
    return new Response(text, {
      status: igdbRes.status,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
