/* node scripts/categorias-test.mjs — dicionário de categorias (src/dicionario.js, funções puras) */
import assert from "node:assert/strict";
import { builtinCat as b, dictHas } from "../src/dicionario.js";

const casos = {
  fruteira: ["alface","tomate","rúcula","brócolis","2 kg de banana","limões","batata doce","cenouras","ovos","acelga","tomatte","espiga de milho"],
  mercearia: ["arroz","feijão","milho","Feijão preto","açúcar mascavo","leite em pó","leite condensado","creme de leite","molho de tomate","farinha de trigo","macarrão","café","Nescau","Tio João arroz","leite de coco","batata palha","azeite de oliva"],
  limpeza: ["detergente","sabão em pó","amaciante","água sanitária","esponja","papel toalha","saco de lixo","Omo","desinfetante","papel alumínio"],
  higiene: ["papel higiênico","shampoo","creme dental","desodorante","sabonete Dove","absorvente","fio dental","protetor solar"],
  bebidas: ["água","cerveja","coca-cola","suco de laranja","vinho","água de coco","Skol"],
  acougue: ["frango","carne moída","picanha","linguiça","peito de frango","filé de peixe","bacalhau"],
  frios: ["leite","queijo","presunto","iogurte","manteiga","peito de peru","queijo cheddar"],
  padaria: ["pão","pão francês","pães","bolo","pão de forma","pão de hambúrguer"],
  congelados: ["pizza","sorvete","pão de queijo","batata frita","lasanha","massa folhada"],
  pet: ["ração","areia de gato","petisco"]
};
for (const [cat, itens] of Object.entries(casos)) for (const t of itens) assert.equal(b(t), cat, `"${t}" deveria ser ${cat}, veio ${b(t)}`);

for (const t of ["", "xyzabc", "lâmpada", "pilha", "sabor"]) assert.equal(b(t), null, `"${t}" não deveria ter categoria`);
// palavras moles não dividem frases em itens
for (const w of ["dove","nescau","skol","calabresa","cheddar","mascavo"]) assert.equal(dictHas(w), false, `${w} não conta como palavra conhecida`);
for (const w of ["arroz","feijões","pães","sabão"]) assert.equal(dictHas(w), true);
console.log("ok");
