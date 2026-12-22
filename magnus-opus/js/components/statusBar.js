/**
 * Controla o badge de status no cabeçalho e o banner de feedback
 * com suporte aos estados: idle, loading, success e error.
 */
const STATE_LABELS = {
  idle: "Sistema pronto",
  loading: "Carregando...",
  success: "Operação concluída",
  error: "Atenção"
};

const STATE_ICONS = {
  loading: "◌",
  success: "✓",
  error: "!"
};

export function createStatusController() {
  const badge = document.getElementById("status-badge");
  const badgeText = document.getElementById("status-badge-text");
  const banner = document.getElementById("feedback-banner");
  const bannerIcon = document.getElementById("feedback-icon");
  const bannerMessage = document.getElementById("feedback-message");
  const closeBtn = document.getElementById("feedback-close");

  function setStatus(state, message = "", badgeLabel = "") {
    const safeState = ["idle", "loading", "success", "error"].includes(state)
      ? state
      : "idle";

    badge.dataset.state = safeState;
    badgeText.textContent = badgeLabel || STATE_LABELS[safeState];

    if (safeState === "idle" || !message) {
      banner.hidden = true;
      banner.dataset.state = "idle";
      bannerMessage.textContent = "";
      bannerIcon.textContent = "";
      return;
    }

    banner.hidden = false;
    banner.dataset.state = safeState;
    bannerIcon.textContent = STATE_ICONS[safeState] || "";
    bannerMessage.textContent = message;
  }

  closeBtn.addEventListener("click", () => {
    setStatus("idle");
  });

  return { setStatus };
}
