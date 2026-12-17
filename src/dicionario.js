/* Dicionário de categorias (puro, sem IA e sem imports: roda no navegador e nos testes em Node).
   Palavras sem acento e em minúsculas; "-" vira espaço. Ordem de decisão em builtinCat:
   1) frases (as mais longas primeiro) → 2) palavras → 3) palavras moles (marcas, sabores) → 4) palavra parecida (erro de digitação). */

export const KW = {
  fruteira:`banana maca laranja limao uva mamao manga abacaxi melancia melao morango pera kiwi abacate tomate alface cebola alho batata cenoura beterraba pepino abobrinha abobora brocolis couve repolho pimentao chuchu mandioca aipim inhame salsinha cebolinha coentro rucula espinafre berinjela gengibre ovo ovos tangerina mexerica bergamota goiaba maracuja coco ameixa pessego quiabo vagem jilo agriao hortela manjericao salsa cheiro-verde fruta frutas verdura verduras legume legumes
    acelga almeirao escarola chicoria radite radicchio endivia rabanete nabo couve-flor cogumelo cogumelos champignon shimeji shiitake alcachofra aspargo aipo salsao erva-doce alecrim tomilho lima caqui figo framboesa mirtilo amora cereja carambola pitaya nectarina tamarindo roma jabuticaba acerola caju graviola pinha atemoia lichia batata-doce batata-baroa mandioquinha baroa broto brotos hortifruti banana-prata banana-nanica tomate-cereja limao-siciliano pimenta-biquinho pimentao-verde espiga abobora-japonesa jambu taioba ora-pro-nobis`,
  padaria:`pao paes baguete bisnaga croissant bolo sonho rosca torrada broa sovado ciabatta brioche
    paozinho bisnaguinha cuca strudel rosquinha torta empada esfiha pastel salgado salgados pudim brigadeiro panetone chocotone pita focaccia pao-de-forma pao-frances pao-integral tapioca-pronta cueca-virada biscoito-de-nata rabanada`,
  acougue:`carne carnes frango peito coxa coxinha sobrecoxa file patinho alcatra picanha costela linguica moida acem maminha cupim lombo pernil bisteca porco suino peixe salmao tilapia camarao fraldinha contrafile musculo coracao asa asinha bife
    boi bovina bovino cordeiro carneiro cabrito vitela chuleta costelinha paleta lagarto coxao-mole coxao-duro peixinho tulipa bacalhau merluza pescada pintado tambaqui sardinha-fresca lula polvo mexilhao ostra siri caranguejo toucinho torresmo churrasco espetinho kafta quibe-cru almondega figado moela mocoto rabo ossobuco sassami isca iscas filezinho lombinho picadinho charque carne-seca carne-de-sol frango-inteiro file-mignon bananinha capa-de-file miolo-de-alcatra peixe-fresco linguica-toscana linguica-calabresa tilapia-file`,
  frios:`queijo presunto mussarela mucarela muzzarela mortadela salame iogurte leite manteiga margarina requeijao nata bacon parmesao ricota cottage blanquet
    peru apresuntado pate salsicha frescal coalho provolone gorgonzola gouda emmental brie camembert coalhada kefir chantilly chantili petit-suisse tofu hummus lombo-canadense cream-cheese leite-fermentado iogurte-natural iogurte-grego queijo-ralado queijo-prato mussarela-fatiada presunto-fatiado peito-de-peru blanquet-de-peru salsichao linguica-de-frango-defumada`,
  mercearia:`arroz feijao macarrao massa oleo azeite acucar sal farinha cafe molho extrato milho ervilha atum sardinha biscoito bolacha cereal aveia granola fuba tempero vinagre maionese ketchup mostarda chocolate achocolatado gelatina mel geleia pipoca lentilha grao-de-bico amendoim castanha farofa tapioca polvilho fermento adocante cha-mate
    espaguete penne parafuso fusilli talharim cuscuz flocao canjica canjiquinha fuba-mimoso maizena amido fecula bicarbonato essencia corante granulado goiabada marmelada doce-de-leite pacoca rapadura azeitona azeitonas palmito picles conserva shoyu tabasco barbecue passata caldo colorau pimenta cominho curry paprica oregano louro canela cravo noz-moscada acafrao curcuma temperos capsula capsulas filtro-de-cafe nozes amendoa pistache damasco tamara chia linhaca quinoa gergelim farelo sucrilhos corn-flakes cereal-matinal bombom trufa bala balas chiclete pirulito goma melado xarope stevia sucralose soja farinha-lactea
    leite-em-po leite-condensado creme-de-leite leite-de-coco coco-ralado farinha-de-trigo farinha-de-mandioca farinha-de-rosca amido-de-milho acucar-mascavo acucar-cristal acucar-refinado sal-grosso sal-rosa molho-de-tomate molho-shoyu molho-ingles molho-de-pimenta extrato-de-tomate polpa-de-tomate tomate-pelado tomate-seco caldo-de-galinha caldo-de-carne pimenta-do-reino alho-em-po cebola-em-po oleo-de-soja oleo-de-girassol azeite-de-oliva cafe-soluvel cafe-em-po macarrao-instantaneo barra-de-cereal uva-passa ameixa-seca frutas-secas pasta-de-amendoim creme-de-avela mistura-para-bolo pudim-em-po chocolate-em-po batata-palha batata-chips massa-de-lasanha massa-para-pastel doce-de-leite milho-de-pipoca milho-verde-em-lata grao-de-bico-em-lata`,
  congelados:`sorvete pizza lasanha nuggets hamburguer polpa congelado congelada empanado
    picole acai gelo empanados steak quibe croquete bolinho kibe marmita marmitex bolinha-de-queijo pao-de-queijo batata-frita legumes-congelados mix-de-legumes massa-folhada massa-de-pastel cubos-de-gelo gelo-em-cubos milho-congelado`,
  bebidas:`agua refrigerante refri coca suco cerveja vinho energetico guarana cha kombucha espumante vodka cachaca isotonico
    coca-cola limonada whisky uisque gin rum tequila licor conhaque vermute sake champagne prosecco chopp chope long-neck refresco clight suco-em-po sucos ice-tea agua-mineral agua-com-gas agua-tonica agua-de-coco agua-saborizada cerveja-sem-alcool cha-gelado `,
  limpeza:`detergente sabao amaciante desinfetante cloro esponja vassoura lixo alcool multiuso limpador lustra-moveis veja pano rodo luva
       lava-roupas lava-loucas saponaceo limpa-vidros limpa-vidro limpa-piso limpa-tudo pinho-sol candida alvejante tira-manchas removedor esfregao balde bucha palha-de-aco flanela pano-de-chao pano-de-prato lixeira inseticida naftalina odorizador aromatizador desentupidor soda-caustica guardanapo guardanapos
    papel-aluminio papel-filme filme-pvc papel-manteiga copo-descartavel prato-descartavel talher-descartavel saco-de-lixo sabao-em-po sabao-em-barra sabao-liquido sabao-de-coco agua-sanitaria papel-toalha lava-roupa limpa-forno lustra-moveis`,
  higiene:`shampoo xampu condicionador sabonete desodorante absorvente fralda fraldas cotonete barbear lamina gilete hidratante protetor escova enxaguante
       sorriso antisseptico filtro-solar talco perfume colonia algodao acetona esmalte lixa pinca alicate barbeador pomada curativo band-aid esparadrapo gaze termometro vitamina preservativo camisinha lubrificante anticoncepcional remedio dipirona paracetamol ibuprofeno repelente tampao tintura laque lenco lencos lencos-umedecidos hastes-flexiveis haste-flexivel disco-de-algodao
    papel-higienico creme-dental pasta-de-dente fio-dental escova-de-dente escova-de-cabelo enxaguante-bucal sabonete-liquido sabonete-em-barra protetor-solar creme-para-pentear creme-de-pentear mascara-capilar tinta-de-cabelo gel-de-cabelo gel-fixador lenco-umedecido lenco-de-papel remover-esmalte removedor-de-esmalte cortador-de-unha aparelho-de-barbear espuma-de-barbear pos-barba sabonete-intimo protetor-diario fralda-geriatrica alcool-em-gel creme-hidratante creme-facial creme-para-maos sabonete-facial`,
  pet:`racao areia petisco petiscos sache coleira
    pet antipulgas vermifugo bifinho comedouro bebedouro caminha areia-de-gato areia-higienica areia-sanitaria granulado-sanitario tapete-higienico racao-para-gato racao-para-cachorro shampoo-pet`
};

/* frases com mais de uma palavra, quando a primeira palavra sozinha levaria à categoria errada */
export const KW_PHRASES = [
  ["papel higienico","higiene"],["creme dental","higiene"],["pasta de dente","higiene"],["fio dental","higiene"],
  ["papel toalha","limpeza"],["agua sanitaria","limpeza"],["saco de lixo","limpeza"],["sabao em po","limpeza"],
  ["creme de leite","mercearia"],["leite condensado","mercearia"],["pao de queijo","congelados"],["peito de peru","frios"],
  ["batata frita","congelados"],["agua de coco","bebidas"],["leite de coco","mercearia"],["carne moida","acougue"],
  ["pao de forma","padaria"],["pao frances","padaria"],["queijo ralado","frios"],
  ["leite em po","mercearia"],["leite ninho","mercearia"],["doce de leite","mercearia"],["coco ralado","mercearia"],
  ["batata palha","mercearia"],["batata chips","mercearia"],["batata doce","fruteira"],["pao de hamburguer","padaria"],
  ["pao de hot dog","padaria"],["pao de mel","padaria"],["pao de leite","padaria"],["pao de alho","congelados"],
  ["pao sirio","padaria"],["pao arabe","padaria"],["bolo de cenoura","padaria"],["queijo cottage","frios"],
  ["sorvete de creme","congelados"],["suco em po","bebidas"],["tomate seco","mercearia"],["tomate pelado","mercearia"],
  ["milho de pipoca","mercearia"],["milho verde","mercearia"],["espiga de milho","fruteira"],["ovo de codorna","fruteira"],
  ["massa folhada","congelados"],["massa de pastel","congelados"],["massa de lasanha","mercearia"],["massa de tomate","mercearia"],
  ["cachorro quente","mercearia"],["coca cola","bebidas"],["agua mineral","bebidas"],["agua com gas","bebidas"],
  ["alcool em gel","higiene"],["escova de dente","higiene"],["escova de cabelo","higiene"],["sabonete em barra","higiene"],
  ["protetor solar","higiene"],["filtro solar","higiene"],["lenco umedecido","higiene"],["lenco de papel","higiene"],
  ["papel aluminio","limpeza"],["papel filme","limpeza"],["papel manteiga","limpeza"],["sabao em barra","limpeza"],
  ["palha de aco","limpeza"],["pano de prato","limpeza"],["pano de chao","limpeza"],["filtro de cafe","mercearia"],
  ["cafe soluvel","mercearia"],["leite de soja","frios"],["leite de aveia","frios"],["leite de amendoa","frios"],
  ["pasta de amendoim","mercearia"],["creme de avela","mercearia"],["cha mate","mercearia"],["carne seca","acougue"],
  ["carne de sol","acougue"],["peito de frango","acougue"],["file de frango","acougue"],["areia de gato","pet"],
  ["racao para gato","pet"],["racao para cachorro","pet"],["tapete higienico","pet"],["shampoo pet","pet"],
  ["shampoo para cachorro","pet"]
];

export const KW_MAP = new Map();
for (const [cat, words] of Object.entries(KW)) for (const w of words.split(/\s+/).filter(Boolean)) { const k = w.replace(/-/g," "); if (!KW_MAP.has(k)) KW_MAP.set(k, cat); }
const PHRASE_MAP = new Map(KW_PHRASES);
for (const [k, c] of KW_MAP) if (k.includes(" ") && !PHRASE_MAP.has(k)) PHRASE_MAP.set(k, c);
const PHRASE_LIST = [...PHRASE_MAP].sort((a, b) => b[0].split(" ").length - a[0].split(" ").length || b[0].length - a[0].length);

/* palavras "moles": ajudam a categorizar (marcas, sabores), mas não contam como palavra conhecida ao dividir frases em itens ("pizza calabresa" é 1 item) */
export const SOFT = {
  acougue:`calabresa mignon entrecot ancho `,
  frios:`cheddar catupiry minas prato danone yakult activia nestle-leite italac piracanjuba parmalat batavo vigor tirolez polenghi president sadia perdigao aurora `,
  mercearia:`mascavo demerara baunilha sopa chips salgadinho passas doritos ruffles cheetos pringles nutella nescau toddy ovomaltine knorr sazon mucilon neston miojo tio-joao camil kicaldo liza soya renata barilla adria vitarella piraque marilan trakinas oreo bauducco nissin qualy hellmanns heinz fugini predilecta olivia gallo maggi arisco garoto lacta nestle hershey kitkat nescafe pilao melitta 3-coracoes dolce-gusto `,
  bebidas:`tonica soda pepsi fanta sprite sukita schweppes skol brahma heineken antarctica budweiser stella corona itaipava amstel red-bull monster gatorade powerade h2oh del-valle tang guaravita aperol campari mate-leao `,
  limpeza:`omo ariel brilhante cif sapolio ype qboa lysoform vanish bombril perfex raid baygon comfort downy minuano scotch-brite assolan limpol `,
  higiene:`dove nivea rexona axe colgate listerine oral-b close-up hipoglos pantene seda elseve clear head-shoulders johnson huggies pampers always intimus protex lux palmolive monange `,
  pet:`whiskas pedigree `,
  congelados:`seara `
};
const SOFT_MAP = new Map();
for (const [cat, words] of Object.entries(SOFT)) for (const w of words.split(/\s+/).filter(Boolean)) { const k = w.replace(/-/g," "); if (!SOFT_MAP.has(k)) SOFT_MAP.set(k, cat); }

export const UNIDADES = new Set(["kg","g","gr","l","ml","litro","litros","un","pct","cx","dz","duzia","pacote","pacotes","caixa","caixas","lata","latas","garrafa","garrafas","unidade","unidades","pote","potes","saco","sacos"]);
const GLUE_W = new Set(["de","do","da","dos","das","com","sem","para","pra","em"]);

export function norm(s){ return (s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9 ]+/g," ").replace(/\s+/g," ").trim(); }

/* singular e plural: "paes"→pao, "limoes"→limao, "cereais"→cereal, "legumes"→legume */
export function variants(tok){
  const v = [tok];
  if (tok.length < 4) return v;
  if (tok.endsWith("oes") || tok.endsWith("aes")) v.push(tok.slice(0,-3) + "ao");
  if (tok.endsWith("ais")) v.push(tok.slice(0,-3) + "al");
  if (tok.endsWith("ns")) v.push(tok.slice(0,-2) + "m");
  if (tok.endsWith("es")) v.push(tok.slice(0,-2));
  if (tok.endsWith("s")) v.push(tok.slice(0,-1));
  if (tok.endsWith("zinho") || tok.endsWith("zinha")) v.push(tok.slice(0,-5));
  if (tok.endsWith("zinhos") || tok.endsWith("zinhas")) v.push(tok.slice(0,-6));
  return v;
}
/* a palavra (ou frase) existe no dicionário de palavras? (usado ao dividir frases em itens) */
export function dictHas(text){
  const n = norm(text); if (!n) return false;
  if (PHRASE_MAP.has(n) && !KW_MAP.has(n)) return true;
  return variants(n).some(x => KW_MAP.has(x));
}
export function phraseKeys(){ return PHRASE_MAP.keys(); }

function within1(a, b){
  if (a === b) return true;
  const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true; // uma letra trocada
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // duas letras invertidas
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); // uma letra a mais ou a menos
}
function fuzzyCat(tok){
  if (tok.length < 6) return null;
  let found = null;
  for (const [k, c] of KW_MAP) {
    if (k.length < 5 || k.includes(" ") || Math.abs(k.length - tok.length) > 1) continue;
    if (variants(tok).some(v => within1(v, k))) { if (found && found !== c) return null; found = c; }
  }
  return found;
}

export function builtinCat(text){
  const t = norm(text); if (!t) return null;
  const padded = " " + t + " ";
  for (const [p, c] of PHRASE_LIST) if (padded.includes(" " + p + " ")) return c;
  const toks = t.split(" ").filter(x => x && !/^\d/.test(x) && !UNIDADES.has(x) && !GLUE_W.has(x));
  for (const tok of toks) for (const v of variants(tok)) if (KW_MAP.has(v)) return KW_MAP.get(v);
  for (const tok of toks) if (SOFT_MAP.has(tok)) return SOFT_MAP.get(tok);
  for (let i = 0; i + 1 < toks.length; i++) { const two = toks[i] + " " + toks[i+1]; if (SOFT_MAP.has(two)) return SOFT_MAP.get(two); }
  for (const tok of toks) { const c = fuzzyCat(tok); if (c) return c; }
  return null;
}
