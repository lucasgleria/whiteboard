import { useEffect, useState } from "react";
import {
  Archive,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Filter,
  FolderOpen,
  FolderPlus,
  LogOut,
  MoreHorizontal,
  Network,
  PanelLeft,
  Search,
} from "lucide-react";
import { BoardView } from "./features/board/BoardView";
import { EvidenceLibrary } from "./features/evidence/EvidenceLibrary";
import { FolderView } from "./features/evidence/FolderView";
import {
  isRemoteWorkspaceEnabled,
  loadWorkspaceSnapshot,
  subscribeWorkspaceSnapshot,
} from "./services/remoteWorkspace";
import { login, logout } from "./services/auth";
import { applyWorkspaceSnapshot, useWorkspaceStore } from "./store/useWorkspaceStore";
import type { AppUser } from "./types";

export function App() {
  const [authenticatedUser, setAuthenticatedUser] = useState<AppUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    logout().finally(() => {
      localStorage.removeItem("iw-authenticated");
      sessionStorage.removeItem("iw-authenticated");
      setChecking(false);
    });
  }, []);

  if (checking) return <div className="boot">Carregando</div>;

  if (!authenticatedUser) {
    return (
      <LoginScreen
        onSuccess={(user) => {
          void hydrateAfterLogin(user).then(() => setAuthenticatedUser(user));
        }}
      />
    );
  }

  return <Workspace user={authenticatedUser} onLogout={() => {
    localStorage.removeItem("iw-authenticated");
    sessionStorage.removeItem("iw-authenticated");
    void logout();
    setAuthenticatedUser(null);
  }} />;

  async function hydrateAfterLogin(user: AppUser) {
    localStorage.removeItem("iw-authenticated");
    if (!isRemoteWorkspaceEnabled()) {
      useWorkspaceStore.getState().setCurrentUser(user);
      return;
    }

    const snapshot = await loadWorkspaceSnapshot().catch(() => undefined);
    if (snapshot && Array.isArray(snapshot.cases)) {
      applyWorkspaceSnapshot({ ...snapshot, currentUser: user });
    } else {
      useWorkspaceStore.getState().setCurrentUser(user);
    }
  }
}

function LoginScreen({ onSuccess }: { onSuccess: (user: AppUser) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const ok = await login(username, password);
    setBusy(false);
    if (ok) onSuccess(ok);
    else setError("Credenciais invalidas.");
  }

  return (
    <main className="login-shell">
      <section className="login-welcome">
        <span>Clube do Livro</span>
        <h1>Um canto tranquilo para leitores voltarem ao seu lugar.</h1>
        <p>Entre na sala reservada do clube para acompanhar leituras, guardar anotacoes e continuar conversas entre capitulos.</p>
        <div className="login-shelf">
          <span>Leituras da semana</span>
          <span>Notas compartilhadas</span>
          <span>Encontros reservados</span>
        </div>
      </section>
      <section className="login-panel">
        <div className="brand-mark"><BookOpen size={26} /></div>
        <h2>Área dos leitores</h2>
        <p>Acesse sua mesa no clube.</p>
        <form onSubmit={handleSubmit} className="login-form">
          <label>
            Nome de leitor
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" />
          </label>
          <label>
            Senha do clube
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <div className="form-error">Nao encontramos essa carteirinha.</div> : null}
          <button className="primary-button" disabled={busy}>{busy ? "Abrindo..." : "Entrar no clube"}</button>
        </form>
      </section>
    </main>
  );
}

function Workspace({ user, onLogout }: { user: AppUser; onLogout: () => void }) {
  const {
    cases,
    boards,
    evidence,
    selectedCaseId,
    selectedBoardId,
    search,
    typeFilter,
    saveState,
    createCase,
    archiveCase,
    duplicateCase,
    setSelectedCase,
    setSearch,
    setTypeFilter,
  } = useWorkspaceStore();
  const [caseTitle, setCaseTitle] = useState("");
  const [activeView, setActiveView] = useState<"board" | "folders">("board");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [topbarOpen, setTopbarOpen] = useState(() => typeof window === "undefined" ? true : window.innerWidth > 760);

  useEffect(() => {
    if (!isRemoteWorkspaceEnabled()) return undefined;
    return subscribeWorkspaceSnapshot((snapshot) => applyWorkspaceSnapshot({ ...snapshot, currentUser: user }));
  }, [user]);

  const activeCases = cases.filter((item) => item.status === "active");
  const selectedCase = cases.find((item) => item.id === selectedCaseId) ?? activeCases[0];
  const selectedBoard = boards.find((item) => item.id === selectedBoardId);
  const caseEvidence = evidence.filter((item) => item.caseId === selectedCase?.id && !item.deletedAt);
  const stats = {
    evidenceCount: caseEvidence.length,
    tags: new Set(caseEvidence.flatMap((item) => Array.isArray(item.tags) ? item.tags : [])).size,
  };

  return (
    <main className="app-shell">
      <aside className="case-sidebar">
        <div className="sidebar-head">
          <strong>Casos</strong>
          <button title="Criar caso" onClick={() => {
            if (!caseTitle.trim()) return;
            createCase(caseTitle.trim());
            setCaseTitle("");
          }}>
            <FolderPlus size={18} />
          </button>
        </div>
        <div className="case-create">
          <input placeholder="Novo caso" value={caseTitle} onChange={(event) => setCaseTitle(event.target.value)} />
        </div>
        <div className="case-list">
          {activeCases.map((item) => (
            <button
              key={item.id}
              className={item.id === selectedCase?.id ? "case-item active" : "case-item"}
              onClick={() => setSelectedCase(item.id)}
            >
              <span>{item.title}</span>
              <small>{item.description || "Sem descricao"}</small>
            </button>
          ))}
        </div>
      </aside>

      <section className={libraryOpen ? "workspace" : "workspace library-closed"}>
        {topbarOpen ? (
          <header className="topbar">
            <div className="title-block">
              <h1>{selectedCase?.title ?? "Sem caso"}</h1>
              <span>{selectedBoard?.title ?? "Nenhum quadro"}</span>
            </div>
            <select
              className="mobile-case-picker"
              value={selectedCase?.id ?? ""}
              onChange={(event) => setSelectedCase(event.target.value)}
            >
              {activeCases.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
            <div className="search-box">
              <Search size={17} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar evidencias" />
            </div>
            <div className="filter-box">
              <Filter size={17} />
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}>
                <option value="all">Todos</option>
                <option value="text">Texto</option>
                <option value="image">Imagem</option>
                <option value="video">Video</option>
                <option value="audio">Audio</option>
                <option value="document">Documento</option>
                <option value="link">Link</option>
                <option value="person">Pessoa</option>
                <option value="place">Local</option>
                <option value="note">Nota</option>
              </select>
            </div>
            <div className={`save-state ${saveState}`}>
              {saveState === "saving" ? "Salvando..." : saveState === "error" ? "Erro ao salvar" : "Salvo"}
            </div>
            <div className="user-chip">{user}</div>
            <button className="logout-button" title="Sair" onClick={onLogout}>
              <LogOut size={17} /> <span>Sair</span>
            </button>
            <button title="Ocultar barra" onClick={() => setTopbarOpen(false)}><ChevronUp size={18} /></button>
            <details className="action-menu">
              <summary title="Mais acoes"><MoreHorizontal size={18} /></summary>
              <div>
                <button onClick={() => selectedCase && duplicateCase(selectedCase.id)}><Copy size={17} /> Duplicar caso</button>
                <button onClick={() => selectedCase && archiveCase(selectedCase.id)}><Archive size={17} /> Arquivar caso</button>
              </div>
            </details>
          </header>
        ) : (
          <button className="topbar-restore" onClick={() => setTopbarOpen(true)}>
            <ChevronDown size={17} />
            <span>{selectedCase?.title ?? "Caso"} - buscar e filtrar</span>
          </button>
        )}

        <nav className="view-tabs" aria-label="Visualizacao">
          <button className={libraryOpen ? "active library-tab" : "library-tab"} onClick={() => setLibraryOpen((open) => !open)}>
            <PanelLeft size={17} /> Biblioteca
          </button>
          <button className={activeView === "board" ? "active" : ""} onClick={() => setActiveView("board")}>
            <Network size={17} /> Whiteboard
          </button>
          <button className={activeView === "folders" ? "active" : ""} onClick={() => setActiveView("folders")}>
            <FolderOpen size={17} /> Pastas
          </button>
          <details className="summary-menu">
            <summary>{stats.evidenceCount} itens</summary>
            <div>
              <span>{stats.evidenceCount} evidencias ativas</span>
              <span>{stats.tags} tags</span>
              <span>Autosave local ativo</span>
              <span>Arquivos privados no Worker/R2</span>
            </div>
          </details>
        </nav>

        <div className="main-grid">
          {libraryOpen ? <EvidenceLibrary caseId={selectedCase?.id ?? ""} /> : null}
          {activeView === "board" ? (
            <BoardView boardId={selectedBoardId} />
          ) : (
            <FolderView caseId={selectedCase?.id ?? ""} />
          )}
        </div>
      </section>
    </main>
  );
}
