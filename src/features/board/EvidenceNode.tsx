import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { FileAudio, FileImage, FileText, Link2, MapPin, Plus, StickyNote, User, Video, X } from "lucide-react";
import { useStoredObjectUrl } from "../../hooks/useStoredObjectUrl";
import { useWorkspaceStore } from "../../store/useWorkspaceStore";
import type { EvidenceType, WhiteboardNode } from "../../types";

const icons = {
  text: FileText,
  image: FileImage,
  video: Video,
  audio: FileAudio,
  document: FileText,
  link: Link2,
  person: User,
  place: MapPin,
  note: StickyNote,
};

export const EvidenceNode = memo(function EvidenceNode({ id, data, selected }: NodeProps<WhiteboardNode>) {
  const evidenceId = data?.evidenceId;
  const evidence = useWorkspaceStore((state) => state.evidence.find((item) => item.id === evidenceId));
  const relationshipDraftSourceNodeId = useWorkspaceStore((state) => state.relationshipDraftSourceNodeId);
  const startRelationship = useWorkspaceStore((state) => state.startRelationship);
  const cancelRelationship = useWorkspaceStore((state) => state.cancelRelationship);
  const createRelationship = useWorkspaceStore((state) => state.createRelationship);
  const complementCount = useWorkspaceStore((state) =>
    state.complements.reduce((count, item) => count + (item.evidenceId === evidenceId ? 1 : 0), 0),
  );
  const imageUrl = useStoredObjectUrl(evidence?.url);
  if (!evidence) return null;
  const Icon = icons[evidence.type as EvidenceType] ?? FileText;
  const tags = Array.isArray(evidence.tags) ? evidence.tags : [];
  const isRelationshipSource = relationshipDraftSourceNodeId === id;
  const canCompleteRelationship = Boolean(relationshipDraftSourceNodeId && relationshipDraftSourceNodeId !== id);

  return (
    <article className={`board-card ${evidence.type} ${selected ? "selected" : ""} ${evidence.deletedAt ? "deleted" : ""}`}>
      <Handle type="target" position={Position.Left} />
      <div className="card-media">
        {evidence.type === "image" && imageUrl ? <img src={imageUrl} alt="" /> : <Icon size={28} />}
      </div>
      <div className="card-body">
        <span>{evidence.id}</span>
        <strong>{evidence.title}</strong>
        <small>Adicionado por {evidence.createdBy ?? "Lucas"}</small>
        <p>{evidence.description}</p>
        {complementCount > 0 ? <em>{complementCount} complemento(s)</em> : null}
        <div className="tag-line">
          {tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)}
        </div>
        {selected || relationshipDraftSourceNodeId ? (
          <div className="card-relationship-tools">
            {canCompleteRelationship ? (
              <button type="button" onClick={() => createRelationship(id)} title="Relacionar com este card">
                <Plus size={14} /> Relacionar aqui
              </button>
            ) : isRelationshipSource ? (
              <button type="button" onClick={cancelRelationship} title="Cancelar relacionamento">
                <X size={14} /> Cancelar
              </button>
            ) : (
              <button type="button" onClick={() => startRelationship(id)} title="Criar relacionamento">
                <Plus size={14} /> Relacionar
              </button>
            )}
          </div>
        ) : null}
      </div>
      <Handle type="source" position={Position.Right} />
    </article>
  );
});
