/* Camada do Supabase: cliente, conversão camelCase <-> snake_case (só aqui), leitura, escritas,
   Realtime e presença. Não mexe no estado da tela: quem chama (dados.js, ambientes.js) aplica o resultado. */
import { createClient } from "@supabase/supabase-js";
import { Capacitor } from "@capacitor/core";

/* só a origem da URL (sem /rest/v1/ nem barra final); tira aspas, espaços e caracteres invisíveis.
   Atenção: não nomear nada de URL aqui, para não sombrear o URL global usado em new URL(). */
const limpa = v => String(v || "").replace(/[​-‍﻿]/g, "").trim().replace(/^["']+|["']+$/g, "").trim();
const origem = v => { try { return v ? new URL(v).origin : ""; } catch(e){ return ""; } };
const urlBruta = limpa(import.meta.env.VITE_SUPABASE_URL);
const SB_URL = origem(urlBruta);
const KEY = limpa(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY);
/* sem configuração (ex.: build sem .env), o app continua no modo local */
export const enabled = !!(SB_URL && KEY);
/* a sessão fica guardada no aparelho e o token é renovado sozinho quando há rede */
export const sb = enabled ? createClient(SB_URL, KEY, {auth: {persistSession: true, autoRefreshToken: true, ...(Capacitor.isNativePlatform() ? {} : {flowType: "pkce"})}}   /* web: login Google por redirecionamento (PKCE volta com ?code=, sem brigar com o #e-… do convite) */) : null;
/* chamadas de rede com prazo: sem conexão falha na hora; com rede ruim, depois de `ms`. Sem isso, um token vencido offline
   deixa toda chamada esperando a renovação do token (tentativas de até ~30 s) e o app parece travado ou deslogado. */
export const comPrazo = (fn, ms = 7000) => navigator.onLine === false
  ? Promise.reject(new Error("Failed to fetch"))
  : Promise.race([Promise.resolve().then(fn), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
/* diagnóstico mostrado no menu: último erro do login e se há sessão */
export const diag = {err: "", session: false};
const codigos = s => [...new Set(s.match(/[^a-z0-9.:/-]/g) || [])].map(c => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(",");
export const diagLinha = () => { const estranhos = codigos(urlBruta) ? ", fora do padrão: " + codigos(urlBruta) : ""; return "Supabase: " + (enabled ? "on" : "off") + " | sessão: " + (diag.session ? "sim" : "não") + " | erro: " + (diag.err || "nenhum")
  + (enabled ? "" : " | url: " + (!urlBruta ? "vazia" : SB_URL ? "ok" : "invalida (" + urlBruta.length + " car., começa com " + JSON.stringify(urlBruta.slice(0, 12)) + ", termina com " + JSON.stringify(urlBruta.slice(-12)) + estranhos + ")") + " | chave: " + (KEY ? "ok" : "vazia")); };

/* ---------------- conversão de campos ---------------- */
const ms = t => t ? new Date(t).getTime() : 0;
const isoOpt = n => n ? new Date(n).toISOString() : undefined;   // undefined = deixa o banco preencher
const isoNull = n => n ? new Date(n).toISOString() : null;

export const fromList = r => ({title: r.title, done: r.done, catOrder: r.cat_order || [], dismissed: r.dismissed || [], createdAt: ms(r.created_at)});
export const fromItem = r => ({listId: r.list_id, text: r.text, cat: r.cat, order: r.ord, checked: r.checked, checkedAt: ms(r.checked_at), createdAt: ms(r.created_at), by: r.created_by || null, qty: r.qty || 1, ...(r.photo ? {photo: r.photo} : {})});
export const fromTrip = r => ({listId: r.list_id || null, at: ms(r.at), items: r.items || []});
export const fromMember = r => ({role: r.role, creator: r.creator, removed: r.removed, joinedAt: ms(r.joined_at)});
export const fromPrice = r => ({key: r.key, placeId: r.place_id || null, price: Number(r.price), at: ms(r.at)});
export const fromRef = r => ({kind: r.kind, ref: r.ref, key: r.key || null, note: r.data || null});
const FROM = {lists: fromList, items: fromItem, history: fromTrip, prices: fromPrice, nfce: fromRef};

const TABLE = {lists: "lists", items: "items", history: "trips", prices: "prices", nfce: "nfce_refs"};
const COLS = {
  lists: {title: ["title"], done: ["done"], catOrder: ["cat_order"], dismissed: ["dismissed"], createdAt: ["created_at", isoOpt]},
  items: {listId: ["list_id"], text: ["text"], cat: ["cat"], order: ["ord"], checked: ["checked"], checkedAt: ["checked_at", isoNull], createdAt: ["created_at", isoOpt], by: ["created_by"], qty: ["qty"], photo: ["photo"]},
  history: {listId: ["list_id"], at: ["at", isoOpt], items: ["items"]},
  prices: {key: ["key"], placeId: ["place_id"], price: ["price"], at: ["at", isoOpt]},
  nfce: {kind: ["kind"], ref: ["ref"], key: ["key"], note: ["data"]},
};
export function toRow(coll, data){
  const out = {};
  for (const [k, v] of Object.entries(data || {})) {
    const c = COLS[coll][k]; if (!c) continue;
    const val = c[1] ? c[1](v) : v;
    if (val === undefined || (k === "by" && !val)) continue;
    out[c[0]] = val;
  }
  return out;
}
export function convert(coll, row){ return FROM[coll](row); }

/* ---------------- leitura ---------------- */
async function fetchAll(table, env, order){
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from(table).select("*").eq("env_id", env).order(order).range(from, from + 999);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
  }
}
export async function loadEnv(env){
  const [lists, items, trips, prices, refs, members, e] = await Promise.all([
    fetchAll("lists", env, "created_at"), fetchAll("items", env, "created_at"), fetchAll("trips", env, "at"), fetchAll("prices", env, "at"), fetchAll("nfce_refs", env, "at").catch(e => { if (e && (e.code === "PGRST205" || e.code === "42P01")) return []; throw e; }),
    sb.from("env_members").select("*").eq("env_id", env),
    sb.from("envs").select("*").eq("id", env).maybeSingle(),
  ]);
  if (members.error) throw members.error;
  if (e.error) throw e.error;
  if (!e.data) throw Object.assign(new Error("sem_acesso"), {code: "sem_acesso"});
  return {
    lists: lists.map(r => [r.id, fromList(r)]), items: items.map(r => [r.id, fromItem(r)]), history: trips.map(r => [r.id, fromTrip(r)]), prices: prices.map(r => [r.id, fromPrice(r)]), nfce: refs.map(r => [r.id, fromRef(r)]),
    members: members.data.map(r => [r.user_id, fromMember(r)]), env: e.data,
  };
}

/* ---------------- escrita ---------------- */
async function ok(q){ const { data, error } = await q; if (error) throw error; return data; }
export function writeRow(coll, id, env, data, mode){
  const t = sb.from(TABLE[coll]);
  if (mode === "del") return ok(t.delete().eq("id", id));
  if (mode === "set") return ok(t.upsert({id, env_id: env, ...toRow(coll, data)}));
  return ok(t.update(toRow(coll, data)).eq("id", id));
}
/* lê a nota pela Edge Function nfce-parse (link, QR "?p=chave|2|..." ou chave). Falha com Error cujo .code é:
   offline | unauthorized | invalid_url | not_found | layout_changed | sefaz_unreachable | sefaz_error | key_mismatch | internal */
export async function parseNota(url){
  let res;
  try { res = await comPrazo(() => sb.functions.invoke("nfce-parse", {body: {url}}), 25000); }
  catch(e){ throw Object.assign(new Error("offline"), {code: "offline"}); }
  const { data, error } = res;
  if (!error) return data;
  let code = error.name === "FunctionsFetchError" ? "offline" : "internal";
  const r = error.context;
  if (r && typeof r.json === "function") {
    const j = await r.json().catch(() => null);
    code = (j && j.error && j.error.code) || (r.status === 401 ? "unauthorized" : r.status >= 500 ? "sefaz_error" : code);
  }
  throw Object.assign(new Error(code), {code});
}

/* atualiza colunas do ambiente; sem linha devolvida = o banco (RLS) não deixou */
export async function updateEnv(env, patch){
  const rows = await ok(sb.from("envs").update(patch).eq("id", env).select("id"));
  if (!rows || !rows.length) throw Object.assign(new Error("sem_permissao"), {code: "sem_permissao"});
}

/* categorias e "aprendido": qualquer membro, pela função update_env_prefs (supabase/migrations).
   Se a função ainda não existe no banco, cai no update direto (só admin). */
export async function updateEnvPrefs(env, p){
  const { error } = await sb.rpc("update_env_prefs", {e: env, p_custom_categories: p.custom_categories ?? null, p_category_overrides: p.category_overrides ?? null, p_learned: p.learned ?? null,
    ...(p.places ? {p_places: p.places} : {}), ...(p.cat_places ? {p_cat_places: p.cat_places} : {})});
  if (!error) return;
  if (error.code === "PGRST202") return updateEnv(env, p);
  if (/sem_permissao/.test(error.message || "")) throw Object.assign(new Error("sem_permissao"), {code: "sem_permissao"});
  throw error;
}

/* sessão guardada pelo Supabase no aparelho (só para abrir sem rede; com rede o getSession cuida de tudo) */
export function cachedSession(){
  try {
    for (const k of Object.keys(localStorage)) if (/^sb-.*-auth-token$/.test(k)) { const s = JSON.parse(localStorage.getItem(k)); if (s && s.user && s.user.id) return s; }
  } catch(e){}
  return null;
}

/* ---------------- ambientes e membros ---------------- */
export async function listEnvs(uid){
  const rows = await ok(sb.from("env_members").select("joined_at, envs(id, name)").eq("user_id", uid).eq("removed", false).order("joined_at"));
  return rows.filter(r => r.envs).map(r => ({id: r.envs.id, name: r.envs.name}));
}
export async function createEnv(name){ return ok(sb.from("envs").insert({name}).select("id, name").single()); }
export async function joinEnv(token){ return ok(sb.rpc("join_env", {token})); }
export async function newInvite(env){ return ok(sb.rpc("novo_convite", {e: env})); }
export async function closeInvite(env){ return ok(sb.rpc("encerrar_convite", {e: env})); }
export function leaveEnv(env, uid){ return ok(sb.from("env_members").delete().eq("env_id", env).eq("user_id", uid)); }
/* apaga as fotos dos itens do ambiente (o Storage não vai junto com o "on delete cascade") */
async function apagarFotos(env){
  for (;;) {
    const { data } = await sb.storage.from("itens").list(env, {limit: 100});
    if (!data || !data.length) return;
    const tiradas = await ok(sb.storage.from("itens").remove(data.map(f => env + "/" + f.name)));
    if (!tiradas || !tiradas.length) return;
  }
}
/* apaga o ambiente e tudo dele. Confere no servidor que não há mais ninguém; false = o banco não deixou (não sou o criador) */
export async function deleteEnv(env, uid){
  const outros = await ok(sb.from("env_members").select("user_id").eq("env_id", env).eq("removed", false).neq("user_id", uid));
  if (outros.length) throw new Error("tem_membros");
  await apagarFotos(env);
  const apagados = await ok(sb.from("envs").delete().eq("id", env).select("id"));
  return apagados.length > 0;
}
/* apaga a conta: primeiro os prints das sugestões (Storage), depois o resto no banco (delete_account) */
export async function deleteAccount(uid){
  const prints = await ok(sb.storage.from("feedback").list(uid, {limit: 1000}));
  if (prints.length) await ok(sb.storage.from("feedback").remove(prints.map(f => uid + "/" + f.name)));
  /* ambientes só meus somem no delete_account: as fotos deles saem antes */
  for (const e of await listEnvs(uid)) {
    const outros = await ok(sb.from("env_members").select("user_id").eq("env_id", e.id).eq("removed", false).neq("user_id", uid));
    if (!outros.length) await apagarFotos(e.id);
  }
  await ok(sb.rpc("delete_account"));
}
export function setMember(env, uid, body){
  const q = sb.from("env_members");
  return ok(body ? q.update({role: body.role, removed: !!body.removed}).eq("env_id", env).eq("user_id", uid) : q.delete().eq("env_id", env).eq("user_id", uid));
}

/* ---------------- perfis ---------------- */
export async function fetchProfiles(ids){
  const out = {};
  if (!ids || !ids.length) return out;
  const rows = await ok(sb.from("profiles").select("id, name, color").in("id", ids));
  for (const r of rows) out[r.id] = {name: r.name, color: r.color};
  return out;
}

/* ---------------- Realtime: mudanças do ambiente ---------------- */
/* h.change(tabela, payload) a cada evento; h.resync() quando a conexão volta depois de cair */
export function subscribeEnv(env, h){
  let down = false;
  const ch = sb.channel("db:" + env);
  const on = (table, filter) => ch.on("postgres_changes", {event: "*", schema: "public", table, filter}, p => h.change(table, p));
  on("items", "env_id=eq." + env); on("lists", "env_id=eq." + env); on("trips", "env_id=eq." + env); on("prices", "env_id=eq." + env); on("nfce_refs", "env_id=eq." + env);
  on("env_members", "env_id=eq." + env); on("envs", "id=eq." + env);
  ch.subscribe(status => {
    if (status === "SUBSCRIBED") { if (down) { down = false; h.resync(); } }
    else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") down = true;
  });
  return () => { sb.removeChannel(ch); };
}

/* ---------------- presença: um canal por ambiente ---------------- */
/* mesma interface que o app já usa: presence(obj), onPeers(cb), peers(), close() */
export function openRoom(env, myId){
  const ch = sb.channel("env:" + env, {config: {presence: {key: myId}}});
  const subs = new Set();
  let current = {list: null}, ready = false;
  const peers = () => Object.entries(ch.presenceState()).map(([by, metas]) => {
    const m = metas[metas.length - 1] || {};
    return {by, isMe: by === myId, kind: "viewer", presence: {list: m.list || null}};
  });
  const emit = () => subs.forEach(f => f({peers: peers()}));
  ch.on("presence", {event: "sync"}, emit).subscribe(status => {
    if (status === "SUBSCRIBED") { ready = true; ch.track(current).catch(() => {}); }
    else ready = false;
  });
  return {
    presence: async obj => { current = obj; if (ready) await ch.track(obj); },
    onPeers: cb => { subs.add(cb); },
    peers,
    close: () => { subs.clear(); sb.removeChannel(ch); },
  };
}
