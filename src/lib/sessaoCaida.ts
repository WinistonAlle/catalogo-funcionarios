// src/lib/sessaoCaida.ts
import { supabase } from "@/lib/supabase";

/**
 * Sessão caída (15/12/2026).
 *
 * O app guarda quem está logado em `localStorage.employee_session`, e as guardas
 * de rota só olham isso. Mas quem o BANCO enxerga é a sessão do Supabase Auth.
 * Quando ela morre (refresh token sumiu: "Refresh Token Not Found"), o
 * supabase-js apaga a sessão dele e emite SIGNED_OUT, e o `employee_session`
 * continuava lá: a tela de admin abria normal e cada consulta ia como `anon`,
 * que não lê pedidos desde a correção de 13/08. O faturamento viu
 * "permission denied for table orders" e achou que o sistema tinha caído.
 *
 * Agora, sessão do app sem sessão do banco = volta pro login com aviso.
 * Queda de rede NÃO entra aqui: o supabase-js só apaga a sessão em erro
 * definitivo de refresh; em erro de rede ele mantém e tenta de novo.
 */

const CHAVE_AVISO = "sessao_caida";

/** Telas onde a sessão ainda está sendo montada (o login chama signOut antes de entrar). */
const CAMINHOS_DE_ENTRADA = new Set(["/", "/login"]);

export function deveEncerrar(p: {
  temSessaoApp: boolean;
  temSessaoBanco: boolean;
  caminho: string;
}): boolean {
  if (CAMINHOS_DE_ENTRADA.has(p.caminho)) return false;
  return p.temSessaoApp && !p.temSessaoBanco;
}

function temSessaoApp(): boolean {
  return !!localStorage.getItem("employee_session");
}

function encerrar() {
  localStorage.removeItem("employee_session");
  try {
    sessionStorage.setItem(CHAVE_AVISO, "1");
  } catch {
    // sem sessionStorage: volta pro login sem o aviso
  }
  window.location.replace("/login");
}

/** A tela de login chama uma vez: diz se precisa mostrar o aviso e já apaga. */
export function consumirAvisoSessaoCaida(): boolean {
  try {
    const tinha = sessionStorage.getItem(CHAVE_AVISO) === "1";
    sessionStorage.removeItem(CHAVE_AVISO);
    return tinha;
  } catch {
    return false;
  }
}

/** Liga a vigia. Devolve a função que desliga. */
export function vigiarSessao(): () => void {
  supabase.auth
    .getSession()
    .then(({ data }) => {
      if (
        deveEncerrar({
          temSessaoApp: temSessaoApp(),
          temSessaoBanco: !!data.session,
          caminho: window.location.pathname,
        })
      ) {
        encerrar();
      }
    })
    .catch(() => {
      // não deu pra ler a sessão: não derruba ninguém por isso
    });

  const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
    if (evento !== "SIGNED_OUT") return;
    if (
      deveEncerrar({
        temSessaoApp: temSessaoApp(),
        temSessaoBanco: !!sessao,
        caminho: window.location.pathname,
      })
    ) {
      encerrar();
    }
  });
  return () => data.subscription.unsubscribe();
}
