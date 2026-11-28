export function installRuntimeErrorOverlay() {
  const show = (message: string) => {
    const existing = document.querySelector(".runtime-error");
    if (existing) return;

    const root = document.createElement("main");
    root.className = "runtime-error";
    root.innerHTML = `
      <section>
        <strong>Erro ao abrir o quadro</strong>
        <p>${escapeHtml(message)}</p>
        <button type="button">Limpar dados locais e recarregar</button>
      </section>
    `;
    root.querySelector("button")?.addEventListener("click", () => {
      localStorage.removeItem("investigation-whiteboard");
      window.location.reload();
    });
    document.body.appendChild(root);
  };

  window.addEventListener("error", (event) => {
    show(event.error instanceof Error ? event.error.message : event.message);
  });

  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    show(reason instanceof Error ? reason.message : String(reason));
  });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
