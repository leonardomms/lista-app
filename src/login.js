/* Login com Google -> idToken -> Supabase signInWithIdToken. App: seletor nativo de contas (Credential Manager).
   Web: redirecionamento direto ao Google. */
import { SocialLogin } from "@capgo/capacitor-social-login";
import { sb, diag } from "./data.js";
import { $ } from "./estado.js";
import { limpar } from "./cache.js";
import { openPrivacidade } from "./privacidade.js";
import { Capacitor } from "@capacitor/core";
import { ILU_LOGIN, ICON_GOOGLE } from "./icones.js";

const WEB_CLIENT_ID = (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID || "").trim();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
let iniciado = false;

/* nonce: o cru vai para o Supabase e o hash para o Google, como o Supabase confere */
async function novoNonce(){
  const raw = hex(crypto.getRandomValues(new Uint8Array(16)));
  return {raw, hashed: hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)))};
}

/* web: vai direto ao Google (sem passar pelo Supabase), para a tela dele mostrar o endereço do app. Volta com #id_token=…
   O endereço do site precisa estar nos "URIs de redirecionamento autorizados" do cliente web no Google Cloud. */
const PEDIDO = "google-login-v1";
async function irAoGoogle(){
  const {raw, hashed} = await novoNonce();
  const state = hex(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.setItem(PEDIDO, JSON.stringify({raw, state}));
  /* o convite (#e-…/#l-…) é guardado e devolvido depois do redirecionamento */
  try { if (location.hash) sessionStorage.setItem("lista-pos-login", location.hash); } catch(e){}
  location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({client_id: WEB_CLIENT_ID,
    redirect_uri: location.origin + "/", response_type: "id_token", scope: "openid email profile", nonce: hashed, state, prompt: "select_account"}));
}

/* o que o Google devolveu no endereço (ou null); já tira o token da barra */
function retornoDoGoogle(){
  const p = new URLSearchParams((location.hash || "").slice(1));
  if (!p.get("state") || !(p.get("id_token") || p.get("error"))) return null;
  history.replaceState(null, "", location.pathname);
  let pedido = null; try { pedido = JSON.parse(localStorage.getItem(PEDIDO) || "null"); localStorage.removeItem(PEDIDO); } catch(e){}
  return {token: p.get("id_token"), erro: p.get("error"), state: p.get("state"), pedido};
}
async function concluirLogin({token, erro, state, pedido}){
  if (erro) throw new Error(erro === "access_denied" ? "cancel" : erro);
  if (!pedido || pedido.state !== state) throw new Error("O pedido de login expirou. Toque no botão de novo.");
  const { error } = await sb.auth.signInWithIdToken({provider: "google", token, nonce: pedido.raw});
  if (error) throw error;
}

export async function loginComGoogle(){
  if (!WEB_CLIENT_ID) throw new Error("Falta o VITE_GOOGLE_WEB_CLIENT_ID neste build.");
  if (!Capacitor.isNativePlatform()) return irAoGoogle();
  if (!iniciado) { await SocialLogin.initialize({google: {webClientId: WEB_CLIENT_ID}}); iniciado = true; }
  const {raw, hashed} = await novoNonce();
  const res = await SocialLogin.login({provider: "google", options: {nonce: hashed}   /* sem scopes: com eles o plugin exigiria mexer na MainActivity; nome e e-mail já vêm no idToken */});
  const token = res && res.result && res.result.idToken;
  if (!token) throw new Error("O Google não devolveu o token de acesso.");
  const { error } = await sb.auth.signInWithIdToken({provider: "google", token, nonce: raw});
  if (error) throw error;
}

export async function sair(){
  try { await SocialLogin.logout({provider: "google"}); } catch(e){}
  limpar();
  await sb.auth.signOut();
}

const msgErro = e => {
  const m = String((e && e.message) || e || "");
  if (/cancel|dismiss|NoCredential|user.*(closed|abort)/i.test(m)) return "Login cancelado. Toque no botão para tentar de novo.";
  if (/network|fetch|timeout/i.test(m)) return "Sem conexão no momento. Tente de novo em instantes.";
  return "Não deu para entrar com o Google. " + m.slice(0, 140);
};

const BOTAO = `<span class="g">${ICON_GOOGLE}</span><span class="rotulo">Continuar com Google</span>`;

/* tela de login por cima de tudo; ao entrar, o onAuthStateChange do main.js recarrega o app */
export function showLogin(){
  const el = document.createElement("div");
  el.className = "login";
  el.innerHTML = `<div class="login-mid">${ILU_LOGIN}<h1 class="login-nome">Anota aí</h1></div>
    <p class="login-err" id="loginErr" role="alert" hidden></p>
    <button class="btn lg" id="loginGoogle">${BOTAO}</button>
    <button type="button" class="login-priv" id="loginPriv">Política de privacidade</button>`;
  document.body.appendChild(el);
  const btn = $("loginGoogle"), err = $("loginErr");
  const entrar = async acao => {
    btn.disabled = true; err.hidden = true; btn.querySelector(".rotulo").textContent = "Entrando…";
    try { await acao(); }
    catch(e){ diag.err = String((e && e.message) || e); err.textContent = msgErro(e); err.hidden = false; liberar(); }
  };
  const liberar = () => { btn.disabled = false; btn.innerHTML = BOTAO; };
  btn.onclick = () => entrar(loginComGoogle);
  $("loginPriv").onclick = openPrivacidade;
  /* "voltar" na tela do Google devolve a página do cache do navegador como estava: solta o botão */
  window.addEventListener("pageshow", e => { if (e.persisted) liberar(); });
  const volta = Capacitor.isNativePlatform() ? null : retornoDoGoogle();
  if (volta) entrar(() => concluirLogin(volta));
}
