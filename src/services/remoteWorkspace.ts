import type { RealtimeChannel } from "@supabase/supabase-js";
import type {
  AppUser,
  AuditEvent,
  Board,
  Evidence,
  EvidenceComplement,
  EvidenceType,
  InvestigationCase,
  WhiteboardEdge,
  WhiteboardNode,
} from "../types";
import { supabase, supabaseEnabled, supabaseWorkspaceId } from "./supabase";

export type WorkspaceSnapshot = {
  currentUser: AppUser;
  cases: InvestigationCase[];
  boards: Board[];
  evidence: Evidence[];
  complements: EvidenceComplement[];
  auditEvents: AuditEvent[];
  nodesByBoard: Record<string, WhiteboardNode[]>;
  edgesByBoard: Record<string, WhiteboardEdge[]>;
  selectedCaseId: string;
  selectedBoardId: string;
  search: string;
  typeFilter: EvidenceType | "all";
};

type SnapshotRow = {
  id: string;
  payload: WorkspaceSnapshot;
  updated_at?: string;
};

export async function loadWorkspaceSnapshot() {
  if (!supabase) return undefined;

  const { data, error } = await supabase
    .from("workspace_snapshots")
    .select("payload")
    .eq("id", supabaseWorkspaceId)
    .maybeSingle<Pick<SnapshotRow, "payload">>();

  if (error) throw error;
  return data?.payload;
}

export async function saveWorkspaceSnapshot(snapshot: WorkspaceSnapshot) {
  if (!supabase) return;

  const { error } = await supabase
    .from("workspace_snapshots")
    .upsert({
      id: supabaseWorkspaceId,
      payload: snapshot,
      updated_at: new Date().toISOString(),
    });

  if (error) throw error;
}

export function subscribeWorkspaceSnapshot(onSnapshot: (snapshot: WorkspaceSnapshot) => void) {
  if (!supabase) return () => undefined;
  const client = supabase;

  const channel: RealtimeChannel = client
    .channel(`workspace:${supabaseWorkspaceId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "workspace_snapshots",
        filter: `id=eq.${supabaseWorkspaceId}`,
      },
      (payload) => {
        const next = payload.new as SnapshotRow | null;
        if (next?.payload) onSnapshot(next.payload);
      },
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export function isRemoteWorkspaceEnabled() {
  return supabaseEnabled;
}
