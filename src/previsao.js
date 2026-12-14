/* Preços: funções puras, testadas em scripts/precos-test.mjs. */
/* ---- pura (sem S e sem imports), para testar; keyOf vem de fora. prices = registros {key, placeId, price, at} ---- */
/* o registro mais recente do item vale, venha de nota ou da mão e de qualquer local; empate: local padrão, depois o alternativo; sem registro: null */
export function resolvePrice(key, def, fb, prices){
  const all = prices.filter(p => p.key === key); if (!all.length) return null;
  const top = Math.max(...all.map(p => p.at));
  const tie = all.filter(p => p.at === top);
  const p = tie.find(x => def && x.placeId === def) || tie.find(x => fb && x.placeId === fb) || tie[0];
  return p.price;
}
