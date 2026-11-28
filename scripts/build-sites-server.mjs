import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, "dist");
const htmlPath = join(dist, "index.html");

let html = readFileSync(htmlPath, "utf8");

html = html.replace(
  /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
  (_, href) => `<style>${readFileSync(join(dist, href.replace(/^\//, "")), "utf8")}</style>`,
);

html = html.replace(
  /<script type="module" crossorigin src="([^"]+)"><\/script>/g,
  (_, src) => `<script type="module">${readFileSync(join(dist, src.replace(/^\//, "")), "utf8").replaceAll("</script", "<\\/script")}</script>`,
);

mkdirSync(join(dist, "server"), { recursive: true });
mkdirSync(join(dist, ".openai"), { recursive: true });
copyFileSync(join(root, ".openai", "hosting.json"), join(dist, ".openai", "hosting.json"));

const server = `
const APP_HTML = ${JSON.stringify(html)};
const encoder = new TextEncoder();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/auth/login" && request.method === "POST") {
      return handleLogin(request, env);
    }

    if (url.pathname === "/api/auth/logout" && request.method === "POST") {
      return json({ ok: true }, { "Set-Cookie": expiredCookie() });
    }

    if (url.pathname === "/api/auth/session" && request.method === "GET") {
      const user = await verifySession(request, env);
      return user ? json({ user }) : json({ error: "unauthorized" }, undefined, 401);
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405 });
    }

    return new Response(injectRuntimeEnv(APP_HTML, env), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "no-store",
      },
    });
  },
};

function injectRuntimeEnv(html, env) {
  const clientEnv = {
    VITE_SUPABASE_URL: env.VITE_SUPABASE_URL || "",
    VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY || "",
    VITE_SUPABASE_STORAGE_BUCKET: env.VITE_SUPABASE_STORAGE_BUCKET || "whiteboard-files",
    VITE_SUPABASE_WORKSPACE_ID: env.VITE_SUPABASE_WORKSPACE_ID || "default",
  };
  const script = \`<script>globalThis.__WHITEBOARD_ENV__=\${JSON.stringify(clientEnv).replaceAll("<", "\\\\u003c")};</script>\`;
  return html.replace("</head>", \`\${script}</head>\`);
}

async function handleLogin(request, env) {
  const body = await request.json().catch(() => ({}));
  const users = parseUsers(env);
  const username = Object.keys(users).find((user) => user.toLowerCase() === String(body.username ?? "").trim().toLowerCase());
  const passwordHash = body.password ? await sha256(String(body.password)) : "";
  const passwordOk = Boolean(username) && timingSafeEqual(passwordHash, users[username ?? ""] ?? "");

  if (!username || !passwordOk) {
    return json({ error: "invalid_credentials" }, undefined, 401);
  }

  const ttl = Number(env.SESSION_TTL_SECONDS || "86400");
  const expiresAt = Math.floor(Date.now() / 1000) + ttl;
  const payload = \`\${username}.\${expiresAt}.\${crypto.randomUUID()}\`;
  const signature = await sign(payload, env);

  return json(
    { user: username },
    {
      "Set-Cookie": \`iw_session=\${payload}.\${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=\${ttl}\`,
    },
  );
}

async function verifySession(request, env) {
  const cookie = request.headers.get("Cookie") ?? "";
  const session = cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("iw_session="))
    ?.slice("iw_session=".length);

  if (!session) return false;

  const pieces = session.split(".");
  if (pieces.length < 4) return false;

  const signature = pieces.pop();
  const payload = pieces.join(".");
  const user = pieces[0];
  const expiresAt = Number(pieces[1]);

  if (!signature || !Number.isFinite(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) return false;
  if (!Object.keys(parseUsers(env)).includes(user)) return false;

  return timingSafeEqual(signature, await sign(payload, env)) ? user : false;
}

function parseUsers(env) {
  if (!env.AUTH_USERS_SHA256_JSON) throw new Error("AUTH_USERS_SHA256_JSON is required");
  return JSON.parse(env.AUTH_USERS_SHA256_JSON);
}

async function sign(payload, env) {
  if (!env.SESSION_SECRET) throw new Error("SESSION_SECRET is required");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return btoa(String.fromCharCode(...new Uint8Array(signature))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(left, right) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) {
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return result === 0;
}

function json(body, headers, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...headers,
    },
  });
}

function expiredCookie() {
  return "iw_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}
`;

writeFileSync(join(dist, "server", "index.js"), server);
