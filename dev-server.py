#!/usr/bin/env python3
"""
Local development server for CineTrack + IGDB proxy.
Serves static files AND proxies POST /api/igdb to IGDB v4 (solving browser CORS locally).
Reads IGDB_CLIENT_ID and IGDB_CLIENT_SECRET from environment or .env.local.

Usage:
    python3 dev-server.py
Then open http://127.0.0.1:8080
"""
import http.server
import json
import os
import time
import urllib.parse
import urllib.request

PORT = int(os.environ.get("PORT", "8080"))
ALLOWED_ENDPOINTS = {"games", "genres", "platforms", "search", "popularity_primitives"}

def load_env_local():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env.local")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

load_env_local()

_token_cache = {"token": "", "expires_at": 0.0}

def get_twitch_token():
    if _token_cache["token"] and time.time() < _token_cache["expires_at"] - 60:
        return _token_cache["token"]
    cid = os.environ.get("IGDB_CLIENT_ID", "")
    sec = os.environ.get("IGDB_CLIENT_SECRET", "")
    if not cid or not sec:
        raise RuntimeError("IGDB_CLIENT_ID / IGDB_CLIENT_SECRET not set in .env.local")
    url = (
        "https://id.twitch.tv/oauth2/token?"
        + urllib.parse.urlencode({
            "client_id": cid,
            "client_secret": sec,
            "grant_type": "client_credentials",
        })
    )
    req = urllib.request.Request(url, method="POST")
    with urllib.request.urlopen(req, timeout=10) as r:
        data = json.loads(r.read().decode("utf-8"))
    _token_cache["token"] = data["access_token"]
    _token_cache["expires_at"] = time.time() + float(data.get("expires_in", 3600))
    return _token_cache["token"]


class CineTrackHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "content-type, authorization, apikey")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_POST(self):
        if self.path != "/api/igdb":
            self.send_response(404)
            self.end_headers()
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8")
            payload = json.loads(raw or "{}")
            endpoint = str(payload.get("endpoint", "games")).lstrip("/")
            query = str(payload.get("query", ""))
            if endpoint not in ALLOWED_ENDPOINTS:
                self._json(400, {"error": "Unsupported IGDB endpoint"})
                return

            cid = os.environ.get("IGDB_CLIENT_ID", "")
            token = get_twitch_token()
            req = urllib.request.Request(
                f"https://api.igdb.com/v4/{endpoint}",
                data=query.encode("utf-8"),
                method="POST",
                headers={
                    "Client-ID": cid,
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/json",
                    "Content-Type": "text/plain",
                },
            )
            with urllib.request.urlopen(req, timeout=12) as resp:
                body = resp.read()
                self.send_response(resp.status)
                self.send_header("Content-Type", "application/json")
                self.end_headers()
                self.wfile.write(body)
        except urllib.error.HTTPError as e:
            body = e.read()
            self.send_response(e.code)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(body)
        except Exception as e:
            self._json(500, {"error": str(e)})

    def _json(self, code, obj):
        data = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), CineTrackHandler)
    print(f"CineTrack + IGDB dev server running at http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
