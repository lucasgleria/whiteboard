import type { Edge, Node } from "@xyflow/react";

export type EvidenceType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "link"
  | "person"
  | "place"
  | "note";

export type CaseStatus = "active" | "archived" | "trash";

export type AppUser = "Lucas" | "Jessica" | "Gabriela" | "Matheus";

export type EvidenceComplement = {
  id: string;
  evidenceId: string;
  body: string;
  attachmentType?: "image" | "video";
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentSizeBytes?: number;
  attachmentSha256?: string;
  attachmentUrl?: string;
  createdBy: AppUser;
  createdAt: string;
};

export type AuditEntityType = "evidence" | "complement" | "edge";

export type AuditAction = "created" | "updated" | "deleted" | "restored";

export type AuditEvent = {
  id: string;
  entityType: AuditEntityType;
  entityId: string;
  action: AuditAction;
  field?: string;
  previousValue?: string;
  nextValue?: string;
  createdBy: AppUser;
  createdAt: string;
};

export type Evidence = {
  id: string;
  caseId: string;
  type: EvidenceType;
  title: string;
  description: string;
  source: string;
  tags: string[];
  collectedAt: string;
  createdBy: AppUser;
  occurredAt?: string;
  originalFilename?: string;
  mimeType?: string;
  sizeBytes?: number;
  sha256?: string;
  url?: string;
  deletedAt?: string;
  favorite?: boolean;
  hiddenOnBoard?: boolean;
};

export type InvestigationCase = {
  id: string;
  title: string;
  description: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
};

export type Board = {
  id: string;
  caseId: string;
  title: string;
  description: string;
  updatedAt: string;
};

export type EvidenceNodeData = {
  evidenceId: string;
};

export type WhiteboardNode = Node<EvidenceNodeData, "evidence">;

export type RelationshipEdgeData = {
  label?: string;
  description?: string;
  relationType: string;
};

export type WhiteboardEdge = Edge<RelationshipEdgeData>;
