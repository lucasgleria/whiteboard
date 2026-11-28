import { ExternalLink, RotateCcw, Trash2 } from "lucide-react";
import { useStoredObjectUrl } from "../../hooks/useStoredObjectUrl";
import { ComplementSection } from "../evidence/ComplementSection";
import { useWorkspaceStore } from "../../store/useWorkspaceStore";
import type { AuditEvent, EvidenceType } from "../../types";

const evidenceTypeOptions: Array<{ value: EvidenceType; label: string }> = [
  { value: "text", label: "Texto" },
  { value: "image", label: "Imagem" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "document", label: "Documento" },
  { value: "link", label: "Link" },
  { value: "person", label: "Pessoa" },
  { value: "place", label: "Local" },
  { value: "note", label: "Nota" },
];

export function PropertiesPanel({ boardId }: { boardId: string }) {
  const {
    evidence,
    complements,
    auditEvents,
    nodesByBoard,
    edgesByBoard,
    selectedNodeId,
    selectedEdgeId,
    updateEvidence,
    updateEdge,
    addComplement,
    updateComplement,
    softDeleteEvidence,
    restoreEvidence,
  } = useWorkspaceStore();

  const selectedNode = (nodesByBoard[boardId] ?? []).find((node) => node.id === selectedNodeId);
  const selectedEvidence = evidence.find((item) => item.id === selectedNode?.data?.evidenceId);
  const selectedEdge = (edgesByBoard[boardId] ?? []).find((edge) => edge.id === selectedEdgeId);
  const selectedComplements = complements.filter((item) => item.evidenceId === selectedEvidence?.id);
  const selectedComplementIds = new Set(selectedComplements.map((item) => item.id));
  const selectedEvidenceAudit = auditEvents
    .filter((event) =>
      event.entityId === selectedEvidence?.id ||
      (event.entityType === "complement" && selectedComplementIds.has(event.entityId))
    )
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
  const selectedEdgeAudit = auditEvents
    .filter((event) => event.entityType === "edge" && event.entityId === selectedEdge?.id)
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());
  const selectedEvidenceUrl = useStoredObjectUrl(selectedEvidence?.url);

  if (selectedEdge) {
    return (
      <aside className="properties-panel">
        <h2>Relacao</h2>
        <label>
          Titulo
          <input
            value={selectedEdge.data?.label ?? ""}
            onChange={(event) => updateEdge(boardId, selectedEdge.id, { label: event.target.value })}
          />
        </label>
        <label>
          Tipo
          <select
            value={selectedEdge.data?.relationType ?? "Relacionado a"}
            onChange={(event) => updateEdge(boardId, selectedEdge.id, { relationType: event.target.value })}
          >
            <option>Relacionado a</option>
            <option>conhece</option>
            <option>pertence a</option>
            <option>aparece em</option>
            <option>citado em</option>
            <option>ocorreu em</option>
            <option>antes de</option>
            <option>depois de</option>
          </select>
        </label>
        <label>
          Descricao
          <textarea
            value={selectedEdge.data?.description ?? ""}
            onChange={(event) => updateEdge(boardId, selectedEdge.id, { description: event.target.value })}
          />
        </label>
        <AuditTrail events={selectedEdgeAudit} />
      </aside>
    );
  }

  if (!selectedEvidence) {
    return (
      <aside className="properties-panel empty">
        <h2>Propriedades</h2>
        <p>Selecione um card ou uma conexao para editar metadados.</p>
      </aside>
    );
  }

  return (
    <aside className="properties-panel">
      <h2>Propriedades</h2>
      <span className="evidence-id">{selectedEvidence.id}</span>
      <span className="author-chip">Adicionado por {selectedEvidence.createdBy ?? "Lucas"}</span>
      <label>
        Tipo
        <select
          value={selectedEvidence.type}
          onChange={(event) => updateEvidence(selectedEvidence.id, { type: event.target.value as EvidenceType })}
        >
          {evidenceTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </label>
      <label>
        Titulo
        <input
          value={selectedEvidence.title}
          onChange={(event) => updateEvidence(selectedEvidence.id, { title: event.target.value })}
        />
      </label>
      <label>
        Descricao
        <textarea
          value={selectedEvidence.description}
          onChange={(event) => updateEvidence(selectedEvidence.id, { description: event.target.value })}
        />
      </label>
      <label>
        Fonte
        <input
          value={selectedEvidence.source}
          onChange={(event) => updateEvidence(selectedEvidence.id, { source: event.target.value })}
        />
      </label>
      <label>
        Tags
        <input
          value={(Array.isArray(selectedEvidence.tags) ? selectedEvidence.tags : []).join(", ")}
          onChange={(event) =>
            updateEvidence(selectedEvidence.id, {
              tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
            })
          }
        />
      </label>
      <label>
        Data relacionada
        <input
          type="date"
          value={selectedEvidence.occurredAt?.slice(0, 10) ?? ""}
          onChange={(event) => updateEvidence(selectedEvidence.id, { occurredAt: event.target.value })}
        />
      </label>
      {selectedEvidence.originalFilename !== undefined ? (
        <label>
          Nome do arquivo
          <input
            value={selectedEvidence.originalFilename}
            onChange={(event) => updateEvidence(selectedEvidence.id, { originalFilename: event.target.value })}
          />
        </label>
      ) : null}
      <div className="meta-grid">
        <span>MIME</span><strong>{selectedEvidence.mimeType ?? "n/a"}</strong>
        <span>Tamanho</span><strong>{formatBytes(selectedEvidence.sizeBytes)}</strong>
        <span>SHA-256</span><code>{selectedEvidence.sha256 ?? "n/a"}</code>
      </div>
      {selectedEvidenceUrl ? (
        <a className="asset-link" href={selectedEvidenceUrl} target="_blank" rel="noreferrer">
          <ExternalLink size={16} /> Abrir arquivo
        </a>
      ) : null}
      <ComplementBox
        complements={selectedComplements}
        onAdd={(draft) => addComplement(selectedEvidence.id, draft)}
        onUpdate={updateComplement}
      />
      <AuditTrail events={selectedEvidenceAudit} />
      <button
        className="danger-button"
        onClick={() => selectedEvidence.deletedAt ? restoreEvidence(selectedEvidence.id) : softDeleteEvidence(selectedEvidence.id)}
      >
        {selectedEvidence.deletedAt ? <RotateCcw size={16} /> : <Trash2 size={16} />}
        {selectedEvidence.deletedAt ? "Restaurar" : "Mover para lixeira"}
      </button>
    </aside>
  );
}

function ComplementBox(props: Parameters<typeof ComplementSection>[0]) {
  return <ComplementSection {...props} />;
}

function AuditTrail({ events }: { events: AuditEvent[] }) {
  return (
    <section className="audit-trail">
      <div className="audit-head">
        <strong>Historico</strong>
        <span>{events.length}</span>
      </div>
      {events.length === 0 ? (
        <p>Nenhuma edicao registrada ainda.</p>
      ) : (
        <div className="audit-list">
          {events.slice(0, 30).map((event) => (
            <article key={event.id}>
              <strong>{event.createdBy}</strong>
              <span>{formatAuditText(event)}</span>
              <small>{formatDate(event.createdAt)}</small>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function formatAuditText(event: AuditEvent) {
  if (event.action === "created") return `adicionou ${event.field ?? "item"}: ${event.nextValue || "sem texto"}`;
  if (event.action === "deleted") return "moveu o item para a lixeira";
  if (event.action === "restored") return "restaurou o item";
  return `alterou ${event.field ?? "campo"}: ${event.previousValue || "vazio"} -> ${event.nextValue || "vazio"}`;
}

function formatBytes(value?: number) {
  if (!value) return "n/a";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "data invalida";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
