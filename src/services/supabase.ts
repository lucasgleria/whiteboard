import { createClient } from "@supabase/supabase-js";

declare global {
  interface Window {
    __WHITEBOARD_ENV__?: Partial<Record<string, string>>;
  }
}

const runtimeEnv = typeof window === "undefined" ? undefined : window.__WHITEBOARD_ENV__;
const supabaseUrl = runtimeEnv?.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = runtimeEnv?.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      realtime: { params: { eventsPerSecond: 8 } },
    })
  : undefined;

export const supabaseEnabled = Boolean(supabase);

export const supabaseStorageBucket =
  runtimeEnv?.VITE_SUPABASE_STORAGE_BUCKET ||
  (import.meta.env.VITE_SUPABASE_STORAGE_BUCKET as string | undefined) ||
  "whiteboard-files";

export const supabaseWorkspaceId =
  runtimeEnv?.VITE_SUPABASE_WORKSPACE_ID ||
  (import.meta.env.VITE_SUPABASE_WORKSPACE_ID as string | undefined) ||
  "default";
