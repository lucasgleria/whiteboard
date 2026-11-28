import {
  FileAudio,
  FileImage,
  FileText,
  Folder,
  Link2,
  MapPin,
  StickyNote,
  User,
  Video,
} from "lucide-react";
import { useStoredObjectUrl } from "../../hooks/useStoredObjectUrl";
import { useWorkspaceStore } from "../../store/useWorkspaceStore";
import type { Evidence, EvidenceComplement, EvidenceType } from "../../types";
import { ComplementSection } from "./ComplementSection";

const typeLabels: Record<EvidenceType, string> = {
  text: "Textos",
  image: "Imagens",
  video: "Videos",
  audio: "Audios",
  document: "Documentos",
  link: "Links",
  person: "Pessoas",
  place: "Locais",
  note: "Notas",
};

const typeSingularLabels: Record<EvidenceType, string> = {
  text: "Texto",
  image: "Imagem",
  video: "Video",
  audio: "Audio",
  document: "Documento",
  link: "Link",
  person: "Pessoa",
  place: "Local",
  note: "Nota",
};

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

const order: EvidenceType[] = ["image", "video", "audio", "document", "link", "person", "place", "text", "note"];

export function FolderView({ caseId }: { caseId: string }) {
  const {
    evidence,
    complements,
    search,
    typeFilter,
    addComplement,
    updateComplement,
    updateEvidence,
  } = useWorkspaceStore();
  const query = search.trim().toLowerCase();
  const items = evidence.filter((item) => {
    if (item.caseId !== caseId || item.deletedAt) return false;
    if (typeFilter !== "all" && item.type !== typeFilter) return false;
    if (!query) return true;
    const itemComplements = complements
      .filter((complement) => complement.evidenceId === item.id)
      .map((complement) =>
        `${complement.body} ${complement.createdBy} ${complement.attachmentName ?? ""} ${complement.attachmentType ?? ""}`,
      )
      .join(" ");
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return [item.title, item.description, item.source, item.originalFilename, item.createdBy, tags.join(" "), itemComplements]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });

  const groups = order
    .map((type) => ({ type, items: items.filter((item) => item.type === type) }))
    .filter((group) => group.items.length > 0);

  return (
    <section className="folder-view">
      <header className="folder-head">
        <div>
          <h2>Pastas do caso</h2>
          <p>{items.length} itens organizados por tipo de evidencia</p>
        </div>
      </header>

      {groups.length === 0 ? (
        <div className="folder-empty">
          <Folder size={30} />
          <span>Nenhum item encontrado para os filtros atuais.</span>
        </div>
      ) : (
        <div className="folder-groups">
          {groups.map((group) => (
            <section className="folder-group" key={group.type}>
              <div className="folder-title">
                <Folder size={19} />
                <strong>{typeLabels[group.type]}</strong>
                <span>{group.items.length}</span>
              </div>
              <div className="folder-grid">
                {group.items.map((item) => (
                  <FolderCard
                    key={item.id}
                    item={item}
                    complements={complements.filter((complement) => complement.evidenceId === item.id)}
                    onAddComplement={(draft) => addComplement(item.id, draft)}
                    onUpdateComplement={updateComplement}
                    onUpdateEvidence={updateEvidence}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function FolderCard({
  item,
  complements,
  onAddComplement,
  onUpdateComplement,
  onUpdateEvidence,
}: {
  item: Evidence;
  complements: EvidenceComplement[];
  onAddComplement: Parameters<typeof ComplementSection>[0]["onAdd"];
  onUpdateComplement: Parameters<typeof ComplementSection>[0]["onUpdate"];
  onUpdateEvidence: (id: string, patch: Partial<Evidence>) => void;
}) {
  const Icon = icons[item.type] ?? FileText;
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const assetUrl = useStoredObjectUrl(item.url);
  return (
    <article className="folder-card">
      <div className="folder-preview">
        {item.type === "image" && assetUrl ? <img src={assetUrl} alt="" /> : <Icon size={28} />}
      </div>
      <div className="folder-info">
        <span>{item.id}</span>
        <strong>{item.title}</strong>
        <small>Adicionado por {item.createdBy ?? "Lucas"}</small>
        <p>{item.description || item.originalFilename || "Sem descricao"}</p>
        <dl>
          <div><dt>Fonte</dt><dd>{item.source || "n/a"}</dd></div>
          <div><dt>Tamanho</dt><dd>{formatBytes(item.sizeBytes)}</dd></div>
          <div><dt>Complementos</dt><dd>{complements.length}</dd></div>
        </dl>
        <div className="tag-line">
          {tags.slice(0, 4).map((tag) => <span key={tag}>#{tag}</span>)}
        </div>
      </div>
      {assetUrl ? (
        <a className="folder-open" href={assetUrl} target="_blank" rel="noreferrer">Abrir</a>
      ) : null}
      <details className="folder-edit">
        <summary>Editar informacoes</summary>
        <div className="folder-edit-grid">
          <label>
            Tipo
            <select value={item.type} onChange={(event) => onUpdateEvidence(item.id, { type: event.target.value as EvidenceType })}>
              {order.map((type) => <option key={type} value={type}>{typeSingularLabels[type]}</option>)}
            </select>
          </label>
          <label>
            Titulo
            <input value={item.title} onChange={(event) => onUpdateEvidence(item.id, { title: event.target.value })} />
          </label>
          <label>
            Descricao
            <textarea value={item.description} onChange={(event) => onUpdateEvidence(item.id, { description: event.target.value })} />
          </label>
          <label>
            Fonte
            <input value={item.source} onChange={(event) => onUpdateEvidence(item.id, { source: event.target.value })} />
          </label>
          <label>
            Tags
            <input
              value={tags.join(", ")}
              onChange={(event) =>
                onUpdateEvidence(item.id, {
                  tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
                })
              }
            />
          </label>
          <label>
            Data relacionada
            <input
              type="date"
              value={item.occurredAt?.slice(0, 10) ?? ""}
              onChange={(event) => onUpdateEvidence(item.id, { occurredAt: event.target.value })}
            />
          </label>
        </div>
      </details>
      <details className="folder-complements">
        <summary>Complementos</summary>
        <ComplementSection compact complements={complements} onAdd={onAddComplement} onUpdate={onUpdateComplement} />
      </details>
    </article>
  );
}

function formatBytes(value?: number) {
  if (!value) return "n/a";
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}
