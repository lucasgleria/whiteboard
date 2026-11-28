type Env = {
  AUTH_USERS_SHA256_JSON?: string;
  SESSION_SECRET?: string;
  SESSION_TTL_SECONDS: string;
};

const encoder = new TextEncoder();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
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

    return new Response(null, { status: 404 });
  },
};

async function handleLogin(request: Request, env: Env) {
  const body = await request.json().catch(() => ({})) as { username?: string; password?: string };
  const users = parseUsers(env);
  const username = Object.keys(users).find((user) => user.toLowerCase() === body.username?.trim().toLowerCase());
  const passwordHash = body.password ? await sha256(body.password) : "";
  const passwordOk = Boolean(username) && timingSafeEqual(passwordHash, users[username ?? ""] ?? "");

  if (!username || !passwordOk) {
    return json({ error: "invalid_credentials" }, undefined, 401);
  }

  const ttl = Number(env.SESSION_TTL_SECONDS || "86400");
  const expiresAt = Math.floor(Date.now() / 1000) + ttl;
  const payload = `${username}.${expiresAt}.${crypto.randomUUID()}`;
  const signature = await sign(payload, env);

  return json(
    { user: username },
    {
      "Set-Cookie": `iw_session=${payload}.${signature}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${ttl}`,
    },
  );
}

async function verifySession(request: Request, env: Env) {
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

function parseUsers(env: Env): Record<string, string> {
  if (!env.AUTH_USERS_SHA256_JSON) throw new Error("AUTH_USERS_SHA256_JSON is required");
  return JSON.parse(env.AUTH_USERS_SHA256_JSON) as Record<string, string>;
}

async function sign(payload: string, env: Env) {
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

async function sha256(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let result = 0;
  for (let index = 0; index < left.length; index += 1) {
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return result === 0;
}

function json(body: unknown, headers?: HeadersInit, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      ...headers,
    },
  });
}

function expiredCookie() {
  return "iw_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}
