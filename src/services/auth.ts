import type { AppUser } from "../types";

const users: AppUser[] = ["Lucas", "Jessica", "Gabriela", "Matheus"];

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function login(username: string, password: string) {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    });

    if (response.ok) {
      const session = await response.json().catch(() => ({})) as { user?: AppUser };
      return session.user && users.includes(session.user) ? session.user : null;
    }
    if (response.status !== 404) return null;
  } catch {
    // Vite local dev does not run the Worker. Fall back to a hash check for local prototyping only.
  }

  return import.meta.env.DEV ? devLogin(username, password) : null;
}

export async function logout() {
  try {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  } catch {
    return;
  }
}

export async function getSession() {
  try {
    const response = await fetch("/api/auth/session", { credentials: "include" });
    const contentType = response.headers.get("Content-Type") ?? "";
    if (!response.ok || !contentType.includes("application/json")) return null;
    const session = await response.json().catch(() => ({})) as { user?: AppUser };
    return session.user && users.includes(session.user) ? session.user : null;
  } catch {
    localStorage.removeItem("iw-authenticated");
    sessionStorage.removeItem("iw-authenticated");
    return null;
  }
}

export async function hashFile(file: File) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function devLogin(username: string, password: string) {
  const devPasswordHashes: Record<AppUser, string> = {
    Lucas: "", // hash removido da versão pública
    Jessica: "", // hash removido da versão pública
    Gabriela: "", // hash removido da versão pública
    Matheus: "", // hash removido da versão pública
  };
  const normalizedUser = users.find((user) => user.toLowerCase() === username.trim().toLowerCase());
  if (!normalizedUser) return null;
  return (await sha256(password)) === devPasswordHashes[normalizedUser] ? normalizedUser : null;
}
