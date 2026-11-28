import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = {
  children: ReactNode;
};

type State = {
  error?: Error;
};

export class ErrorBoundary extends Component<Props, State> {
  state: State = {};

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Application error", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <main className="runtime-error">
        <section>
          <strong>Erro ao abrir o quadro</strong>
          <p>{this.state.error.message}</p>
          <button
            onClick={() => {
              localStorage.removeItem("investigation-whiteboard");
              window.location.reload();
            }}
          >
            Limpar dados locais e recarregar
          </button>
        </section>
      </main>
    );
  }
}
