# Previsão de gastos (6 etapas)

Cada etapa em conversa própria. Ao terminar, registrar aqui e em "Progresso" no `CLAUDE.md`.

| # | Etapa | Status |
|---|-------|--------|
| 1 | Locais de compra e local padrão/alternativo por categoria | feito |
| 2 | Preço por item e local, informado ao riscar o item como comprado (tabela `prices`: `env_id`, chave do item via `keyOf`, `place_id`, preço, data; RLS de membro como em `trips`) | feito |
| 3 | Previsão do total na lista (soma dos itens não riscados: preço no local padrão → alternativo → qualquer local) | feito |
| 4 | Edge Function `nfce-parse` (lê NFC-e do RS: itens, preços em centavos, CNPJ/nome do emissor) | feito e no ar |
| 5 | Importar nota: QR ou link/chave → `nfce-parse` → local pelo CNPJ → casamento das linhas com os itens → preços em `S.prices`; vínculos (CNPJ + código → item) e notas já importadas em `nfce_refs` | feito (rodar a migration `20261109140000_nfce_refs.sql`) |
| 5b | Histórico de notas, item novo na conferência, valores sutis na lista (item, categoria, estimativa) com toggle e preço manual | feito (rodar a migration `20261110120000_nfce_notes.sql`); toggle desligado por padrão e controla a seção Notas, com aviso "só do RS" (publicado em 16/12/2026) |
| 5c | Itens por categoria: número da categoria abre a tela de itens (ver, renomear, mover, excluir, adicionar, palavras aprendidas); só interface, sem migration | feito (testar no aparelho) |
| 6 | Importar o PDF da nota (plano C, quando o QR/link não abrir): ler o texto do PDF que o site da Sefaz gera, sem IA, e entregar o mesmo `{issuer, date, accessKey, items, total}` ao fluxo do Estágio 5 | a fazer |
| T1 | Teste: item sem edição na linha, nome editável na folha, categorias em lista única | publicado em 18/12/2026 |
| T2 | Foto do item (miniatura e tela cheia) | publicado em 18/12/2026 (migration rodada); falta testar logado e no celular |

## Fora da previsão de gastos

- PWA instalável: publicado no Cloudflare Pages e testado no celular.
- Nova hierarquia da home (busca e Categorias no topo, abas sublinhadas, card com anel): publicada em 16/12/2026; falta testar logado.
- Ilustrações nas telas vazias e de carregamento (Doodle Icons): publicado; falta conferir no aparelho.
- Revisão de segurança antes dos testes com amigos: correções publicadas; falta rodar a migration `20261214120000_seguranca.sql` e testar logado com a CSP.
- Convite por WhatsApp/e-mail com entrada direta na lista: publicado no PWA, falta testar com outra conta.
- Enviar sugestão no menu do avatar: feito (só envio), publicado; falta testar logado. Prints, texto "Feedback enviado!" e caixa de entrada no app: publicados em 16/12/2026; falta testar logado.
- Clarity com consentimento: publicado; falta conferir a máscara numa gravação.
- Instalar o PWA: faixa "Instalar app" no topo da tela inicial e opção no menu do avatar; publicado em 16/12/2026, falta testar no celular.
