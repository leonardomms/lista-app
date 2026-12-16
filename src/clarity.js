/* Microsoft Clarity: só na web, só com o ID do projeto no build e só depois do "Ok" na primeira abertura.
   A página inteira é mascarada (data-clarity-mask no body, index.html). O Clarity envia aria-label sem mascarar:
   texto da pessoa (nomes, itens, listas) nunca vai em aria-label; use title, que ele apaga. */
import { Capacitor } from "@capacitor/core";

const ID = (import.meta.env.VITE_CLARITY_ID || "").trim();
const KEY = "lista-consent-v1";   // "1" aceitou, "0" recusou, ausente = ainda não perguntou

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
  if (v === "1") return carregar();
  if (v === "0") return;
  const el = document.createElement("div");
  el.className = "consent"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Dados de uso");
  el.innerHTML = `<p>Coletamos dados de uso anônimos para melhorar o app. <a href="./privacidade.html" target="_blank">Política de privacidade</a></p>
    <div><button class="btn" data-ok="0">Não, obrigado</button><button class="btn primary" data-ok="1">Ok</button></div>`;
  el.onclick = e => { const b = e.target.closest("[data-ok]"); if (!b) return; el.remove(); setConsent(b.dataset.ok === "1"); };
  document.body.appendChild(el);
}
