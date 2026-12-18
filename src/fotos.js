/* Foto do item (só daquele item; duplicar a lista não copia). Remoto: bucket privado "itens", pasta do ambiente,
   e items.photo guarda o caminho; a imagem baixada fica no Cache do aparelho para ver sem rede na compra.
   Modo local: items.photo é a própria imagem (data URL). */
import { S } from "./estado.js";
import { write, newId } from "./dados.js";
import * as D from "./data.js";
import { encolher } from "./sugestoes.js";
import { toast } from "./ui.js";

export const CACHE_FOTOS = "anota-fotos";   // fora do prefixo "lista-", que o service worker limpa a cada versão
const urls = new Map();   // caminho -> Promise da URL exibível
const chave = caminho => "/_foto/" + caminho;

export function fotoURL(photo){
  if (!photo) return Promise.resolve("");
  if (photo.startsWith("data:")) return Promise.resolve(photo);
  if (!urls.has(photo)) urls.set(photo, baixar(photo).catch(() => { urls.delete(photo); return ""; }));
  return urls.get(photo);
}
async function baixar(caminho){
  const cache = window.caches ? await caches.open(CACHE_FOTOS) : null;
  const guardada = cache && await cache.match(chave(caminho));
  if (guardada) return URL.createObjectURL(await guardada.blob());
  const { data, error } = await D.sb.storage.from("itens").download(caminho);
  if (error) throw error;
  if (cache) await cache.put(chave(caminho), new Response(data));
  return URL.createObjectURL(data);
}
async function apagar(caminho){
  if (!caminho || caminho.startsWith("data:")) return;
  urls.delete(caminho);
  try { if (window.caches) await (await caches.open(CACHE_FOTOS)).delete(chave(caminho)); } catch(e){}
  try { await D.sb.storage.from("itens").remove([caminho]); } catch(e){}   // sobra um arquivo que só membros leem
}

/* false = não deu (sem rede, arquivo que não é imagem...); o aviso já foi mostrado */
export async function salvarFoto(id, file){
  let blob;
  try { blob = await encolher(file); } catch(e){ toast("Não consegui abrir essa imagem."); return false; }
  let photo;
  try {
    if (S.mode !== "remote") {
      photo = await new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob); });
    } else {
      photo = `${S.env}/${newId()}.jpg`;
      const { error } = await D.comPrazo(() => D.sb.storage.from("itens").upload(photo, blob, {contentType: "image/jpeg"}), 30000);
      if (error) throw error;
      if (window.caches) await (await caches.open(CACHE_FOTOS)).put(chave(photo), new Response(blob));
    }
  } catch(e){ toast("Não consegui enviar a foto. Precisa de internet."); return false; }
  const it = S.items.get(id);
  if (!it) { apagar(photo); return false; }
  const antiga = it.photo;
  write("items", id, {photo}, "patch");
  apagar(antiga);
  return true;
}
export function removerFoto(id){
  const it = S.items.get(id); if (!it || !it.photo) return;
  const antiga = it.photo;
  write("items", id, {photo: null}, "patch");
  apagar(antiga);
}

/* tela cheia: toque na foto amplia e volta; × ou Esc fecha. `acoes` {trocar, tirar} só quando aberta pela folha do item */
export function fecharFoto(){
  const v = document.getElementById("fotoView"); if (!v) return false;
  v.remove(); return true;
}
export async function verFoto(photo, acoes){
  const url = await fotoURL(photo);
  if (!url) { toast("Não consegui carregar a foto."); return; }
  fecharFoto();
  const v = document.createElement("div");
  v.id = "fotoView"; v.setAttribute("data-clarity-mask", "true");
  v.innerHTML = `<img alt="Foto do item"><button type="button" aria-label="Fechar">×</button>`;
  v.querySelector("img").src = url;
  if (acoes) v.insertAdjacentHTML("beforeend", `<div class="fv-acoes"><button type="button" data-fv="trocar">Trocar</button><button type="button" data-fv="tirar">Remover</button></div>`);
  v.onclick = e => {
    if (e.target.tagName === "IMG") { v.classList.toggle("zoom"); return; }
    const a = e.target.closest("[data-fv]");
    fecharFoto();
    if (a) acoes[a.dataset.fv]();
  };
  document.body.appendChild(v);
}
