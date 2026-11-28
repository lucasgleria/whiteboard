import type {
  Board,
  Evidence,
  EvidenceComplement,
  InvestigationCase,
  WhiteboardEdge,
  WhiteboardNode,
} from "../types";

const now = new Date().toISOString();

export const seedCases: InvestigationCase[] = [
  {
    id: "case-001",
    title: "Investigacao A",
    description: "Caso inicial para organizar evidencias, pessoas, locais e relacoes.",
    status: "active",
    createdAt: now,
    updatedAt: now,
  },
];

export const seedBoards: Board[] = [
  {
    id: "board-001",
    caseId: "case-001",
    title: "Quadro principal",
    description: "Mapa visual das evidencias do caso.",
    updatedAt: now,
  },
];

export const seedEvidence: Evidence[] = [
  {
    id: "EV-000001",
    caseId: "case-001",
    type: "person",
    title: "Pessoa A",
    description: "Contato central associado a fotos e documentos.",
    source: "Arquivo recebido",
    tags: ["pessoa", "prioridade"],
    collectedAt: now,
    createdBy: "Lucas",
  },
  {
    id: "EV-000002",
    caseId: "case-001",
    type: "image",
    title: "Camera estacionamento",
    description: "Imagem adicionada como exemplo de evidencia visual.",
    source: "Captura propria",
    tags: ["imagem", "veiculo"],
    collectedAt: now,
    createdBy: "Jessica",
  },
  {
    id: "EV-000003",
    caseId: "case-001",
    type: "note",
    title: "Verificar relacao",
    description: "Conferir se a pessoa aparece no arquivo de imagem e no documento anexado.",
    source: "Nota interna",
    tags: ["nota"],
    collectedAt: now,
    createdBy: "Gabriela",
  },
];

export const seedComplements: EvidenceComplement[] = [
  {
    id: "comp-001",
    evidenceId: "EV-000001",
    body: "Conferir se ha outros registros associados a esta pessoa.",
    createdBy: "Matheus",
    createdAt: now,
  },
];

export const seedNodes: WhiteboardNode[] = [
  {
    id: "node-001",
    type: "evidence",
    position: { x: 80, y: 90 },
    data: { evidenceId: "EV-000001" },
  },
  {
    id: "node-002",
    type: "evidence",
    position: { x: 380, y: 120 },
    data: { evidenceId: "EV-000002" },
  },
  {
    id: "node-003",
    type: "evidence",
    position: { x: 240, y: 360 },
    data: { evidenceId: "EV-000003" },
  },
];

export const seedEdges: WhiteboardEdge[] = [
  {
    id: "edge-001",
    source: "node-001",
    target: "node-002",
    label: "aparece em",
    data: { label: "aparece em", relationType: "aparece em" },
  },
  {
    id: "edge-002",
    source: "node-003",
    target: "node-001",
    label: "relacionado a",
    data: { label: "relacionado a", relationType: "Relacionado a" },
  },
];
