/* Estado da rede e selo "offline". Sem dependências, para poder ser importado de qualquer módulo. */
export const rede = {down: false};   // true quando uma chamada ao Supabase falhou por falta de conexão

export const online = () => navigator.onLine !== false && !rede.down;

/* falha de conexão (e não uma recusa do servidor): sem código do Postgres/PostgREST e com cara de rede, ou 502-504 */
export function isNetErr(e){
  if (!e) return false;
  const m = String(e.message || e), st = e.status;
  if (st === 0 || (st >= 502 && st <= 504)) return true;
  return !e.code && /fetch|network|timeout|load failed|abort|conex/i.test(m);
}

/* faixa no rodapé, como no YouTube: "Sem conexão" fica enquanto estiver offline; ao voltar, "Conectado novamente" (verde) por ~2,5 s */
let estavaOffline = false, voltouT = 0;
/* a faixa empurra o conteúdo: --off-h (altura da faixa) é somado ao "bottom" dos elementos fixos no rodapé */
function mostrar(el, on){
  el.hidden = !on;
  document.documentElement.style.setProperty("--off-h", on ? el.offsetHeight + "px" : "0px");
}
export function atualizarSelo(){
  const el = document.getElementById("offNote");
  if (!el) return;
  const off = !online();
  if (off) { clearTimeout(voltouT); estavaOffline = true; el.textContent = "Sem conexão"; el.className = "off-note off"; mostrar(el, true); return; }
  if (estavaOffline) {
    estavaOffline = false; clearTimeout(voltouT);
    el.textContent = "Conectado novamente"; el.className = "off-note on"; mostrar(el, true);
    voltouT = setTimeout(() => mostrar(el, false), 2500);
    return;
  }
  if (!el.classList.contains("on")) mostrar(el, false);   // "Conectado novamente" já tem timer próprio; chamadas repetidas não mexem nele
}
export function redeCaiu(){ if (!rede.down) { rede.down = true; atualizarSelo(); } }
export function redeOk(){ if (rede.down) { rede.down = false; } atualizarSelo(); }

window.addEventListener("offline", atualizarSelo);
window.addEventListener("online", atualizarSelo);
