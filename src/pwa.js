/* Versão web instalável (Android e Linux): registra o service worker e imita o botão Voltar do app. */
import { S, $ } from "./estado.js";
import { closeSheet, goHome } from "./ui.js";

export function iniciarPwa() {
  if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  if (!matchMedia("(display-mode: standalone)").matches) return;
  /* instalado: Voltar fecha a folha; senão volta da lista para o início; senão sai.
     A entrada extra no histórico precisa nascer de um toque, ou o Chrome a ignora. */
  const guardar = () => { if (!(history.state && history.state.guarda)) history.pushState({guarda: true}, ""); };
  addEventListener("pointerdown", guardar, true);
  addEventListener("popstate", () => {
    if (!$("sheet").hidden) { closeSheet(); guardar(); }
    else if (S.view === "list") { goHome(); guardar(); }
    else history.back();
  });
}
