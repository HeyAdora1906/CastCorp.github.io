// Production server for the built site. The TanStack Start build emits a portable
// fetch handler (dist/server/server.js) plus static client assets (dist/client);
// this wraps them in a Bun server on port 3000 — static files first, SSR for the
// rest. Run `bun run build` before starting. Restart it with `bun run publish`.
//
// Starting a new instance supersedes the old one: it frees the port no matter
// which user owns the current server (provisioning starts it as `engine`; a team
// member's `bun run publish` runs as their own user), so publish never collides
// with an already-running server. Every sandbox user has passwordless sudo, so
// the takeover works across user boundaries.
import handler from "./dist/server/server.js";
import { processMessage } from "./src/lib/coraChat";

// ── Rate Limiter ─────────────────────────────────────────────────────────────
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60_000; // 1 minute
const RATE_LIMIT_MAX = 30; // requests per window

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitMap) {
    if (now > entry.resetAt) rateLimitMap.delete(ip);
  }
}, 300_000);

// ── CORS ─────────────────────────────────────────────────────────────────────
function corsHeaders(origin: string): Record<string, string> {
  const allowedOrigins = [
    "https://castcorp.ctonew.app",
    "https://5d1e7d95fe67a12b89bd416f702acdac.ctonew.app",
  ];
  const isAllowed = allowedOrigins.includes(origin) || origin.startsWith("http://localhost");
  return {
    "Access-Control-Allow-Origin": isAllowed ? origin : allowedOrigins[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

// ── Security Headers ─────────────────────────────────────────────────────────
function securityHeaders(): Record<string, string> {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-XSS-Protection": "0",
  };
}

// Pinned, NOT read from the environment. The published preview URL
// (<label>.<PUBLIC_SITE_DOMAIN>) is reverse-proxied to 0.0.0.0:3000 inside the
// sandbox, so the default site MUST bind there. Bun auto-loads .env files, so
// honouring process.env.PORT/HOST would let a stray env var or a .env in the site
// dir silently move the site off :3000 (or onto loopback) and break the public URL.
const PORT = 3000;
const HOST = "0.0.0.0";
const CLIENT_DIR = `${import.meta.dir}/dist/client`;

// Free PORT regardless of which user owns the current listener. lsof runs under
// sudo so it can see (and the kill can signal) a process owned by another user;
// the loop waits for the socket to actually release before we bind.
const freePort =
  `for _ in $(seq 1 25); do ` +
  `pids=$(lsof -t -iTCP:${String(PORT)} -sTCP:LISTEN 2>/dev/null || true); ` +
  `if [ -z "$pids" ]; then exit 0; fi; ` +
  `kill $pids 2>/dev/null || true; sleep 0.2; ` +
  `done`;

// Take over the port, re-freeing and retrying if another publish grabbed it in the
// gap between freeing and binding (last publish wins). Bun.serve throws EADDRINUSE
// synchronously, so without this a raced publish would die while the shell already
// reported success.
for (let attempt = 1; ; attempt++) {
  await Bun.$`sudo sh -c ${freePort}`.quiet().nothrow();
  try {
    Bun.serve({
      port: PORT,
      hostname: HOST,
      async fetch(req) {
        const { pathname } = new URL(req.url);
        const origin = req.headers.get("origin") || "";

        // Handle CORS preflight
        if (req.method === "OPTIONS") {
          return new Response(null, { status: 204, headers: corsHeaders(origin) });
        }

        // API route: /api/chat
        if (pathname === "/api/chat" && req.method === "POST") {
          // Body size limit
          const contentLength = parseInt(req.headers.get("content-length") || "0", 10);
          if (contentLength > 50_000) {
            return new Response(JSON.stringify({ error: "Payload too large" }), {
              status: 413,
              headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
            });
          }

          try {
            const body = (await req.json()) as {
              sessionId: string;
              message: string;
              lang: "en" | "es";
            };
            const { sessionId, message, lang } = body;

            // Input validation
            if (!sessionId || !message || !lang) {
              return new Response(JSON.stringify({ error: "Missing required fields" }), {
                status: 400,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }
            if (typeof message !== "string" || message.length > 2000) {
              return new Response(JSON.stringify({ error: "Message too long (max 2000 chars)" }), {
                status: 400,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }
            if (typeof sessionId !== "string" || sessionId.length > 128) {
              return new Response(JSON.stringify({ error: "Invalid session" }), {
                status: 400,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }
            if (lang !== "en" && lang !== "es") {
              return new Response(JSON.stringify({ error: "Invalid language" }), {
                status: 400,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }

            // CSRF check
            if (origin && !origin.startsWith("http://localhost") && !origin.includes("ctonew.app") && !origin.includes("castcorp")) {
              return new Response(JSON.stringify({ error: "Invalid origin" }), {
                status: 403,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }

            // Rate limiting
            const clientIp = req.headers.get("x-forwarded-for") || "unknown";
            if (!checkRateLimit(clientIp)) {
              return new Response(JSON.stringify({ error: "Too many requests. Please wait a moment." }), {
                status: 429,
                headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
              });
            }

            const result = await processMessage(sessionId, message, lang);

            return new Response(JSON.stringify(result), {
              headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
            });
          } catch {
            return new Response(
              JSON.stringify({ error: "Invalid request" }),
              { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders(origin) } },
            );
          }
        }

        // NOTE: /api/realtime-token was removed. Voice demo now uses Web Speech API
        // (SpeechRecognition + SpeechSynthesis) via the existing /api/chat endpoint.

        // Static files or SSR — capture the response to apply security headers
        let response: Response;
        if (pathname !== "/") {
          const file = Bun.file(CLIENT_DIR + pathname);
          if (await file.exists()) {
            response = new Response(file);
          } else {
            response = await (handler as { fetch: (r: Request) => Response | Promise<Response> }).fetch(req);
          }
        } else {
          response = await (handler as { fetch: (r: Request) => Response | Promise<Response> }).fetch(req);
        }

        // Apply security headers to all responses
        const secHeaders = securityHeaders();
        for (const [k, v] of Object.entries(secHeaders)) {
          if (!response.headers.has(k)) response.headers.set(k, v);
        }
        return response;
      },
    });
    break;
  } catch (err) {
    if (attempt >= 10) throw err;
    await Bun.sleep(200);
  }
}

console.log(`team-site serving on http://${HOST}:${String(PORT)}`);
console.log("Environment secrets loaded");
