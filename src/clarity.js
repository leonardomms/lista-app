/* Microsoft Clarity: só na web, só com o ID do projeto no build e só depois do "Permitir", pedido na tela inicial (logado e sem onboarding).
   A página aparece na gravação (data-clarity-unmask no body, index.html), inclusive itens e nomes de listas.
   Nome de pessoa, e-mail, foto, nome de ambiente, nota fiscal e sugestões levam data-clarity-mask (ou openSheet com {mask:true}).
   O Clarity envia aria-label sem mascarar: nome de pessoa nunca vai em aria-label; use title, que ele apaga. */
import { Capacitor } from "@capacitor/core";
import { openPrivacidade } from "./privacidade.js";

const ID = (import.meta.env.VITE_CLARITY_ID || "").trim();
const KEY = "lista-consent-v2";   // "1" aceitou, "0" recusou, ausente = ainda não perguntou
/* v1: aceite do texto antigo (tudo mascarado). Quem aceitou é perguntado de novo; quem recusou continua recusado. */
const KEY_V1 = "lista-consent-v1";

export const temClarity = () => !!ID && !Capacitor.isNativePlatform();
export const consentiu = () => { try { return localStorage.getItem(KEY) === "1"; } catch(e){ return false; } };

function carregar(){
  /* o endereço vai para o Clarity: espera o token do convite ou do Google sair dele */
  if (/^#e-|id_token/.test(location.hash)) return void setTimeout(carregar, 1000);
  if (window.clarity) return;
  window.clarity = function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };
  window.clarity("consent");
  const s = document.createElement("script");
  s.async = true; s.src = "https://www.clarity.ms/tag/" + encodeURIComponent(ID);
  document.head.appendChild(s);
}

/* desligar apaga os cookies do Clarity e recarrega, para parar a gravação desta tela */
export function setConsent(ok){
  try { localStorage.setItem(KEY, ok ? "1" : "0"); } catch(e){}
  if (ok) return carregar();
  if (window.clarity) { window.clarity("consent", false); setTimeout(() => location.reload(), 200); }
}

export function iniciarClarity(){
  if (!temClarity()) return;
  let v = null; try { v = localStorage.getItem(KEY); } catch(e){ return; }
  if (v === "1") carregar();
}

/* chamado a cada render: o aviso só aparece na tela inicial de quem ainda não respondeu */
export function avisoClarity(naHome){
  const atual = document.querySelector(".consent");
  if (!naHome) { if (atual) atual.remove(); return; }
  if (atual || !temClarity()) return;
  try { if (localStorage.getItem(KEY) !== null || localStorage.getItem(KEY_V1) === "0") return; } catch(e){ return; }
  const el = document.createElement("div");
  el.className = "consent"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Dados de uso");
  el.innerHTML = `<p><strong>Ajude a melhorar o Anota aí</strong><br>Podemos coletar dados sobre como você usa o app? Isso ajuda a gente a deixar tudo melhor. <a href="./privacidade.html" target="_blank">Política de privacidade</a></p>
    <div><button class="btn" data-ok="0">Não, obrigado</button><button class="btn primary" data-ok="1">Permitir</button></div>`;
  el.onclick = e => { if (e.target.closest("a")) { e.preventDefault(); openPrivacidade(); return; } const b = e.target.closest("[data-ok]"); if (!b) return; el.remove(); setConsent(b.dataset.ok === "1"); };
  document.body.appendChild(el);
  document.body.style.setProperty("--consent-h", el.offsetHeight + "px");   // o botão + sobe (styles.css)
}
