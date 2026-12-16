/* Primeiro acesso sem ambiente (quem vem por convite não passa por aqui): criar o ambiente, convidar e criar a primeira lista. */
import { S, $, esc } from "./estado.js";
import { createEnv, switchEnv, openHelp, envName } from "./ambientes.js";
import { createList, render } from "./ui.js";
import { ilustra } from "./ilustracoes.js";

export function showOnboarding(){
  if (document.querySelector(".onb")) return;
  const el = document.createElement("div");
  el.className = "onb";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Primeiros passos");
  document.body.appendChild(el);
  const passo = (desenho, titulo, texto, acoes) => {
    el.innerHTML = `${ilustra(desenho)}<h2>${titulo}</h2><p>${texto}</p>${acoes}`;
  };
  const criar = () => {
    passo("casa", "Crie um ambiente",
      "É onde ficam suas listas. Pode ser sua casa, a república ou o churrasco da firma.",
      `<form id="onbForm"><input id="onbNome" maxlength="40" autocomplete="off" placeholder="Ex.: Minha casa" aria-label="Nome do ambiente"><button class="btn primary lg" type="submit">Criar ambiente</button></form>`);
    $("onbForm").onsubmit = async e => {
      e.preventDefault();
      const btn = e.target.querySelector("button"); btn.disabled = true;
      const id = await createEnv($("onbNome").value);   // vazio vira "Minha casa"; sem rede, createEnv avisa
      if (!id) { btn.disabled = false; return; }
      switchEnv(id); convidar();
    };
  };
  const convidar = () => {
    passo("convite", "Convide alguém",
      `As pessoas entram em “<span data-clarity-mask="true">${esc(envName(S.env))}</span>” pelo link que você enviar.`,
      `<div class="onb-acoes"><button class="btn primary lg" data-onb="chamar">Convidar pelo WhatsApp</button><button class="btn lg" data-onb="seguir">Agora não</button></div>`);
    el.onclick = e => {
      const a = e.target.closest("[data-onb]"); if (!a) return;
      if (a.dataset.onb === "seguir") lista();
      else if (openHelp()) el.querySelector('[data-onb="seguir"]').textContent = "Continuar";
    };
  };
  const lista = () => {
    passo("item", "Crie sua primeira lista",
      "Escreva ou fale os itens. As categorias se organizam sozinhas.",
      `<div class="onb-acoes"><button class="btn primary lg" data-onb="lista">Criar lista</button><button class="btn lg" data-onb="pular">Agora não</button></div>`);
    el.onclick = e => { const a = e.target.closest("[data-onb]"); if (!a) return; el.remove(); if (a.dataset.onb === "lista") createList(); else render(); };
  };
  criar();
}
