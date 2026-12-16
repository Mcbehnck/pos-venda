# AGENTS.md — orientações para o Codex no Topus

## Objetivo desta fase

Dar continuidade ao Topus, PWA multiempresa de pós-venda e montagem de móveis planejados, com foco **exclusivamente em melhorias estéticas e de usabilidade autorizadas pelo dono**. Não alterar funcionalidades, regras de negócio, entidades, campos nem fluxos sem autorização explícita.

## Fontes de verdade e precedência

Antes de qualquer tarefa, leia:
1. `CLAUDE.md` — regras permanentes originais (continuam válidas).
2. `REGISTRO.md` — histórico e decisões; **a decisão mais recente prevalece** sobre especificações antigas.
3. `README.md` — execução, testes e modo de demonstração.
4. Todos os arquivos de `docs/`, especialmente `design-system.md`, `especificacao-interface.md` e revisões.

Consulte também `src/estilos/tokens.css`, `src/estilos/base.css`, `src/interface/`, `src/telas/`, `src/app/`, `src/dados/` e as configurações antes de mudar código. Se uma orientação documental conflitar com comportamento recente aprovado e registrado, preserve a decisão mais recente e sinalize o descompasso; não “corrija” a interface para uma proposta já superada.

Este arquivo é um complemento operacional para o Codex, **não substitui nem replica integralmente** o `CLAUDE.md`.

Para decisões de produto, siga os requisitos do dono. Registre sugestões fora do escopo em `REGISTRO.md` e aguarde autorização. Em caso de dúvida que afete o resultado, apresente opções e uma recomendação. Para tarefas exclusivas do dono, siga a seção Conduta de `CLAUDE.md`.

## Regras invariáveis

- Responda em português do Brasil, objetivamente, sem inventar resultados nem capacidades.
- Não pressupor que clientes ou montadores usam o aplicativo; não fixar marca de uma loja no produto. Usar **ambiente**, nunca “cômodo”.
- Preservar TypeScript estrito, regras puras e testes, React, camada de repositório, Supabase e RLS por loja, Dexie, operações offline, fila e sincronização, fotos, PWA/service worker, Cloudflare e personalização visual de cada loja.
- Nunca acessar ou alterar dados de produção para testes visuais; usar exclusivamente o **modo de demonstração**, sem variáveis Supabase, conforme `README.md`.
- A interface usa o repositório de dados definido em `src/app/repositorio.ts`. Nunca acesse o Supabase diretamente pelas telas. Nunca peça senhas nem exponha segredos no navegador ou no Git.
- Sem `select`, controles nativos de data/hora, `alert` ou `confirm`; reutilizar componentes existentes.
- Em celular, formulários com digitação ocupam a página e não recebem foco automático.
- Compatibilidade: 360, 390, 768, 1280 e 1920 px, temas claro e escuro, diversas cores de loja, teclado e movimento reduzido.
- WCAG 2.1 AA; Lighthouse móvel ≥ 90 em Desempenho, Acessibilidade e Boas práticas; JavaScript inicial ≤ 200 KB gzip. Medir e relatar, nunca presumir conformidade.

## Design e implementação

- Reutilizar tokens de `src/estilos/tokens.css` e componentes de `src/interface/`. `docs/design-system.md` explica as regras de contraste, cores de status fixas, tipografia, espaçamento e interação.
- Conservar a cor e o logo configuráveis por loja, temas claro/escuro, estados de foco e textos acessíveis. Status não pode ser comunicado apenas por cor.
- Preferir alterações pequenas e localizadas. Evitar refatorações funcionais ou alterações de dependências em rodadas puramente visuais.
- Respeitar as decisões visuais mais recentes de `REGISTRO.md`, inclusive quando `docs/proposta-interface.md` ou `docs/especificacao-interface.md` ainda descreverem variantes anteriores.
- As skills `frontend-design`, `design:design-system`, `design:ux-copy`, `dataviz`, `design:design-handoff`, `design:design-critique`, `design:accessibility-review`, `design:user-research` e `design:research-synthesis` são referências históricas do Claude, **não garantia de disponibilidade no Codex**. Antes de cada rodada, verifique skills/ferramentas efetivamente instaladas, use as adequadas se disponíveis e registre as utilizadas. Se indisponíveis, aplique as regras documentadas manualmente e informe a limitação; nunca alegue ter executado skill ausente.

## Validação visual em demonstração

- Com Node.js 22 ou superior, execute `VITE_SUPABASE_URL='' VITE_SUPABASE_PUBLISHABLE_KEY='' npm run dev` em um perfil de navegador isolado. Confirme o modo de demonstração em Ajustes antes de testar os fluxos.
- Para verificar a PWA e medir o Lighthouse, use `VITE_SUPABASE_URL='' VITE_SUPABASE_PUBLISHABLE_KEY='' npm run build` e depois `npm run preview`. O Vite incorpora as variáveis durante o build. Um build comum lê `.env.production`, mesmo que o servidor de preview seja local.
- Capture as telas afetadas antes da edição e repita com os mesmos dados, tema e largura. Confira hierarquia, legibilidade, contraste, alvos de 44 px, ordem e retorno de foco, estados vazios e textos longos. Use `docs/revisao-etapa-3.md` como referência de cobertura.

## Fluxo de entrega

1. Ler as fontes e delimitar a alteração expressamente solicitada; não adicionar funcionalidades.
2. Trabalhar em branch própria, com commits pequenos em português, sem commit direto na `main`; manter **um PR por rodada**, atualizando-o enquanto durar a rodada.
3. Realizar comparação visual antes/depois quando houver ambiente de navegador/capturas disponível; verificar responsividade, dois temas, foco e cores de loja, usando dados de demonstração.
4. Executar `npm test`, `npm run typecheck` e `npm run build` antes de concluir; executar testes adicionais pertinentes, inclusive `npm run test:banco` apenas quando aplicável e quando houver PostgreSQL. Documentar testes não executados e o motivo.
5. Atualizar `REGISTRO.md` a cada entrega com status, alterações, decisões, testes e limitações; histórico mais recente no topo.
6. No PR, explicar o que mudou, como conferir no preview, resultados de testes e auditoria, capturas quando possíveis e ferramentas/skills realmente utilizadas. **Nunca fazer merge nem habilitar auto-merge na main**: isso cabe exclusivamente ao dono.

## Estado conhecido na transição

- O PR #14 adotou base monocromática nos dois temas e navegação horizontal no computador. Confira os valores atuais em `src/estilos/tokens.css`. Preserve as cores semânticas e o ajuste de contraste da loja em `src/dominio/contraste.ts`.
- A régua representa seis etapas. Os sete status incluem Em produção. Consulte `src/dominio/status.ts` e `src/interface/Status.tsx` para distinguir os dois conceitos.

- `REGISTRO.md` registra etapas 1–4 entregues; etapa 5 (administração) ainda não autorizada por esta fase de design.
- O nome passou de Esquadro a **Topus**. Chaves locais `esquadro-…` e fonte Esquadro Sans foram mantidas intencionalmente para preservar dados; não renomear sem plano de migração e autorização.
- Há documentação histórica com instruções visuais superadas (por exemplo: largura do painel Obras, apresentação de status, organização da Agenda móvel e localização de controles de tema). Usar primeiro as decisões mais recentes do registro e o código vigente.
- A existência de código e registros de Lighthouse não equivale a nova medição. Uma rodada sem mudança de interface não exige capturas nem métricas inventadas.
