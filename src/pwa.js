/* Versão web instalável (Android e Linux): registra o service worker e imita o botão Voltar do app. */
import { S, $ } from "./estado.js";
import { closeSheet, goHome } from "./ui.js";
import { fecharFoto } from "./fotos.js";

/* "Instalar app": só no navegador que oferece instalação (Chrome, Edge) e com o app ainda não instalado.
   Fechar o convite da tela inicial vale para o aparelho; a opção continua no menu do avatar. */
const LS_INSTALAR = "lista-instalar-fechado";
let pedido = null;
export const podeInstalar = () => !!pedido;

function mostrarConvite() {
  let fechado = false; try { fechado = localStorage.getItem(LS_INSTALAR) === "1"; } catch(e){}
  $("instalar").hidden = !pedido || fechado;
}

export async function instalar() {
  const p = pedido; if (!p) return;
  pedido = null; mostrarConvite();   // o pedido do navegador só serve uma vez
  try { await p.prompt(); } catch(e){}
}

function prepararInstalacao() {
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); pedido = e; mostrarConvite(); });
  addEventListener("appinstalled", () => { pedido = null; mostrarConvite(); });
  $("instalarBtn").onclick = instalar;
  $("instalarFechar").onclick = () => { try { localStorage.setItem(LS_INSTALAR, "1"); } catch(e){} $("instalar").hidden = true; };
}

export function iniciarPwa() {
  prepararInstalacao();
  if (import.meta.env.PROD && "serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  if (!matchMedia("(display-mode: standalone)").matches) return;
  /* instalado: Voltar fecha a folha; senão volta da lista para o início; senão sai.
     A entrada extra no histórico precisa nascer de um toque, ou o Chrome a ignora. */
  const guardar = () => { if (!(history.state && history.state.guarda)) history.pushState({guarda: true}, ""); };
  addEventListener("pointerdown", guardar, true);
  addEventListener("popstate", () => {
    if (fecharFoto()) guardar();
    else if (!$("sheet").hidden) { closeSheet(); guardar(); }
    else if (S.view === "list") { goHome(); guardar(); }
    else history.back();
  });
}
