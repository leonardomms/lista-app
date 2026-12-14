/* node scripts/precos-test.mjs — testa a resolução de preço (funções puras de src/previsao.js) */
import assert from "node:assert/strict";
import { resolvePrice } from "../src/previsao.js";
const P = (key, placeId, price, at) => ({key, placeId, price, at});
const prices = [P("leite", "mercado", 5, 1), P("leite", "mercado", 6, 2), P("leite", "feira", 4, 3),
  P("banana", "mercado", 7, 1), P("arroz", "farmacia", 20, 1)];

assert.equal(resolvePrice("leite", "mercado", "feira", prices), 4, "o mais recente vale, mesmo em outro local");
assert.equal(resolvePrice("leite", "mercado", "feira", [P("leite", "feira", 4, 3), P("leite", "mercado", 6, 3)]), 6, "empate: local padrão");
assert.equal(resolvePrice("arroz", "mercado", "feira", prices), 20, "qualquer local");
assert.equal(resolvePrice("pao", "mercado", "feira", prices), null, "sem preço");
assert.equal(resolvePrice("leite", null, null, prices), 4, "sem locais: o mais recente de qualquer um");

console.log("ok");
