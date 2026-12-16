/* Política de privacidade numa folha. O texto é o de public/privacidade.html (fonte única; a página continua no ar). */
import pagina from "../public/privacidade.html?raw";
import { openSheet, closeSheet } from "./ui.js";

/* os subtítulos e parágrafos da página, sem o título e sem o "Voltar ao app" */
const texto = () => [...new DOMParser().parseFromString(pagina, "text/html").querySelectorAll("h2, p")]
  .filter(p => !p.querySelector('a[href="./"]'))
  .map(p => { p.querySelectorAll("a").forEach(a => { a.target = "_blank"; a.rel = "noopener"; }); return p.outerHTML; }).join("");

export function openPrivacidade(){
  openSheet(`<div class="sh-head"><h4>Privacidade</h4><button class="sh-back" data-act="close" aria-label="Fechar">×</button></div><div class="priv">${texto()}</div>`, body => {
    body.onclick = e => { if (e.target.closest('[data-act="close"]')) closeSheet(); };
  });
}
