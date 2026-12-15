import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import { deveEncerrar } from "./sessaoCaida";

describe("deveEncerrar", () => {
  it("encerra quando o app acha que está logado e o banco não", () => {
    expect(deveEncerrar({ temSessaoApp: true, temSessaoBanco: false, caminho: "/admin/pedidos" })).toBe(true);
  });
  it("não mexe quando as duas sessões existem", () => {
    expect(deveEncerrar({ temSessaoApp: true, temSessaoBanco: true, caminho: "/admin/pedidos" })).toBe(false);
  });
  it("não mexe em quem já saiu do app", () => {
    expect(deveEncerrar({ temSessaoApp: false, temSessaoBanco: false, caminho: "/catalogo" })).toBe(false);
  });
  it("não atrapalha o login, que zera a sessão do banco antes de entrar", () => {
    expect(deveEncerrar({ temSessaoApp: true, temSessaoBanco: false, caminho: "/login" })).toBe(false);
    expect(deveEncerrar({ temSessaoApp: true, temSessaoBanco: false, caminho: "/" })).toBe(false);
  });
});
