import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { seedBoards, seedCases, seedComplements, seedEdges, seedEvidence, seedNodes } from "../data/seed";
import { saveWorkspaceSnapshot, type WorkspaceSnapshot } from "../services/remoteWorkspace";
import type {
  AppUser,
  AuditAction,
  AuditEntityType,
  AuditEvent,
  Board,
  Evidence,
  EvidenceComplement,
  EvidenceType,
  InvestigationCase,
  RelationshipEdgeData,
  WhiteboardEdge,
  WhiteboardNode,
} from "../types";

type SaveState = "saved" | "saving" | "error";

type ComplementPatch = Partial<
  Pick<
    EvidenceComplement,
    | "body"
    | "attachmentType"
    | "attachmentName"
    | "attachmentMimeType"
    | "attachmentSizeBytes"
    | "attachmentSha256"
    | "attachmentUrl"
  >
>;

type WorkspaceState = {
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
  selectedNodeId?: string;
  selectedEdgeId?: string;
  relationshipDraftSourceNodeId?: string;
  search: string;
  typeFilter: EvidenceType | "all";
  saveState: SaveState;
  setCurrentUser: (user: AppUser) => void;
  createCase: (title: string) => void;
  archiveCase: (caseId: string) => void;
  duplicateCase: (caseId: string) => void;
  setSelectedCase: (caseId: string) => void;
  setSearch: (search: string) => void;
  setTypeFilter: (type: EvidenceType | "all") => void;
  addEvidence: (evidence: Omit<Evidence, "id" | "collectedAt" | "createdBy">, boardId?: string) => void;
  updateEvidence: (id: string, patch: Partial<Evidence>) => void;
  softDeleteEvidence: (id: string) => void;
  restoreEvidence: (id: string) => void;
  deleteEvidencePermanently: (id: string) => void;
  toggleEvidenceBoardVisibility: (id: string) => void;
  addComplement: (
    evidenceId: string,
    complement: {
      body: string;
      attachmentType?: "image" | "video";
      attachmentName?: string;
      attachmentMimeType?: string;
      attachmentSizeBytes?: number;
      attachmentSha256?: string;
      attachmentUrl?: string;
    },
  ) => void;
  updateComplement: (id: string, patch: ComplementPatch) => void;
  onNodesChange: (boardId: string, changes: NodeChange<WhiteboardNode>[]) => void;
  onEdgesChange: (boardId: string, changes: EdgeChange<WhiteboardEdge>[]) => void;
  connectNodes: (boardId: string, connection: Connection) => void;
  startRelationship: (sourceNodeId: string) => void;
  cancelRelationship: () => void;
  createRelationship: (targetNodeId: string) => void;
  updateEdge: (boardId: string, edgeId: string, patch: Partial<RelationshipEdgeData>) => void;
  selectNode: (nodeId?: string) => void;
  selectEdge: (edgeId?: string) => void;
  markSaved: () => void;
};

let saveTimer: ReturnType<typeof setTimeout> | undefined;
let remoteSaveTimer: ReturnType<typeof setTimeout> | undefined;

const nextId = (prefix: string, count: number) => `${prefix}-${String(count + 1).padStart(6, "0")}`;
const auditCoalesceMs = 3000;
const validUsers: AppUser[] = ["Lucas", "Jessica", "Gabriela", "Matheus"];
const evidenceFieldLabels: Partial<Record<keyof Evidence, string>> = {
  type: "tipo",
  title: "titulo",
  description: "descricao",
  source: "fonte",
  tags: "tags",
  occurredAt: "data relacionada",
  originalFilename: "nome do arquivo",
};
const complementFieldLabels: Partial<Record<keyof EvidenceComplement, string>> = {
  body: "texto do complemento",
  attachmentType: "tipo do anexo",
  attachmentName: "nome do anexo",
  attachmentMimeType: "MIME do anexo",
  attachmentSizeBytes: "tamanho do anexo",
  attachmentSha256: "SHA-256 do anexo",
  attachmentUrl: "arquivo anexado",
};
const edgeFieldLabels: Partial<Record<keyof RelationshipEdgeData, string>> = {
  label: "titulo",
  relationType: "tipo",
  description: "descricao",
};

const initialState = {
  currentUser: "Lucas" as AppUser,
  cases: seedCases,
  boards: seedBoards,
  evidence: seedEvidence,
  complements: seedComplements,
  auditEvents: [] as AuditEvent[],
  nodesByBoard: { "board-001": seedNodes },
  edgesByBoard: { "board-001": seedEdges },
  selectedCaseId: "case-001",
  selectedBoardId: "board-001",
  search: "",
  typeFilter: "all" as EvidenceType | "all",
  saveState: "saved" as SaveState,
};

const relationTypeOptions = [
  "Relacionado a",
  "conhece",
  "pertence a",
  "aparece em",
  "citado em",
  "ocorreu em",
  "antes de",
  "depois de",
];

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      ...initialState,

      setCurrentUser: (currentUser) => set({ currentUser }),
      createCase: (title) => {
        const createdAt = new Date().toISOString();
        const caseId = `case-${crypto.randomUUID()}`;
        const boardId = `board-${crypto.randomUUID()}`;
        set((state) => ({
          cases: [
            ...state.cases,
            { id: caseId, title, description: "", status: "active", createdAt, updatedAt: createdAt },
          ],
          boards: [
            ...state.boards,
            { id: boardId, caseId, title: "Quadro principal", description: "", updatedAt: createdAt },
          ],
          nodesByBoard: { ...state.nodesByBoard, [boardId]: [] },
          edgesByBoard: { ...state.edgesByBoard, [boardId]: [] },
          selectedCaseId: caseId,
          selectedBoardId: boardId,
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      archiveCase: (caseId) => {
        set((state) => ({
          cases: state.cases.map((item) =>
            item.id === caseId
              ? { ...item, status: "archived", archivedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
              : item,
          ),
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      duplicateCase: (caseId) => {
        const original = get().cases.find((item) => item.id === caseId);
        if (!original) return;
        get().createCase(`${original.title} copia`);
      },
      setSelectedCase: (caseId) => {
        const board = get().boards.find((item) => item.caseId === caseId);
        set({ selectedCaseId: caseId, selectedBoardId: board?.id ?? "" });
      },
      setSearch: (search) => set({ search }),
      setTypeFilter: (typeFilter) => set({ typeFilter }),
      addEvidence: (draft, boardId) => {
        const state = get();
        const id = nextId("EV", state.evidence.length);
        const targetBoardId = boardId ?? state.selectedBoardId;
        const index = (state.nodesByBoard[targetBoardId] ?? []).length;
        const evidence: Evidence = {
          ...draft,
          id,
          collectedAt: new Date().toISOString(),
          createdBy: state.currentUser,
          hiddenOnBoard: false,
        };
        const node: WhiteboardNode = {
          id: `node-${crypto.randomUUID()}`,
          type: "evidence",
          position: { x: 120 + (index % 4) * 260, y: 120 + Math.floor(index / 4) * 220 },
          data: { evidenceId: id },
        };
        set({
          evidence: [...state.evidence, evidence],
          auditEvents: [
            ...state.auditEvents,
            createAuditEvent(state, "evidence", id, "created", "item", "", evidence.title),
          ],
          nodesByBoard: {
            ...state.nodesByBoard,
            [targetBoardId]: [...(state.nodesByBoard[targetBoardId] ?? []), node],
          },
          selectedNodeId: node.id,
          selectedEdgeId: undefined,
          saveState: "saving",
        });
        scheduleSaved(get);
      },
      updateEvidence: (id, patch) => {
        set((state) => {
          const current = state.evidence.find((item) => item.id === id);
          if (!current) return state;
          const auditEvents = createUpdateAuditEvents(state, "evidence", id, current, patch, evidenceFieldLabels);
          return {
            evidence: state.evidence.map((item) => (item.id === id ? { ...item, ...patch } : item)),
            auditEvents: mergeAuditEvents(state.auditEvents, auditEvents),
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      softDeleteEvidence: (id) => {
        set((state) => {
          const current = state.evidence.find((item) => item.id === id);
          const deletedAt = new Date().toISOString();
          return {
            evidence: state.evidence.map((item) =>
              item.id === id ? { ...item, deletedAt } : item,
            ),
            auditEvents: current
              ? [...state.auditEvents, createAuditEvent(state, "evidence", id, "deleted", "status", "ativo", "lixeira")]
              : state.auditEvents,
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      restoreEvidence: (id) => {
        set((state) => {
          const current = state.evidence.find((item) => item.id === id);
          return {
            evidence: state.evidence.map((item) => (item.id === id ? { ...item, deletedAt: undefined } : item)),
            auditEvents: current
              ? [...state.auditEvents, createAuditEvent(state, "evidence", id, "restored", "status", "lixeira", "ativo")]
              : state.auditEvents,
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      deleteEvidencePermanently: (id) => {
        set((state) => {
          const nodeIds = new Set(
            Object.values(state.nodesByBoard)
              .flat()
              .filter((node) => node.data?.evidenceId === id)
              .map((node) => node.id),
          );
          const complementIds = new Set(
            state.complements.filter((item) => item.evidenceId === id).map((item) => item.id),
          );
          const edgeIds = new Set(
            Object.values(state.edgesByBoard)
              .flat()
              .filter((edge) => nodeIds.has(edge.source) || nodeIds.has(edge.target))
              .map((edge) => edge.id),
          );

          return {
            evidence: state.evidence.filter((item) => item.id !== id),
            complements: state.complements.filter((item) => item.evidenceId !== id),
            auditEvents: state.auditEvents.filter((event) =>
              event.entityId !== id &&
              !complementIds.has(event.entityId) &&
              !(event.entityType === "edge" && edgeIds.has(event.entityId)),
            ),
            nodesByBoard: Object.fromEntries(
              Object.entries(state.nodesByBoard).map(([boardId, nodes]) => [
                boardId,
                nodes.filter((node) => node.data?.evidenceId !== id),
              ]),
            ),
            edgesByBoard: Object.fromEntries(
              Object.entries(state.edgesByBoard).map(([boardId, edges]) => [
                boardId,
                edges.filter((edge) => !nodeIds.has(edge.source) && !nodeIds.has(edge.target)),
              ]),
            ),
            selectedNodeId: state.selectedNodeId && nodeIds.has(state.selectedNodeId) ? undefined : state.selectedNodeId,
            selectedEdgeId: state.selectedEdgeId && edgeIds.has(state.selectedEdgeId) ? undefined : state.selectedEdgeId,
            relationshipDraftSourceNodeId:
              state.relationshipDraftSourceNodeId && nodeIds.has(state.relationshipDraftSourceNodeId)
                ? undefined
                : state.relationshipDraftSourceNodeId,
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      toggleEvidenceBoardVisibility: (id) => {
        set((state) => ({
          evidence: state.evidence.map((item) =>
            item.id === id ? { ...item, hiddenOnBoard: !item.hiddenOnBoard } : item,
          ),
          selectedNodeId: state.evidence.find((item) => item.id === id)?.hiddenOnBoard ? state.selectedNodeId : undefined,
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      addComplement: (evidenceId, draft) => {
        const text = draft.body.trim();
        if (!text && !draft.attachmentUrl) return;
        const state = get();
        const complement: EvidenceComplement = {
          ...draft,
          id: `comp-${crypto.randomUUID()}`,
          evidenceId,
          body: text,
          createdBy: state.currentUser,
          createdAt: new Date().toISOString(),
        };
        set({
          complements: [...state.complements, complement],
          auditEvents: [
            ...state.auditEvents,
            createAuditEvent(
              state,
              "complement",
              complement.id,
              "created",
              "complemento",
              "",
              text || draft.attachmentName || "anexo",
            ),
          ],
          saveState: "saving",
        });
        scheduleSaved(get);
      },
      updateComplement: (id, patch) => {
        set((state) => {
          const current = state.complements.find((item) => item.id === id);
          if (!current) return state;
          const normalizedPatch = typeof patch.body === "string" ? { ...patch, body: patch.body.trim() } : patch;
          const auditEvents = createUpdateAuditEvents(
            state,
            "complement",
            id,
            current,
            normalizedPatch,
            complementFieldLabels,
          );
          return {
            complements: state.complements.map((item) => (item.id === id ? { ...item, ...normalizedPatch } : item)),
            auditEvents: mergeAuditEvents(state.auditEvents, auditEvents),
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      onNodesChange: (boardId, changes) => {
        set((state) => ({
          nodesByBoard: {
            ...state.nodesByBoard,
            [boardId]: applyNodeChanges(changes, state.nodesByBoard[boardId] ?? []),
          },
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      onEdgesChange: (boardId, changes) => {
        set((state) => ({
          edgesByBoard: {
            ...state.edgesByBoard,
            [boardId]: applyEdgeChanges(changes, state.edgesByBoard[boardId] ?? []),
          },
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      connectNodes: (boardId, connection) => {
        const edge = createRelationshipEdge(connection.source, connection.target);
        if (!edge) return;
        set((state) => ({
          edgesByBoard: {
            ...state.edgesByBoard,
            [boardId]: addEdge(edge, state.edgesByBoard[boardId] ?? []),
          },
          selectedEdgeId: edge.id,
          selectedNodeId: undefined,
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      startRelationship: (relationshipDraftSourceNodeId) => {
        set({ relationshipDraftSourceNodeId, selectedNodeId: relationshipDraftSourceNodeId, selectedEdgeId: undefined });
      },
      cancelRelationship: () => set({ relationshipDraftSourceNodeId: undefined }),
      createRelationship: (targetNodeId) => {
        const state = get();
        const sourceNodeId = state.relationshipDraftSourceNodeId;
        if (!sourceNodeId || sourceNodeId === targetNodeId) return;

        const existing = (state.edgesByBoard[state.selectedBoardId] ?? []).some((edge) =>
          edge.source === sourceNodeId && edge.target === targetNodeId,
        );
        if (existing) {
          set({ relationshipDraftSourceNodeId: undefined });
          return;
        }

        const edge = createRelationshipEdge(sourceNodeId, targetNodeId);
        if (!edge) return;

        set((current) => ({
          edgesByBoard: {
            ...current.edgesByBoard,
            [current.selectedBoardId]: [...(current.edgesByBoard[current.selectedBoardId] ?? []), edge],
          },
          selectedEdgeId: edge.id,
          selectedNodeId: undefined,
          relationshipDraftSourceNodeId: undefined,
          auditEvents: [
            ...current.auditEvents,
            createAuditEvent(current, "edge", edge.id, "created", "relacao", "", edge.data?.label ?? "Relacionado a"),
          ],
          saveState: "saving",
        }));
        scheduleSaved(get);
      },
      updateEdge: (boardId, edgeId, patch) => {
        set((state) => {
          const currentEdge = (state.edgesByBoard[boardId] ?? []).find((edge) => edge.id === edgeId);
          const currentData: RelationshipEdgeData | undefined = currentEdge
            ? {
                label: currentEdge.data?.label ?? (typeof currentEdge.label === "string" ? currentEdge.label : ""),
                relationType: currentEdge.data?.relationType ?? "Relacionado a",
                description: currentEdge.data?.description ?? "",
              }
            : undefined;
          const auditEvents = currentData
            ? createUpdateAuditEvents(state, "edge", edgeId, currentData, patch, edgeFieldLabels)
            : [];
          return {
            edgesByBoard: {
              ...state.edgesByBoard,
              [boardId]: (state.edgesByBoard[boardId] ?? []).map((edge) =>
                edge.id === edgeId
                  ? {
                      ...edge,
                      label: patch.label ?? edge.label,
                      data: { relationType: edge.data?.relationType ?? "Relacionado a", ...edge.data, ...patch },
                    }
                  : edge,
              ),
            },
            auditEvents: mergeAuditEvents(state.auditEvents, auditEvents),
            saveState: "saving",
          };
        });
        scheduleSaved(get);
      },
      selectNode: (selectedNodeId) => set({ selectedNodeId, selectedEdgeId: undefined }),
      selectEdge: (selectedEdgeId) => set({ selectedEdgeId, selectedNodeId: undefined }),
      markSaved: () => set({ saveState: "saved" }),
    }),
    {
      name: "investigation-whiteboard",
      version: 3,
      merge: (persisted, current) => normalizePersistedState(persisted, current as WorkspaceState),
    },
  ),
);

let applyingRemoteState = false;
const workspaceChannel = typeof BroadcastChannel === "undefined"
  ? undefined
  : new BroadcastChannel("investigation-whiteboard-workspace");

workspaceChannel?.addEventListener("message", (event: MessageEvent<WorkspaceSnapshot>) => {
  if (!event.data || !isObject(event.data)) return;
  applyWorkspaceSnapshot(event.data);
});

useWorkspaceStore.subscribe((state) => {
  if (applyingRemoteState) return;
  const snapshot = pickWorkspaceSnapshot(state);
  workspaceChannel?.postMessage(snapshot);
  scheduleRemoteSnapshotSave(snapshot);
});

export function applyWorkspaceSnapshot(snapshot: WorkspaceSnapshot) {
  if (!snapshotHasData(snapshot)) return;

  applyingRemoteState = true;
  useWorkspaceStore.setState({
    ...normalizePersistedState({ state: snapshot }, useWorkspaceStore.getState()),
    selectedNodeId: undefined,
    selectedEdgeId: undefined,
    relationshipDraftSourceNodeId: undefined,
    saveState: "saved",
  });
  applyingRemoteState = false;
}

function pickWorkspaceSnapshot(state: WorkspaceState): WorkspaceSnapshot {
  return {
    currentUser: state.currentUser,
    cases: state.cases,
    boards: state.boards,
    evidence: state.evidence,
    complements: state.complements,
    auditEvents: state.auditEvents,
    nodesByBoard: state.nodesByBoard,
    edgesByBoard: state.edgesByBoard,
    selectedCaseId: state.selectedCaseId,
    selectedBoardId: state.selectedBoardId,
    search: state.search,
    typeFilter: state.typeFilter,
  };
}

function scheduleRemoteSnapshotSave(snapshot: WorkspaceSnapshot) {
  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);
  remoteSaveTimer = setTimeout(() => {
    saveWorkspaceSnapshot(snapshot).catch(() => {
      useWorkspaceStore.setState({ saveState: "error" });
    });
  }, 900);
}

function snapshotHasData(snapshot: WorkspaceSnapshot) {
  return Array.isArray(snapshot.cases) && Array.isArray(snapshot.boards) && Array.isArray(snapshot.evidence);
}

function createRelationshipEdge(source?: string | null, target?: string | null): WhiteboardEdge | undefined {
  if (!source || !target || source === target) return undefined;

  return {
    source,
    target,
    id: `edge-${crypto.randomUUID()}`,
    label: relationTypeOptions[0],
    data: { label: relationTypeOptions[0], relationType: relationTypeOptions[0], description: "" },
  };
}

function scheduleSaved(get: () => WorkspaceState) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => get().markSaved(), 700);
}

function normalizePersistedState(persisted: unknown, current: WorkspaceState): WorkspaceState {
  const persistedState = isObject(persisted)
    ? (isObject(persisted.state) ? persisted.state : persisted) as Partial<WorkspaceState>
    : {};

  const cases = Array.isArray(persistedState.cases) && persistedState.cases.length > 0
    ? persistedState.cases
    : current.cases;
  const boards = Array.isArray(persistedState.boards) && persistedState.boards.length > 0
    ? persistedState.boards
    : current.boards;
  const selectedCaseId = cases.some((item) => item.id === persistedState.selectedCaseId)
    ? persistedState.selectedCaseId!
    : cases[0]?.id ?? current.selectedCaseId;
  const selectedBoardId = boards.some((item) => item.id === persistedState.selectedBoardId)
    ? persistedState.selectedBoardId!
    : boards.find((item) => item.caseId === selectedCaseId)?.id ?? current.selectedBoardId;

  return {
    ...current,
    ...persistedState,
    currentUser: validUsers.includes(persistedState.currentUser as AppUser)
      ? persistedState.currentUser as AppUser
      : "Lucas",
    cases,
    boards,
    evidence: normalizeEvidence(persistedState.evidence, current.evidence),
    complements: normalizeComplements(persistedState.complements),
    auditEvents: normalizeAuditEvents(persistedState.auditEvents),
    nodesByBoard: normalizeNodeMaps(persistedState.nodesByBoard, current.nodesByBoard),
    edgesByBoard: normalizeEdgeMaps(persistedState.edgesByBoard, current.edgesByBoard),
    selectedCaseId,
    selectedBoardId,
    selectedNodeId: undefined,
    selectedEdgeId: undefined,
    search: typeof persistedState.search === "string" ? persistedState.search : "",
    typeFilter: typeof persistedState.typeFilter === "string" ? persistedState.typeFilter : "all",
    saveState: "saved",
  };
}

function normalizeEvidence(value: unknown, fallback: Evidence[]) {
  const source = Array.isArray(value) && value.length > 0 ? value : fallback;
  return source.map((item) => ({
    ...item,
    description: item.description ?? "",
    source: item.source ?? "",
    tags: Array.isArray(item.tags) ? item.tags : [],
    collectedAt: item.collectedAt ?? new Date().toISOString(),
    createdBy: validUsers.includes(item.createdBy as AppUser) ? item.createdBy : "Lucas",
    hiddenOnBoard: Boolean(item.hiddenOnBoard),
  }));
}

function normalizeComplements(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item.evidenceId === "string" && typeof item.body === "string")
    .map((item) => ({
      ...item,
      id: typeof item.id === "string" ? item.id : `comp-${crypto.randomUUID()}`,
      body: typeof item.body === "string" ? item.body : "",
      attachmentType: item.attachmentType === "image" || item.attachmentType === "video" ? item.attachmentType : undefined,
      attachmentName: typeof item.attachmentName === "string" ? item.attachmentName : undefined,
      attachmentMimeType: typeof item.attachmentMimeType === "string" ? item.attachmentMimeType : undefined,
      attachmentSizeBytes: typeof item.attachmentSizeBytes === "number" ? item.attachmentSizeBytes : undefined,
      attachmentSha256: typeof item.attachmentSha256 === "string" ? item.attachmentSha256 : undefined,
      attachmentUrl: typeof item.attachmentUrl === "string" ? item.attachmentUrl : undefined,
      createdBy: validUsers.includes(item.createdBy as AppUser) ? item.createdBy : "Lucas",
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
    }));
}

function normalizeAuditEvents(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item.entityId === "string" && typeof item.createdAt === "string")
    .map((item) => ({
      id: typeof item.id === "string" ? item.id : `audit-${crypto.randomUUID()}`,
      entityType: isAuditEntityType(item.entityType) ? item.entityType : "evidence",
      entityId: item.entityId,
      action: isAuditAction(item.action) ? item.action : "updated",
      field: typeof item.field === "string" ? item.field : undefined,
      previousValue: typeof item.previousValue === "string" ? item.previousValue : undefined,
      nextValue: typeof item.nextValue === "string" ? item.nextValue : undefined,
      createdBy: validUsers.includes(item.createdBy as AppUser) ? item.createdBy : "Lucas",
      createdAt: item.createdAt,
    }));
}

function normalizeNodeMaps(value: unknown, fallback: Record<string, WhiteboardNode[]>) {
  if (!isObject(value)) return fallback;
  return Object.fromEntries(
    Object.entries(value).map(([boardId, nodes]) => [
      boardId,
      Array.isArray(nodes)
        ? nodes
            .filter((node) => isObject(node) && isObject(node.position) && isObject(node.data))
            .map((node) => ({
              ...node,
              id: typeof node.id === "string" ? node.id : `node-${crypto.randomUUID()}`,
              type: "evidence",
              position: {
                x: typeof node.position.x === "number" ? node.position.x : 120,
                y: typeof node.position.y === "number" ? node.position.y : 120,
              },
              data: {
                evidenceId: typeof node.data.evidenceId === "string" ? node.data.evidenceId : "",
              },
            }))
            .filter((node) => node.data.evidenceId)
        : [],
    ]),
  ) as Record<string, WhiteboardNode[]>;
}

function normalizeEdgeMaps(value: unknown, fallback: Record<string, WhiteboardEdge[]>) {
  if (!isObject(value)) return fallback;
  return Object.fromEntries(
    Object.entries(value).map(([boardId, edges]) => [
      boardId,
      Array.isArray(edges)
        ? edges
            .filter((edge) => isObject(edge) && typeof edge.source === "string" && typeof edge.target === "string")
            .map((edge) => ({
              ...edge,
              id: typeof edge.id === "string" ? edge.id : `edge-${crypto.randomUUID()}`,
              data: {
                relationType: isObject(edge.data) && typeof edge.data.relationType === "string"
                  ? edge.data.relationType
                  : "Relacionado a",
                label: isObject(edge.data) && typeof edge.data.label === "string"
                  ? edge.data.label
                  : typeof edge.label === "string"
                    ? edge.label
                    : "Relacionado a",
              },
            }))
        : [],
    ]),
  ) as Record<string, WhiteboardEdge[]>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function createAuditEvent(
  state: WorkspaceState,
  entityType: AuditEntityType,
  entityId: string,
  action: AuditAction,
  field?: string,
  previousValue?: unknown,
  nextValue?: unknown,
): AuditEvent {
  return {
    id: `audit-${crypto.randomUUID()}`,
    entityType,
    entityId,
    action,
    field,
    previousValue: serializeAuditValue(previousValue),
    nextValue: serializeAuditValue(nextValue),
    createdBy: state.currentUser,
    createdAt: new Date().toISOString(),
  };
}

function createUpdateAuditEvents<T extends object>(
  state: WorkspaceState,
  entityType: AuditEntityType,
  entityId: string,
  current: T,
  patch: Partial<T>,
  labels: Partial<Record<keyof T, string>>,
) {
  return (Object.entries(patch) as Array<[keyof T, unknown]>)
    .filter(([key]) => labels[key])
    .map(([key, nextValue]) => ({
      key,
      previousValue: (current as Record<keyof T, unknown>)[key],
      nextValue,
    }))
    .filter(({ previousValue, nextValue }) => serializeAuditValue(previousValue) !== serializeAuditValue(nextValue))
    .map(({ key, previousValue, nextValue }) =>
      createAuditEvent(state, entityType, entityId, "updated", labels[key], previousValue, nextValue),
    );
}

function mergeAuditEvents(existing: AuditEvent[], incoming: AuditEvent[]) {
  if (incoming.length === 0) return existing;
  const merged = [...existing];

  for (const event of incoming) {
    const last = merged[merged.length - 1];
    const canMerge =
      last &&
      last.action === "updated" &&
      event.action === "updated" &&
      last.entityType === event.entityType &&
      last.entityId === event.entityId &&
      last.field === event.field &&
      last.createdBy === event.createdBy &&
      new Date(event.createdAt).getTime() - new Date(last.createdAt).getTime() <= auditCoalesceMs;

    if (canMerge) {
      merged[merged.length - 1] = { ...last, nextValue: event.nextValue, createdAt: event.createdAt };
    } else {
      merged.push(event);
    }
  }

  return merged;
}

function serializeAuditValue(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "boolean") return value ? "sim" : "nao";
  return String(value);
}

function isAuditEntityType(value: unknown): value is AuditEntityType {
  return value === "evidence" || value === "complement" || value === "edge";
}

function isAuditAction(value: unknown): value is AuditAction {
  return value === "created" || value === "updated" || value === "deleted" || value === "restored";
}
