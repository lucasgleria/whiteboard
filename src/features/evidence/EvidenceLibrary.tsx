import { useEffect, useMemo, useState } from "react";
import {
  FileAudio,
  FileImage,
  FileText,
  Link2,
  MapPin,
  Eye,
  EyeOff,
  Plus,
  StickyNote,
  Trash2,
  Upload,
  User,
  Video,
} from "lucide-react";
import { hashFile } from "../../services/auth";
import { storeFile } from "../../services/fileStorage";
import { useWorkspaceStore } from "../../store/useWorkspaceStore";
import type { EvidenceType } from "../../types";

const typeLabels: Record<EvidenceType, string> = {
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

export function EvidenceLibrary({ caseId }: { caseId: string }) {
  const {
    evidence,
    complements,
    search,
    typeFilter,
    addEvidence,
    deleteEvidencePermanently,
    toggleEvidenceBoardVisibility,
  } = useWorkspaceStore();
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const open = () => setDialogOpen(true);
    window.addEventListener("open-evidence-dialog", open);
    return () => window.removeEventListener("open-evidence-dialog", open);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return evidence.filter((item) => {
      if (item.caseId !== caseId) return false;
      if (item.deletedAt) return false;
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
  }, [caseId, complements, evidence, search, typeFilter]);

  return (
    <aside className="library-panel">
      <div className="panel-title">
        <span>Biblioteca</span>
        <button title="Adicionar evidencia" onClick={() => setDialogOpen(true)}><Plus size={18} /></button>
      </div>
      <div className="evidence-list">
        {filtered.map((item) => {
          const Icon = icons[item.type] ?? FileText;
          const tags = Array.isArray(item.tags) ? item.tags : [];
          return (
            <article key={item.id} className={item.hiddenOnBoard ? "evidence-row hidden-board" : "evidence-row"}>
              <div className="evidence-icon"><Icon size={18} /></div>
              <div>
                <strong>{item.title}</strong>
                <small>{item.id} - {typeLabels[item.type]}</small>
                <small>Por {item.createdBy ?? "Lucas"}</small>
                <div className="tag-line">
                  {tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)}
                </div>
              </div>
              <div className="evidence-actions">
                <button
                  title={item.hiddenOnBoard ? "Mostrar no whiteboard" : "Ocultar do whiteboard"}
                  onClick={() => toggleEvidenceBoardVisibility(item.id)}
                >
                  {item.hiddenOnBoard ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  className="danger-icon-button"
                  title="Excluir definitivamente"
                  onClick={() => {
                    const confirmed = window.confirm(
                      `Excluir definitivamente "${item.title}"? Esta acao nao pode ser desfeita.`,
                    );
                    if (confirmed) deleteEvidencePermanently(item.id);
                  }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {dialogOpen ? (
        <EvidenceDialog
          caseId={caseId}
          onClose={() => setDialogOpen(false)}
          onAdd={async (draft) => {
            addEvidence(draft);
            setDialogOpen(false);
          }}
        />
      ) : null}
    </aside>
  );
}

type EvidenceDraft = Parameters<ReturnType<typeof useWorkspaceStore.getState>["addEvidence"]>[0];

function EvidenceDialog({
  caseId,
  onClose,
  onAdd,
}: {
  caseId: string;
  onClose: () => void;
  onAdd: (draft: EvidenceDraft) => Promise<void>;
}) {
  const [type, setType] = useState<EvidenceType>("note");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("Nota interna");
  const [tags, setTags] = useState("");
  const [fileInfo, setFileInfo] = useState<Partial<EvidenceDraft>>({});
  const [busy, setBusy] = useState(false);

  async function handleFile(file?: File) {
    if (!file) return;
    setBusy(true);
    const sha256 = await hashFile(file);
    const objectUrl = await storeFile(file);
    const detectedType = detectType(file.type);
    setType(detectedType);
    setTitle((current) => current || file.name);
    setSource("Arquivo recebido");
    setFileInfo({
      originalFilename: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      sha256,
      url: objectUrl,
    });
    setBusy(false);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <form
        className="modal"
        onSubmit={(event) => {
          event.preventDefault();
          void onAdd({
            caseId,
            type,
            title: title.trim() || typeLabels[type],
            description,
            source,
            tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
            ...fileInfo,
          });
        }}
      >
        <div className="modal-head">
          <strong>Nova evidencia</strong>
          <button type="button" onClick={onClose}>Fechar</button>
        </div>
        <label>
          Tipo
          <select value={type} onChange={(event) => setType(event.target.value as EvidenceType)}>
            {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label>
          Arquivo
          <span className="file-input">
            <Upload size={17} />
            <input type="file" onChange={(event) => void handleFile(event.target.files?.[0])} />
          </span>
        </label>
        <label>
          Titulo
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label>
          Descricao / notas
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label>
          Fonte
          <input value={source} onChange={(event) => setSource(event.target.value)} />
        </label>
        <label>
          Tags
          <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="tag1, tag2" />
        </label>
        {fileInfo.sha256 ? <code className="hash-preview">SHA-256 {fileInfo.sha256}</code> : null}
        <button className="primary-button" disabled={busy}>{busy ? "Processando..." : "Adicionar ao quadro"}</button>
      </form>
    </div>
  );
}

function detectType(mime: string): EvidenceType {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf" || mime.includes("document")) return "document";
  return "document";
}
