import { useState } from "react";
import { Check, ImagePlus, MessageSquarePlus, Pencil, Video, X } from "lucide-react";
import { useStoredObjectUrl } from "../../hooks/useStoredObjectUrl";
import { hashFile } from "../../services/auth";
import { storeFile } from "../../services/fileStorage";
import type { EvidenceComplement } from "../../types";

type ComplementDraft = {
  body: string;
  attachmentType?: "image" | "video";
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentSizeBytes?: number;
  attachmentSha256?: string;
  attachmentUrl?: string;
};

export function ComplementSection({
  complements,
  onAdd,
  onUpdate,
  compact = false,
}: {
  complements: EvidenceComplement[];
  onAdd: (draft: ComplementDraft) => void;
  onUpdate?: (id: string, patch: Partial<Pick<EvidenceComplement, "body">>) => void;
  compact?: boolean;
}) {
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<Omit<ComplementDraft, "body">>({});
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string>();
  const [editBody, setEditBody] = useState("");

  async function handleFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) return;

    setBusy(true);
    const attachmentType = file.type.startsWith("image/") ? "image" : "video";
    setAttachment({
      attachmentType,
      attachmentName: file.name,
      attachmentMimeType: file.type,
      attachmentSizeBytes: file.size,
      attachmentSha256: await hashFile(file),
      attachmentUrl: await storeFile(file),
    });
    setBusy(false);
  }

  return (
    <section className={compact ? "complement-box compact" : "complement-box"}>
      <div className="complement-head">
        <strong>Complementos</strong>
        <span>{complements.length}</span>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAdd({ body, ...attachment });
          setBody("");
          setAttachment({});
        }}
      >
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Adicionar texto, imagem ou video"
        />
        <label className="complement-file">
          {attachment.attachmentType === "video" ? <Video size={16} /> : <ImagePlus size={16} />}
          <span>{attachment.attachmentName ?? "Anexar imagem/video"}</span>
          <input accept="image/*,video/*" type="file" onChange={(event) => void handleFile(event.target.files?.[0])} />
        </label>
        {attachment.attachmentSha256 ? (
          <code className="attachment-hash">SHA-256 {attachment.attachmentSha256}</code>
        ) : null}
        <button disabled={busy || (!body.trim() && !attachment.attachmentUrl)}>
          <MessageSquarePlus size={16} /> {busy ? "Processando..." : "Adicionar"}
        </button>
      </form>
      <div className="complement-list">
        {complements.map((item) => {
          const editing = editingId === item.id;

          return (
            <article key={item.id}>
              <div className="complement-item-head">
                <small>{item.createdBy} - {formatDate(item.createdAt)}</small>
                {onUpdate ? (
                  <button
                    type="button"
                    title="Editar complemento"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditBody(item.body);
                    }}
                  >
                    <Pencil size={14} />
                  </button>
                ) : null}
              </div>
              {editing ? (
                <div className="complement-edit">
                  <textarea value={editBody} onChange={(event) => setEditBody(event.target.value)} />
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate?.(item.id, { body: editBody });
                        setEditingId(undefined);
                        setEditBody("");
                      }}
                    >
                      <Check size={15} /> Salvar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(undefined);
                        setEditBody("");
                      }}
                    >
                      <X size={15} /> Cancelar
                    </button>
                  </div>
                </div>
              ) : item.body ? (
                <p>{item.body}</p>
              ) : null}
              <ComplementAttachment item={item} />
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ComplementAttachment({ item }: { item: EvidenceComplement }) {
  const url = useStoredObjectUrl(item.attachmentUrl);

  if (!item.attachmentUrl || !item.attachmentType) return null;

  if (item.attachmentType === "image") {
    return <img className="complement-attachment" src={url} alt={item.attachmentName ?? ""} />;
  }

  return (
    <video className="complement-attachment" src={url} controls preload="metadata" />
  );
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
