import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type EdgeMouseHandler,
  type NodeTypes,
  type NodeMouseHandler,
} from "@xyflow/react";
import { EvidenceNode } from "./EvidenceNode";
import { PropertiesPanel } from "./PropertiesPanel";
import { useWorkspaceStore } from "../../store/useWorkspaceStore";

const nodeTypes = { evidence: EvidenceNode } satisfies NodeTypes;

export function BoardView({
  boardId,
}: {
  boardId: string;
}) {
  return (
    <ReactFlowProvider>
      <BoardCanvas boardId={boardId} />
    </ReactFlowProvider>
  );
}

function BoardCanvas({
  boardId,
}: {
  boardId: string;
}) {
  const {
    evidence,
    nodesByBoard,
    edgesByBoard,
    onNodesChange,
    onEdgesChange,
    connectNodes,
    selectNode,
    selectEdge,
  } = useWorkspaceStore();
  const { setCenter } = useReactFlow();

  const nodes = nodesByBoard[boardId] ?? [];
  const visibleEvidenceIds = new Set(
    evidence.filter((item) => !item.deletedAt && !item.hiddenOnBoard).map((item) => item.id),
  );
  const visibleNodes = nodes.filter((node) => visibleEvidenceIds.has(node.data?.evidenceId));
  const visibleNodeIds = new Set(visibleNodes.map((node) => node.id));
  const styledEdges = (edgesByBoard[boardId] ?? [])
    .filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target))
    .map((edge) => ({
    ...edge,
    label: edge.data?.label ?? edge.label,
    type: "smoothstep",
    animated: true,
  }));

  const handleNodeClick: NodeMouseHandler = (_, node) => selectNode(node.id);
  const handleEdgeClick: EdgeMouseHandler = (_, edge) => selectEdge(edge.id);
  const boardItems = visibleNodes
    .map((node) => ({ node, evidence: evidence.find((item) => item.id === node.data?.evidenceId) }))
    .filter((item) => item.evidence);

  return (
    <section className="board-shell">
      <div className="board-mobile-index">
        <div className="board-index-head">
          <strong>Itens no quadro</strong>
        </div>
        <div>
          {boardItems.map(({ node, evidence: item }) => (
            <button
              key={node.id}
              onClick={() => {
                selectNode(node.id);
                void setCenter(node.position.x + 110, node.position.y + 80, { zoom: 1.08, duration: 320 });
              }}
            >
              <span>{item?.id}</span>
              <strong>{item?.title}</strong>
            </button>
          ))}
        </div>
      </div>
        <div className="flow-surface">
          {visibleNodes.length === 0 ? (
            <div className="board-empty-state">
              <strong>Nenhum item neste quadro</strong>
              <span>Abra a Biblioteca para inserir novas evidencias neste quadro.</span>
            </div>
          ) : null}
          <ReactFlow
            nodes={visibleNodes}
            edges={styledEdges}
            nodeTypes={nodeTypes}
            onNodesChange={(changes) => onNodesChange(boardId, changes)}
            onEdgesChange={(changes) => onEdgesChange(boardId, changes)}
            onConnect={(connection) => connectNodes(boardId, connection)}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onPaneClick={() => {
              selectNode(undefined);
              selectEdge(undefined);
            }}
            fitView
          >
            <Background gap={18} color="#2f3848" />
            <Controls />
            <MiniMap pannable zoomable nodeStrokeWidth={3} />
          </ReactFlow>
        </div>
        <PropertiesPanel boardId={boardId} />
    </section>
  );
}
