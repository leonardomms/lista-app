/* Ambientes, convites, membros e perfil. */
import { S, shopping, expanded, $, esc } from "./estado.js";
import { LS_KEY, loadLocal, enqueue, onWriteError, isPending, reaplicarFila, carregarCache, salvarCache, cacheSoon, writeEnvName } from "./dados.js";
import * as C from "./cache.js";
import { isNetErr, redeCaiu, redeOk } from "./rede.js";
import * as D from "./data.js";
import { sair } from "./login.js";
import { render, liMap, secMap, announce, openList, flushAll, updateAddChip, openSheet, closeSheet, sheetHead, watchChange, toast, setupRoom, renderPeers } from "./ui.js";
import { openPrivacidade } from "./privacidade.js";
import { sgHidden, canFeedback, openFeedback, openInbox } from "./sugestoes.js";
import { openImportar } from "./nfce.js";
import { openNotas, contarNotas } from "./notas.js";
import { valoresOn, setValoresOn } from "./precos.js";
import { temClarity, consentiu, setConsent } from "./clarity.js";
import { podeInstalar, instalar } from "./pwa.js";
import { versaoTexto, carregarVersao, otaLinha } from "./versao.js";
import { ICON_PEOPLE, ICON_TEAM, ICON_CHAT, ICON_INBOX, ICON_BACK, ICON_PENCIL_L, ICON_PLUS_L, ICON_EXIT, ICON_HOUSE, ICON_CHECK_L, ICON_RECEIPT, ICON_SHIELD, ICON_INSTALL, ICON_SEARCH, ICON_SHARE_L } from "./icones.js";
import { norm } from "./categorias.js";
import { vazio } from "./ilustracoes.js";
import { showOnboarding } from "./onboarding.js";

/* convite ativo = link com prazo (48 h) e vagas (10) ainda disponíveis; o servidor confere de novo ao entrar */
export const conviteAtivo = () => !!S.inviteToken && (S.inviteExp || 0) > Date.now() && (S.inviteUses || 0) < (S.inviteMax || 10);
async function gerarConvite(){
  try {
    const t = await D.comPrazo(() => D.newInvite(S.env));
    S.inviteToken = t; S.inviteExp = Date.now() + 48 * 3600e3; S.inviteMax = 10; S.inviteUses = 0;
    return true;
  } catch(e){
    if (isNetErr(e)) { redeCaiu(); toast("Sem internet. Para convidar, conecte-se."); }
    else toast(String((e && e.message) || "").includes("sem_permissao") ? "Só administradores podem convidar." : "Não consegui gerar o convite. Tente de novo.");
    return false;
  }
}
function enviarConvite(){
  const list = S.view === "list" ? S.lists.get(S.listId) : null;
  const name = (list && list.title) || envName(S.env);
  const code = S.mode === "remote" ? S.inviteToken : S.env;
  const link = APP_LINK + "#e-" + code + (list ? "&l=" + S.listId : "");
  const msg = `Oi! Vamos fazer as compras juntos na lista “${name}”. Toque no link e entre com o Google: ${link}${S.mode === "remote" ? "\n(O link vale por 2 dias.)" : ""}`;
  const a = document.createElement("a");
  a.href = "https://wa.me/?text=" + encodeURIComponent(msg); a.target = "_blank"; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
}
/* convite: abre o WhatsApp já na escolha do contato, com a mensagem e o link de entrada prontos.
   O mesmo link serve para várias pessoas (a família toda), até o prazo ou o limite de vagas. */
export function openHelp(){
  if (!S.env) return false;
  if (S.mode !== "remote") { enviarConvite(); return true; }
  if (!S.membersLoaded) { toast("Ainda carregando o convite. Tente de novo em instantes."); return false; }
  if (!isAdmin()) { toast("Só administradores podem convidar."); return false; }
  if (conviteAtivo()) { enviarConvite(); return true; }
  gerarConvite().then(ok => { if (ok) enviarConvite(); });
  return true;
}

/* ---------------- ambientes ---------------- */
/* link base dos convites: o site publicado */
export const APP_LINK = import.meta.env.VITE_APP_LINK || "https://anotaaiapp.pages.dev/";
export const CODE_ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newCode(){ const a = new Uint32Array(12); crypto.getRandomValues(a); let c = ""; for (const n of a) c += CODE_ABC[n % CODE_ABC.length]; return c; }
export function cleanCode(v){ v = String(v||""); const m = /#e-([A-Za-z0-9-]+)/.exec(v); if (m) v = m[1]; return v.toUpperCase().replace(/[^A-Z0-9]/g, ""); }
/* convite do Supabase: o invite_token (hex), colado como link (#e-… ou /convite/…) ou só o código */
export function cleanToken(v){ v = String(v||""); const m = /(?:#e-|\/convite\/)([A-Za-z0-9]+)/.exec(v) || /([A-Fa-f0-9]{20,})/.exec(v); return m ? m[1].toLowerCase() : ""; }
export function lsKey(){ return P.envs.length && S.env === P.envs[0].id ? LS_KEY : LS_KEY + ":" + S.env; }
export let unsubs = [];
export const P = {envs: [], current: null};     // ambientes que esta pessoa conhece (perfil privado)
export const PROFILE_LS = "lista-feira-perfil-v1";
const profileKey = () => S.mode === "remote" ? PROFILE_LS + ":remoto" : PROFILE_LS;
export async function loadProfile(){
  try { const d = JSON.parse(localStorage.getItem(profileKey()) || "null"); if (d) { if (S.mode !== "remote") P.envs = d.envs || []; P.current = d.current || null; } } catch(e){}
}
export function saveProfile(){
  const body = S.mode === "remote" ? {current: P.current} : {envs: P.envs.map(e => ({id: e.id, name: e.name})), current: P.current};
  try { localStorage.setItem(profileKey(), JSON.stringify(body)); } catch(e){}
}
/* ambientes da pessoa = as linhas dela em env_members */
export async function loadEnvs(){
  const k = C.ENVS_KEY(S.myId);
  try { P.envs = await D.comPrazo(() => D.listEnvs(S.myId)); try { localStorage.setItem(k, JSON.stringify(P.envs)); } catch(e){} redeOk(); }
  catch(e){
    if (!isNetErr(e)) throw e;
    redeCaiu();
    let c = []; try { c = JSON.parse(localStorage.getItem(k) || "[]"); } catch(_){}
    if (!c.length) throw e;
    P.envs = c;      // sem rede: usa a última lista de ambientes conhecida
  }
}
export function envsGuardados(){ try { const c = JSON.parse(localStorage.getItem(C.ENVS_KEY(S.myId)) || "[]"); return Array.isArray(c) ? c : []; } catch(e){ return []; } }
export function envName(id){
  if (!id) return "";
  if (id === S.env && S.envName) return S.envName;
  const e = P.envs.find(x => x.id === id); return (e && e.name) || "Ambiente";
}
export async function createEnv(name){
  name = (name||"").trim() || "Minha casa";
  if (S.mode === "remote") {
    try { const e = await D.createEnv(name); P.envs = P.envs.concat({id: e.id, name: e.name}); return e.id; }
    catch(e){ if (isNetErr(e)) { redeCaiu(); toast("Sem internet. Para criar um ambiente, conecte-se."); } else onWriteError(e); return null; }
  }
  const id = newCode();
  P.envs = P.envs.concat({id, name}); saveProfile();
  return id;
}
/* "&l=<id>" no convite = abrir direto nessa lista (switchEnv limpa o hash, por isso é lido antes) */
export async function joinEnv(code){
  const lista = (/&l=([\w-]+)/.exec(String(code||"")) || [])[1];
  const ok = await (S.mode === "remote" ? joinRemote(code) : joinLocal(code));
  if (ok && lista) {
    if (S.lists.has(lista)) openList(lista);
    else try { history.replaceState(null, "", "#l-" + lista); } catch(e){}   // abre quando as listas chegarem (routeFromHash)
  }
  return ok;
}
function joinLocal(code){
  const id = cleanCode(code);
  if (id.length < 8) { toast("Link de convite inválido. Confira e tente de novo."); return false; }
  if (P.envs.some(e => e.id === id)) { switchEnv(id); toast(`Agora em “${envName(id)}”`); return true; }
  P.envs = P.envs.concat({id, name: "Ambiente compartilhado"}); saveProfile();
  switchEnv(id); toast("Você entrou em “Ambiente compartilhado”");
  return true;
}
async function joinRemote(code){
  const token = cleanToken(code);
  if (token.length < 8) { toast("Link de convite inválido. Confira e tente de novo."); return false; }
  let id;
  try { id = await D.joinEnv(token); }
  catch(e){
    const m = String((e && e.message) || "");
    toast(m.includes("convite_invalido") ? "Não encontrei esse ambiente. Confira o link do convite."
      : m.includes("convite_expirado") ? "Esse convite expirou. Peça um link novo para quem convidou."
      : m.includes("convite_lotado") ? "Esse convite já foi usado por todas as vagas. Peça um link novo para quem convidou."
      : m.includes("removido") ? "Você foi removido desse ambiente. Peça para quem administra readmitir você."
      : m.includes("nao_autenticado") ? "Entre na sua conta para usar o convite."
      : "Não consegui abrir o convite agora. Tente de novo.");
    return false;
  }
  const had = P.envs.some(e => e.id === id);
  try { await loadEnvs(); } catch(e){}
  switchEnv(id); toast(had ? `Agora em “${envName(id)}”` : `Você entrou em “${envName(id)}”`);
  return true;
}
export function renameEnv(name){
  name = (name||"").trim(); if (!name || !S.env) return;
  S.envName = name;
  P.envs = P.envs.map(e => e.id === S.env ? {...e, name} : e); saveProfile();
  if (S.mode === "remote") writeEnvName(name);
  render();
}
/* depois de sair ou excluir: vai para outro ambiente ou, se era o último, para o onboarding */
function tirarDaLista(id){
  P.envs = P.envs.filter(e => e.id !== id);
  if (S.env !== id) { saveProfile(); return; }
  if (P.envs.length) { switchEnv(P.envs[0].id); return; }
  semAmbiente(); showOnboarding();
}
export function leaveEnv(id){
  if (S.mode === "remote" && S.myId) enqueue("members/" + id, () => D.leaveEnv(id, S.myId)).catch(onWriteError);
  tirarDaLista(id);
}
/* só quem está sozinho no ambiente. Precisa de internet (não entra na fila: alguém pode ter entrado nesse meio-tempo) */
let excluindo = null;
export async function deleteEnv(id){
  const nm = envName(id);
  if (S.mode === "remote") {
    excluindo = id;   // o aviso de "apagado" do Realtime não é remoção
    try {
      if (!await D.comPrazo(() => D.deleteEnv(id, S.myId))) await D.leaveEnv(id, S.myId);
    } catch(e){
      excluindo = null;
      if (isNetErr(e)) { redeCaiu(); toast("Sem internet. Para excluir um ambiente, conecte-se."); }
      else toast(e.message === "tem_membros" ? "Tem mais gente nesse ambiente agora. Você pode sair dele." : "Não consegui excluir. Tente de novo.");
      return;
    }
  } else {
    /* no modo local o primeiro ambiente mora na chave principal: o seguinte herda o lugar */
    try {
      const i = P.envs.findIndex(e => e.id === id), prox = P.envs[1];
      if (i === 0 && prox) { localStorage.setItem(LS_KEY, localStorage.getItem(LS_KEY + ":" + prox.id) || "{}"); localStorage.removeItem(LS_KEY + ":" + prox.id); }
      else localStorage.removeItem(i === 0 ? LS_KEY : LS_KEY + ":" + id);
    } catch(e){}
    if (S.env === id) S.env = null;   // não regravar o que acabou de ser apagado
  }
  const atual = S.env === id || S.env === null;
  P.envs = P.envs.filter(e => e.id !== id);
  if (!atual) saveProfile();
  else if (P.envs.length) switchEnv(P.envs[0].id);
  else { semAmbiente(); showOnboarding(); }
  toast(`“${nm}” foi excluído`);
}
/* precisa de internet; não entra na fila. O Realtime é desligado antes, para os apagamentos não virarem "você foi removido" */
async function excluirConta(){
  if (S.mode !== "remote") { localStorage.clear(); location.reload(); return true; }   // só no desenvolvimento, sem login
  const env = S.env;
  unsubs.forEach(u => { try { u(); } catch(e){} }); unsubs = []; closeRoom();
  try { await D.comPrazo(() => D.deleteAccount(S.myId)); }
  catch(e){
    if (isNetErr(e)) { redeCaiu(); toast("Sem internet. Para excluir a conta, conecte-se."); }
    else toast("Não consegui excluir a conta. Tente de novo.");
    switchEnv(env);
    return false;
  }
  /* nada da conta fica no aparelho; o signOut leva ao login (main.js) */
  try { for (const k of Object.keys(localStorage)) if (k.includes(S.myId)) localStorage.removeItem(k); } catch(e){}
  C.limpar();
  await D.sb.auth.signOut({scope: "local"});
  return true;
}
function confirmarExclusao(){
  openSheet(`<h4 class="mem-title">Excluir sua conta?</h4>
    <p class="sub">Seu cadastro, suas sugestões e os ambientes em que só você está são apagados, com listas, histórico e preços. Ambientes com mais gente continuam com as outras pessoas. Não dá para desfazer.</p>
    <div class="confirm"><button class="btn" data-act="cancel">Cancelar</button><button class="btn danger" data-act="ok">Excluir conta</button></div>`, body => {
    body.onclick = async e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "cancel") { openProfile(); return; }
      b.disabled = true; b.textContent = "Excluindo…";
      if (await excluirConta()) return;
      b.disabled = false; b.textContent = "Excluir conta";
    };
  });
}
function semAmbiente(){
  unsubs.forEach(u => { try { u(); } catch(e){} }); unsubs = []; closeRoom(); S.env = null; P.current = null; saveProfile(); S.view = "home"; render();
}
export function switchEnv(id){
  if (!id) return;
  if (S.env) flushAll();
  S.env = id; P.current = id; saveProfile();
  S.view = "home"; S.listId = null; S.search = ""; $("searchInput").value = "";
  liMap.forEach(li => li.remove()); liMap.clear();
  secMap.forEach(sec => { if (sec._sortable) sec._sortable.destroy(); sec.remove(); }); secMap.clear();
  S.lists = new Map(); S.items = new Map(); S.history = new Map(); S.prices = new Map(); S.nfce = new Map(); S.customCats = []; S.catOverrides = {}; S.learned = {}; S.places = null; S.catPlaces = null;
  S.envName = (P.envs.find(e => e.id === id) || {}).name || ""; S.envCreatedAt = 0; S.envBy = null; S.inviteToken = ""; S.inviteExp = 0; S.inviteMax = 10; S.inviteUses = 0;
  closeRoom();
  shopping.clear(); expanded.clear(); sgHidden.clear();
  if (S.mode === "remote") { subscribeEnv(); S.room = D.openRoom(id, S.myId); setupRoom(); }
  else { loadLocal(); S.loaded = {lists:true, items:true}; }
  try { history.replaceState(null, "", "#"); } catch(e){}
  render(); announce(); window.scrollTo(0,0);
}
export function closeRoom(){
  if (S.room && S.room.close) { try { S.room.close(); } catch(e){} }
  S.room = null; S.peers = []; S._refreshPeers = null;
}

/* carrega as listas, itens, histórico, membros e dados do ambiente (e de novo quando preciso ressincronizar) */
let loadSeq = 0, resyncTimer = null;
export async function loadEnvData(first){
  const env = S.env, seq = ++loadSeq;
  let d;
  /* abre na hora com o que está guardado; a rede só atualiza depois, sem piscar */
  if (first && !S.loaded.lists && carregarCache(env)) {
    reaplicarFila(env);
    S.loaded = {lists:true, items:true}; S.membersLoaded = true; S.metaLoaded = true;
    routeFromHash(); render(); updateAddChip();
  }
  try { d = await D.comPrazo(() => D.loadEnv(env), 10000); }
  catch(e){
    if (S.env !== env || seq !== loadSeq) return false;
    if (e && e.code === "sem_acesso") { kickedOut(env); return false; }
    if (isNetErr(e)) {
      redeCaiu();
      /* sem rede: abre com o que ficou guardado no aparelho (e com o que ainda não foi enviado) */
      if (!S.loaded.lists && carregarCache(env)) {
        reaplicarFila(env);
        const firstLists = true;
        S.loaded = {lists:true, items:true}; S.membersLoaded = true; S.metaLoaded = true;
        if (firstLists) routeFromHash();
        render(); updateAddChip();
        return true;
      }
      if (S.loaded.lists) return false;      // já há dados na tela: o selo "offline" basta
    }
    if (first) { toast("Não consegui carregar as listas. Confira a conexão."); setTimeout(() => { if (S.env === env && !S.loaded.lists) loadEnvData(true); }, 4000); }
    return false;
  }
  if (S.env !== env || seq !== loadSeq) return false;
  S.lists = new Map(d.lists); S.items = new Map(d.items); S.history = new Map(d.history); S.prices = new Map(d.prices); S.nfce = new Map(d.nfce); S.members = new Map(d.members);
  applyEnvRow(d.env);
  reaplicarFila(env);      // o que ainda não foi enviado continua na tela
  redeOk(); C.info.fonte = "rede";
  const firstLists = !S.loaded.lists;
  S.loaded = {lists:true, items:true}; S.membersLoaded = true; S.metaLoaded = true;
  fetchMissingProfiles([...S.members.keys()]);
  if (firstLists) routeFromHash();
  ensureMember();
  render(); updateAddChip();
  salvarCache();
  return true;
}
/* volta a tela para o que o banco tem (depois de um erro de escrita ou de a conexão cair) */
export function resyncEnv(){
  if (S.mode !== "remote" || !S.env) return;
  clearTimeout(resyncTimer);
  resyncTimer = setTimeout(() => loadEnvData(false), 300);
}
function applyEnvRow(r){
  if (!r) return;
  if (r.name) { S.envName = r.name; const e = P.envs.find(x => x.id === S.env); if (e && e.name !== r.name) e.name = r.name; }
  if (r.created_by !== undefined) S.envBy = r.created_by;
  if (r.invite_token !== undefined) S.inviteToken = r.invite_token;
  if (r.invite_expires_at !== undefined) S.inviteExp = r.invite_expires_at ? Date.parse(r.invite_expires_at) : 0;
  if (r.invite_max !== undefined) S.inviteMax = r.invite_max;
  if (r.invite_uses !== undefined) S.inviteUses = r.invite_uses;
  /* colunas grandes que não mudaram podem não vir no evento: só aplica o que veio */
  if (Array.isArray(r.custom_categories)) S.customCats = r.custom_categories;
  if (r.category_overrides && typeof r.category_overrides === "object") S.catOverrides = r.category_overrides;
  if (r.learned && typeof r.learned === "object") S.learned = r.learned;
  if (Array.isArray(r.places)) S.places = r.places;
  if (r.cat_places && typeof r.cat_places === "object") S.catPlaces = r.cat_places;
}
function fetchMissingProfiles(ids){
  const need = ids.filter(id => !S.profiles[id]);
  if (!need.length) return;
  D.fetchProfiles(need).then(ps => { Object.assign(S.profiles, ps); if (S._drawMembers && $("mList")) S._drawMembers(); renderPeers(); }).catch(()=>{});
}
const sameData = (a, b) => { for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return false; return true; };
const COLL = {items: "items", lists: "lists", trips: "history", prices: "prices", nfce_refs: "nfce"};

/* um evento do Realtime; ecos do que a própria tela já aplicou são ignorados */
export function applyChange(table, p){
  const row = p.new && Object.keys(p.new).length ? p.new : p.old;
  if (table === "envs") { if (p.eventType === "DELETE") { kickedOut(S.env); return; } applyEnvRow(p.new); render(); updateAddChip(); cacheSoon(); return; }
  if (table === "env_members") {
    const uid = row && row.user_id; if (!uid) return;
    if (p.eventType === "DELETE") S.members.delete(uid); else S.members.set(uid, D.fromMember(p.new));
    fetchMissingProfiles([uid]); ensureMember();
    if (S._drawMembers && $("mList")) S._drawMembers();
    cacheSoon(); return;
  }
  const coll = COLL[table], id = row && row.id; if (!coll || !id) return;
  const map = coll === "lists" ? S.lists : coll === "history" ? S.history : coll === "prices" ? S.prices : coll === "nfce" ? S.nfce : S.items;
  if (p.eventType === "DELETE") {
    if (!map.has(id) || isPending(coll, id)) return;
    map.delete(id); if (coll === "items") watchChange({type: "removed", doc: {id, data: () => ({})}});
    render(); cacheSoon(); return;
  }
  if (isPending(coll, id)) return;
  const next = D.convert(coll, p.new), cur = map.get(id);
  if (cur && sameData(cur, next)) return;
  if (coll === "items" && S.loaded.items) { try { watchChange({type: cur ? "modified" : "added", doc: {id, data: () => next}}); } catch(e){} }
  map.set(id, next); render(); cacheSoon();
}

export function subscribeEnv(){
  unsubs.forEach(u => { try { u(); } catch(e){} }); unsubs = [];
  S.loaded = {lists:false, items:false};
  S.members = new Map(); S.membersLoaded = false; S.metaLoaded = false;
  const env = S.env;
  let ready = false; const queued = [];
  /* assina antes de carregar e guarda os eventos até a carga inicial terminar, para não perder nenhum */
  unsubs.push(D.subscribeEnv(env, {
    change: (table, p) => { if (S.env !== env) return; if (ready) applyChange(table, p); else queued.push([table, p]); },
    resync: () => { if (S.env === env) loadEnvData(false); },
  }));
  loadEnvData(true).then(() => { ready = true; queued.splice(0).forEach(([t, p]) => { if (S.env === env) applyChange(t, p); }); });
}

/* ---------------- membros ---------------- */
export function isAdmin(){ if (S.mode !== "remote") return true; const m = S.members && S.members.get(S.myId); return !!(m && m.role === "admin" && !m.removed); }
export function activeMembers(){ return [...(S.members || new Map())].filter(([, m]) => !m.removed); }
export function ensureMember(){
  if (S.mode !== "remote" || !S.myId || !S.membersLoaded) return;
  const mine = S.members.get(S.myId);
  if (!mine || mine.removed) kickedOut(S.env);
}
export function kickedOut(id){
  if (S.env !== id || excluindo === id) return;
  const nm = envName(id);
  P.envs = P.envs.filter(e => e.id !== id);
  if (P.envs.length) switchEnv(P.envs[0].id);
  else { semAmbiente(); showOnboarding(); }
  toast(`Você foi removido de “${nm}”`);
}
export function setMember(uid, body){
  if (!S.members) S.members = new Map();
  if (body) S.members.set(uid, body); else S.members.delete(uid);
  if (S._drawMembers && $("mList")) S._drawMembers();
  if (S.mode !== "remote") return;   // no modo local só a tela muda (serve para conferir o visual)
  const env = S.env;
  enqueue("members/" + env + "/" + uid, () => D.setMember(env, uid, body)).catch(onWriteError);
}
export function openMembers(){
  const admin = isAdmin();
  let aberto = null;   // membro com as ações abertas
  const nameOf = id => (S.profiles[id] && S.profiles[id].name) || (id === S.myId ? (S.meName || "Você") : "Pessoa convidada");
  const initials = nm => nm.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0,2).toUpperCase() || "?";
  const rank = m => m.creator ? 0 : m.role === "admin" ? 1 : 2;
  const quando = () => { const h = Math.max(1, Math.ceil((S.inviteExp - Date.now()) / 3600e3)); return h >= 24 ? Math.ceil(h / 24) + " d" : h + " h"; };
  const draw = () => {
    const act = activeMembers().sort((a, b) => rank(a[1]) - rank(b[1]) || (a[1].joinedAt||0) - (b[1].joinedAt||0));
    const removed = [...(S.members || new Map())].filter(([, m]) => m.removed);
    $("mList").innerHTML = act.map(([id, m]) => {
      const nm = nameOf(id), me = id === S.myId;
      const papel = (m.creator ? "Criador" : m.role === "admin" ? "Administrador" : "Membro") + (me ? " · você" : "");
      const gerencia = admin && !m.creator && !me;
      const acts = gerencia && aberto === id ? `<div class="macts"><button class="mini" data-mact="${m.role === "admin" ? "demote" : "promote"}" data-uid="${esc(id)}">${m.role === "admin" ? "Tirar admin" : "Tornar admin"}</button><button class="mini red" data-mact="remove" data-uid="${esc(id)}">Remover</button></div>` : "";
      return `<div class="mem"><button class="mhead" ${gerencia ? `data-mopen="${esc(id)}" aria-expanded="${aberto === id}"` : "disabled"}><span class="av-sm" style="--c:${esc((S.profiles[id] || {}).color || (me && S.meColor) || "#ff6b1a")}">${esc(initials(nm))}</span><span class="minfo"><b>${esc(nm)}</b><small>${papel}</small></span>${gerencia ? '<span class="mmore" aria-hidden="true">⋮</span>' : ""}</button>${acts}</div>`;
    }).join("") || (S.mode === "remote" ? vazio("pessoa", "Ninguém por aqui ainda", "Toque em “Convidar” para dividir as listas.") : '<p class="sub">No modo local não há membros.</p>');
    $("mRemoved").innerHTML = admin && removed.length ? '<p class="sub sect" style="margin-top:14px">removidos</p>' + removed.map(([id]) => {
      const nm = nameOf(id);
      return `<div class="mem"><div class="mhead"><span class="av-sm" style="--c:var(--faint)">${esc(initials(nm))}</span><span class="minfo"><b>${esc(nm)}</b><small>Não entra pelo link</small></span><button class="mini" data-mact="readmit" data-uid="${esc(id)}">Readmitir</button></div></div>`;
    }).join("") : "";
    $("mConvite").innerHTML = admin && conviteAtivo() ? `<span>Convite ativo · ${S.inviteUses} de ${S.inviteMax} vagas · expira em ${quando()}</span><button class="mini" data-act="encerrar">Encerrar</button>` : "";
  };
  openSheet(`${sheetHead("Membros", true)}
    <div id="mList" class="mlist" data-clarity-mask="true"></div><div id="mRemoved" data-clarity-mask="true"></div>
    <div id="mConvite" class="mconv"></div>
    ${admin && !S.readonly ? `<div class="grp" style="margin-top:12px"><button class="row" data-act="invite">${ICON_SHARE_L}<span class="rl">Convidar pelo WhatsApp</span></button></div>` : '<p class="sub" style="margin-top:12px">Só administradores gerenciam membros e convites.</p>'}`, body => {
    S._drawMembers = draw; draw();
    const ids = [...(S.members || new Map()).keys()].filter(id => !S.profiles[id]);
    if (ids.length && S.userApi && S.userApi.profiles) S.userApi.profiles(ids).then(ps => { Object.assign(S.profiles, ps || {}); if ($("mList")) draw(); }).catch(()=>{});
    body.onclick = async e => {
      const o = e.target.closest("[data-mopen]");
      if (o) { aberto = aberto === o.dataset.mopen ? null : o.dataset.mopen; draw(); return; }
      const b = e.target.closest("[data-mact]");
      if (b) {
        const uid = b.dataset.uid, a = b.dataset.mact, cur = S.members.get(uid) || {};
        if (a === "remove" && !b.classList.contains("arm")) { b.classList.add("arm"); b.textContent = "Confirmar"; setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.textContent = "Remover"; } }, 3000); return; }
        aberto = null;
        if (a === "promote") { setMember(uid, {...cur, role: "admin"}); toast(`${nameOf(uid).split(" ")[0]} agora é admin`); }
        else if (a === "demote") { setMember(uid, {...cur, role: "member"}); toast(`${nameOf(uid).split(" ")[0]} não é mais admin`); }
        else if (a === "remove") { setMember(uid, {...cur, role: "member", removed: true, removedAt: Date.now()}); toast(`${nameOf(uid).split(" ")[0]} foi removido do ambiente`); }
        else if (a === "readmit") { setMember(uid, null); toast("Readmitido: a pessoa pode entrar de novo pelo link"); }
        return;
      }
      if (e.target.closest('[data-act="invite"]')) { closeSheet(); openHelp(); }
      else if (e.target.closest('[data-act="encerrar"]')) {
        try { await D.comPrazo(() => D.closeInvite(S.env)); S.inviteExp = Date.now(); draw(); toast("Convite encerrado: o link não funciona mais"); }
        catch(err){ toast(isNetErr(err) ? "Sem internet. Para encerrar o convite, conecte-se." : "Não consegui encerrar o convite. Tente de novo."); }
      }
      else if (e.target.closest('[data-act="back"]')) voltarPara();
    };
  });
}

/* ---------------- perfil ---------------- */
/* para onde o "voltar" de Novo ambiente leva: Ambientes ou Conta, conforme quem abriu */
let voltarPara = () => openProfile();
const temMembros = () => S.mode === "remote" || !!(S.members && S.members.size);
const memTexto = () => { const n = temMembros() ? activeMembers().length : 1; return n === 1 ? "1 membro" : n + " membros"; };

const sozinho = () => S.mode !== "remote" || activeMembers().length <= 1;

export function openAmbientes(){
  voltarPara = () => openAmbientes();
  const cur = S.env;
  /* o atual primeiro, o resto em ordem alfabética (P.envs não muda: lsKey usa o primeiro) */
  const lista = [...P.envs].sort((a, b) => (b.id === cur) - (a.id === cur) || envName(a.id).localeCompare(envName(b.id), "pt-BR"));
  const rows = lista.map(e => {
    const on = e.id === cur;
    if (!on) return `<button class="envrow" data-env="${esc(e.id)}" aria-current="false"><span class="eh">${ICON_HOUSE}</span><span class="et"><b data-clarity-mask="true">${esc(envName(e.id))}</b></span></button>`;
    /* o ambiente atual traz as ações: compartilhar, renomear e ver os membros */
    const eb = (act, ic, label) => `<button class="eb" data-act="${act}" aria-label="${label}" title="${label}">${ic}</button>`;
    const gerente = !S.readonly && isAdmin();
    const acoes = (gerente ? eb("invite", ICON_SHARE_L, "Convidar") + eb("rename", ICON_PENCIL_L, "Renomear") : "") + (temMembros() ? eb("members", ICON_TEAM, "Membros") : "");
    return `<div class="envrow" data-env="${esc(e.id)}" aria-current="true"><span class="eh">${ICON_HOUSE}</span><span class="et"><b data-clarity-mask="true">${esc(envName(e.id))}</b><small>${memTexto()}</small></span><span class="eacts">${acoes}</span></div>`;
  }).join("");
  const row = (act, ic, label) => `<button class="row" data-act="${act}">${ic}<span class="rl">${label}</span></button>`;
  const busca = P.envs.length > 8 ? `<label class="catsearch">${ICON_SEARCH}<input id="envQ" type="search" placeholder="Buscar ambiente" autocomplete="off" aria-label="Buscar ambiente" data-clarity-mask="true"></label>` : "";
  openSheet(`${sheetHead("Ambientes")}${busca}<div class="sh-scroll">${rows || '<p class="sub">Você ainda não está em nenhum ambiente.</p>'}<p class="sub" id="envNada" hidden>Nenhum ambiente com esse nome.</p></div>
    <div class="sh-foot"><div class="grp">${row("new", ICON_PLUS_L, "Novo ambiente")}</div>
    ${cur && !S.readonly ? `<button class="row-solo red" data-act="leave"><span>${sozinho() ? "Excluir" : "Sair de"} “<span data-clarity-mask="true">${esc(envName(cur))}</span>”</span></button>` : ""}<div id="leaveBox"></div></div>`, body => {
    const q = $("envQ");
    if (q) q.oninput = () => {
      const t = norm(q.value); let n = 0;
      body.querySelectorAll("[data-env]").forEach(r => { const ok = !t || norm(envName(r.dataset.env)).includes(t); r.hidden = !ok; if (ok) n++; });
      $("envNada").hidden = n > 0;
    };
    body.onclick = e => {
      const b = e.target.closest("[data-act]");
      const r = !b && e.target.closest("[data-env]");
      if (r) { if (r.dataset.env !== S.env) { switchEnv(r.dataset.env); toast(`Agora em “${envName(r.dataset.env)}”`); } closeSheet(); return; }
      if (!b) return;
      const a = b.dataset.act;
      if (a === "invite") { closeSheet(); openHelp(); }
      else if (a === "rename") openProfile("rename");
      else if (a === "new") openProfile("new");
      else if (a === "members") openMembers();
      else if (a === "leave") {
        if (S.mode === "remote" && !S.membersLoaded) { toast("Ainda carregando os membros. Tente de novo em instantes."); return; }
        const so = sozinho(), nm = `<span data-clarity-mask="true">${esc(envName(S.env))}</span>`;
        $("leaveBox").innerHTML = `<p class="sub" style="margin-top:12px">${so ? `Excluir “${nm}”? As listas, o histórico e os preços dele são apagados de vez. Não dá para desfazer.` : `Sair de “${nm}”? Você deixa de ver as listas dele, que continuam para quem participa. Para voltar, vai precisar do convite.`}</p><div class="confirm"><button class="btn" data-act="cancel">Cancelar</button><button class="btn danger" data-act="${so ? "delete-yes" : "leave-yes"}">${so ? "Excluir" : "Sair"}</button></div>`;
      }
      else if (a === "delete-yes") { const id = S.env; closeSheet(); deleteEnv(id); }
      else if (a === "cancel") $("leaveBox").innerHTML = "";
      else if (a === "leave-yes") { const nm = envName(S.env); leaveEnv(S.env); closeSheet(); toast(`Você saiu de “${nm}”`); }
    };
  }, {tall: P.envs.length > 5});
}

export function openProfile(view){
  const cur = S.env;
  if (view === "rename" || view === "new") {
    const cfg = {
      rename: {t:"Renomear ambiente", sub:"", ph:"Ex.: Casa da mãe", v:envName(cur), btn:"Salvar"},
      new: {t:"Criar novo", sub:"Cada ambiente tem listas, categorias e sugestões próprias.", ph:"Ex.: Casa da mãe", v:"", btn:"Criar"}
    }[view];
    openSheet(`${sheetHead(cfg.t, true)}${cfg.sub ? `<p class="sub">${cfg.sub}</p>` : ""}
      <form class="newcat" data-form="envf"><input id="envField" placeholder="${cfg.ph}" value="${esc(cfg.v)}" autocomplete="off" maxlength="40" aria-label="${cfg.t}"><button class="btn primary" type="submit">${cfg.btn}</button></form>`, body => {
      const f = $("envField"); setTimeout(() => { try { f.focus(); } catch(e){} }, 260);
      body.onclick = e => { if (e.target.closest('[data-act="back"]')) { if (view === "rename") openAmbientes(); else voltarPara(); } };
      body.querySelector('[data-form="envf"]').onsubmit = async e => {
        e.preventDefault(); const v = f.value;
        if (view === "rename") { renameEnv(v); closeSheet(); toast("Ambiente renomeado"); }
        else if (view === "new") { const id = await createEnv(v); if (id) { switchEnv(id); closeSheet(); toast(`Ambiente “${envName(id)}” criado`); } }
      };
    });
    return;
  }
  voltarPara = () => openProfile();
  const ini = (S.meName||"").trim().split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0,2).toUpperCase() || "?";
  const foto = S.photoFailed ? "" : (S.mePhotoData || S.mePhoto || "");
  const row = (act, ic, label, extra) => `<button class="row" data-act="${act}">${ic}<span class="rl">${label}</span>${extra || ""}</button>`;
  const nNotas = S.mode === "remote" && cur ? contarNotas() : 0;
  const notasRows = (!S.readonly ? row("nfce", ICON_RECEIPT, "Importar nota") : "") + row("notas", ICON_RECEIPT, "Histórico de notas", `<span class="rr">${nNotas}</span>`);
  const fbRows = (canFeedback() ? row("feedback", ICON_CHAT, "Enviar sugestão") : "") + (S.isOwner && S.mode === "remote" ? row("inbox", ICON_INBOX, "Sugestões recebidas", S.fbUnread ? `<span class="chip">${S.fbUnread} nova${S.fbUnread > 1 ? "s" : ""}</span>` : "") : "");
  openSheet(`<div class="prof-head" data-clarity-mask="true"><span class="av-lg">${esc(ini)}${foto ? `<img class="av-img" src="${esc(foto)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}</span><div><b>${esc(S.meName || (S.mode === "local" ? "Modo local" : "Você"))}</b>${S.meEmail ? `<small class="prof-mail">${esc(S.meEmail)}</small>` : ""}</div>${S.mode === "remote" || import.meta.env.DEV ? `<button class="prof-more" data-act="mais" aria-label="Mais opções" aria-expanded="false">⋮</button><div class="prof-pop" id="profMais" hidden><button data-act="excluir-conta">Excluir conta</button></div>` : ""}</div>
    <p class="sect" style="margin-top:6px">Ambiente</p>
    <div class="grp">${S.readonly || !cur ? "" : row("invite", ICON_PEOPLE, `Convidar para “<span data-clarity-mask="true">${esc(envName(cur))}</span>”`)}${row("new", ICON_PLUS_L, "Novo ambiente")}</div>
    ${S.mode === "remote" && cur ? `<div id="notasSec"${valoresOn() ? "" : " hidden"}><p class="sect">Notas</p><div class="grp">${notasRows}</div></div>` : ""}
    <p class="sect">Preferências</p>
    <div class="grp"><button class="row sw-row" data-act="valores" role="switch" aria-checked="${valoresOn()}"><span class="rl">Valores na lista<small>Preços, total e notas fiscais (só do RS)</small></span><i class="switch" aria-hidden="true"></i></button>${temClarity() ? `<button class="row sw-row" data-act="uso" role="switch" aria-checked="${consentiu()}"><span class="rl">Dados de uso<small>Ajudar a melhorar o app com meus dados</small></span><i class="switch" aria-hidden="true"></i></button>` : ""}</div>
    <div class="divider"></div><div class="grp">${fbRows}${podeInstalar() ? row("instalar", ICON_INSTALL, "Instalar app") : ""}${row("privacidade", ICON_SHIELD, "Política de privacidade")}</div>
    ${S.mode === "remote" ? `<div class="divider"></div><button class="row-solo" data-act="logout">${ICON_EXIT}Sair</button>` : ""}
    <p class="app-version" id="appVersion">${esc(versaoTexto)}</p>
    <div id="diagBox" hidden><p class="app-version" style="margin-top:4px">${esc(otaLinha())}</p><p class="app-version" style="margin-top:4px">${esc(D.diagLinha())}</p><p class="app-version" style="margin-top:4px">${esc(C.textoDiag())}</p></div>`, body => {
    carregarVersao().then(t => { const el = $("appVersion"); if (el) el.textContent = t; });
    /* 5 toques na versão em 3 s mostram/escondem o diagnóstico */
    let taps = [];
    $("appVersion").onclick = () => { const n = Date.now(); taps = taps.filter(t => n - t < 3000).concat(n); if (taps.length >= 5) { taps = []; $("diagBox").hidden = !$("diagBox").hidden; } };
    body.onclick = e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      const a = b.dataset.act;
      if (a === "ambientes") openAmbientes();
      else if (a === "invite") { closeSheet(); openHelp(); }
      else if (a === "feedback") openFeedback("perfil");
      else if (a === "inbox") openInbox();
      else if (a === "privacidade") openPrivacidade();
      else if (a === "instalar") { closeSheet(); instalar(); }
      else if (a === "new") openProfile("new");
      else if (a === "nfce") { closeSheet(); setTimeout(openImportar, 240); }
      else if (a === "notas") openNotas();
      else if (a === "valores") { setValoresOn(!valoresOn()); b.setAttribute("aria-checked", String(valoresOn())); const n = $("notasSec"); if (n) n.hidden = !valoresOn(); render(); }
      else if (a === "uso") { const ok = !consentiu(); setConsent(ok); b.setAttribute("aria-checked", String(ok)); }
      else if (a === "logout") { closeSheet(); sair(); }
      else if (a === "mais") { const m = $("profMais"); m.hidden = !m.hidden; b.setAttribute("aria-expanded", String(!m.hidden)); }
      else if (a === "excluir-conta") confirmarExclusao();
    };
  });
}

/* ---------------- boot ---------------- */
export async function startLocal(){
  S.mode = "local";
  await loadProfile();
  if (!P.envs.length) { P.envs = [{id: newCode(), name: "Minha casa"}]; saveProfile(); }
  const inv = /^#e-[A-Za-z0-9]+(&l=[\w-]+)?$/.exec(location.hash || "");
  if (inv) await joinEnv(inv[0]);
  if (!S.env) switchEnv(P.current && P.envs.some(e => e.id === P.current) ? P.current : P.envs[0].id);
  S.bootDone = true; routeFromHash(); render();
}
export function routeFromHash(){
  const m = /^#l-(.+)$/.exec(location.hash || "");
  if (m && S.lists.has(m[1])) openList(m[1]);
}

/* modo remoto: há sessão no Supabase. Carrega os ambientes da pessoa e abre o atual. */
export async function startRemote(){
  if (S.booting) return;
  S.booting = true;
  S.mode = "remote";
  await loadProfile();
  /* abre na hora com os ambientes e a lista guardados (a rede só atualiza depois, sem bloquear); convite no link segue o caminho normal */
  const guardados = envsGuardados();
  if (guardados.length && !/^#e-/.test(location.hash || "")) {
    P.envs = guardados;
    switchEnv(P.current && P.envs.some(e => e.id === P.current) ? P.current : P.envs[0].id);
    S.bootDone = true; S.booting = false; render();
    loadEnvs().then(() => {
      if (S.env && !P.envs.some(e => e.id === S.env)) { if (P.envs.length) switchEnv(P.envs[0].id); }
      else render();
    }).catch(() => {});
    return;
  }
  let carregou = false;
  try { await loadEnvs(); carregou = true; }
  catch(e){
    P.envs = [];
    /* sem rede e sem nada guardado (primeiro uso): fica em "Carregando", sem aviso de erro; reconectar() tenta de novo */
    if (isNetErr(e)) { redeCaiu(); S.booting = false; return; }
    toast("Não consegui carregar seus ambientes. Confira a conexão.");
  }
  const inv = /^#e-[A-Za-z0-9]+(&l=[\w-]+)?$/.exec(location.hash || "");
  if (inv) await joinEnv(inv[0]);
  if (!S.env && P.envs.length) switchEnv(P.current && P.envs.some(e => e.id === P.current) ? P.current : P.envs[0].id);
  S.bootDone = true; S.booting = false; render();
  if (carregou && !P.envs.length) showOnboarding();
}
