# REGISTRO.md — andamento

## Status

Etapas 1 a 4 entregues. Nome do produto trocado para Topus; falta renomear o worker na Cloudflare e as URLs no Supabase.

## Histórico (mais recente no topo)

- 2026-12-16 — Transição para o Codex. Atualizado o AGENTS.md existente com as decisões do PR #14, a distinção entre seis etapas e sete status e o procedimento de validação em demonstração. Somente documentação. Vitest passou nos 73 testes, typecheck e build da PWA em demonstração passaram (entrada de 151,36 KB gzip). Revisão estática no terminal com Git. Skills de design do Claude indisponíveis. Sem capturas ou nova auditoria WCAG/Lighthouse nesta rodada documental. Aguardar a próxima orientação visual do dono.

- 2026-12-16 — PR 14: base visual monocromática nos temas claro e escuro, inclusive visualizador de fotos. Preservadas cores semânticas dos status, alertas, avatares e identidade configurável da loja. Sem alteração funcional; validação visual pendente.

- 2026-12-16 — PR 14, revisão transversal aprofundada por inspeção estática: cabeçalho horizontal reestruturado sem altura de área de trabalho estimada; eixo único de margens; Hoje com ações adaptadas à largura das colunas; grade de Obras com nomes legíveis e cartões alinhados; painel individual com contatos/abas consistentes; Agenda mantém blocos independentes; Ajustes mantém listas e elimina coluna vazia em demonstração; Nova obra/endereço utiliza melhor a largura; formulários, diálogos, busca, envio e ambientes com proteções contra transbordamento. Preservadas funções, cores de loja, navegação móvel e temas. Sem acesso a checkout/navegador local (GitHub não resolve DNS no ambiente); npm test/typecheck/build, Lighthouse e inspeção visual não executados. Revisão manual via conector GitHub; sem merge.

- 2026-12-16 — PR 14: correção do layout de Nova obra com seções largas empilhadas; login centralizado; fundo transparente entre as agendas de montadores e equipe; cadastros em lista com colunas de dados no desktop; altura e raio comuns de 44 px e token de raio nos controles do cabeçalho. Sem alteração de regras de negócio. Validação visual e testes pendentes.

- 2026-12-16 — Feedback PR 14: grade de obras, ícone de pendências, Fotos apenas na navegação móvel, cadastros em cartões, Nova obra em colunas e sincronização compacta. Testes pendentes.

- 2026-12-16 — Experimento de layout: navegação horizontal no desktop, área de trabalho integral, paleta neutra azul-acinzentada, indicadores em faixa e painel de três colunas em monitores largos. Rotas e ações existentes preservadas; alternância de rótulos mantém controles de conta e tema. Sem merge; validação de build, acessibilidade e preview pendente.

- 2026-12-16 — Ajuste de densidade no PR de revisão geral: largura útil ampliada, cabeçalhos e cartões compactos, agenda prioritária em Hoje e barra lateral recolhível. Controles de tema e conexão voltam a aparecer ao expandir a barra. Validação visual e testes pendentes.

- 2026-12-16 — Revisão visual transversal autorizada: tokens, navegação, títulos, campos, estados vazios, janelas, Obras, Agenda, Fotos, Ajustes, acesso, criação de obra, busca, Hoje e painéis de ambientes/envio. Superfícies neutras e seleção sem filetes decorativos; cores de ação e status preservadas. Apenas CSS e documentação. Revisão estática; testes locais, Lighthouse, capturas e atualização PWA não verificados. Preview Cloudflare pendente; sem merge.

- 2026-12-16 — Removida a faixa lateral interna do indicador de visitas atrasadas, mantendo fundo, texto e borda vermelhos uniformes. Validação visual pendente.

- 2026-12-16 — Ajuste solicitado no preview de Hoje: removidos os destaques amarelos dos cards de visitas e uniformizado o fundo de Amanhã com os demais painéis, nos dois temas. Mantido o alerta de atraso. Validação local pendente.

- 2026-12-16 — Revisão visual de Hoje autorizada pelo dono: cabeçalho com data completa, indicadores com ícones e destaque de visitas, painéis de agenda/pendências/fotos e estados vazios. Mantidas consultas, ações e regras. Testes locais, auditoria visual, Lighthouse e atualização da PWA não verificados nesta sessão; preview Cloudflare pendente. Sem merge.

- 2026-12-16 — Identidade visual fornecida pelo dono: logotipo e símbolo T vetorizados a partir das referências, sem sombra decorativa; versão clara no tema escuro, favicon e ícones PWA atualizados. Mesmo PR de identidade. Validação visual e testes locais pendentes.

- 2026-12-16 — Rodada visual solicitada pelo dono: marca Topus no topo da barra lateral e de Hoje no celular; nome da empresa abaixo do usuário no rodapé e identificação em Ajustes → Conta, com logo da loja quando configurado. Cores por loja e regras de negócio preservadas. Alterações em branch separada, pendentes de revisão. Testes, build, Lighthouse e capturas não executados nesta sessão de integração GitHub; skills específicas de design não utilizadas. Preview depende do build da Cloudflare.

- 2026-12-16 — Nome do produto trocado de Esquadro para Topus a pedido do dono (título, PWA, tela de entrada, Sobre e
  documentos). Chaves internas de armazenamento no aparelho ("esquadro-…") e a fonte Esquadro Sans ficaram como estão,
  para ninguém perder a sessão, as preferências nem alterações ainda não enviadas. O nome do worker muda depois que o dono
  renomear na Cloudflare.
- 2026-12-16 — Revisão de design geral (design:design-critique, docs/revisao-design-geral.md). Corrigidos os itens 1 a 5,
  escolhidos pelo dono: sem "Nova obra" no topo de Obras no computador (já está na barra lateral); nome da loja menor
  (18 px) e alinhado à esquerda no topo do celular; as 5 abas da obra cabem a partir de 360 px; linhas da Agenda sem
  sobra de altura; visitas de hoje com o botão "Feita" com texto no computador. Primeiro acesso não pede o nome duas vezes.
- 2026-12-16 — Etapa 4, testes do dono com o Supabase: corrigido erro ao agendar visita no Safari (a gravação no aparelho
  não espera nada dentro da transação). Ajustes de interface pedidos: listas vazias sem botão repetido (Obras, Fotos da
  obra, Clientes, Montadores); sem o botão flutuante "Enviar fotos" na obra no celular (a câmera da barra já abre o envio
  da obra); nome da loja sem logo maior (24 px), centralizado na barra lateral, com filete na cor da loja; Nova obra abre
  com a lista de clientes em ordem alfabética; campo em foco só engrossa a borda na cor de foco. Revisões:
  design:accessibility-review (foco 17:1 nos dois temas, filete decorativo, sem falhas) e Lighthouse celular na tela de
  entrada com Supabase: Desempenho 91, Acessibilidade 100, Boas práticas 100.
- 2026-12-16 — Etapa 4, primeira rodada: projeto Supabase criado pelo dono (São Paulo, Data API e RLS automática ligadas).
  Banco em `supabase/migrations` (tabelas da proposta da etapa 1, RLS por `minha_loja()`, chaves estrangeiras com a loja
  para nenhum registro apontar para outra loja, conflito de agenda e horários 07:00–19:00 checados no banco, total de
  fotos e capa por gatilho, `exclusoes` e `arquivos_a_apagar` para a sincronização, RPCs `criar_obra`,
  `salvar_ambientes` e `registrar_visita_feita` idempotentes, buckets privados `fotos` e `marcas`, Realtime). 46 testes de
  isolamento e regras em `supabase/testes` (Postgres local). Repositório Supabase: grava no aparelho na hora e põe a
  alteração numa fila de saída (só os campos alterados); a sincronização envia a fila em ordem, traz o que mudou desde a
  última vez (Realtime, ao abrir, ao voltar o sinal e a cada 5 min) e, se o servidor recusar algo, avisa e refaz o
  aparelho com o que está no servidor. Fotos sobem direto para o Storage com progresso. supabase-js carregado sob
  demanda (JS inicial 150 KB gzip).
- 2026-12-16 — Selo de status sem ícone e sem filete: só o nome, sobre fundo tingido com a cor do status. Obras: mesmo
  respiro entre cliente, status e montador. Obra: "Baixar .zip", "Agendar visita" e "Nova pendência" alinhados à esquerda.
- 2026-12-16 — Agenda do celular não rola mais a página para o lado (um texto para leitor de tela da faixa da semana
  alargava a página).
- 2026-12-16 — Agenda do celular: as visitas do dia ficam embaixo de cada montador e da Equipe da loja; a linha do tempo
  separada saiu, a pedido do dono (a mesma informação continua visível, agrupada por pessoa). Obra: fichas de ambiente sem
  número, título do grupo com "· N fotos". Obras: montador no lugar do bairro; próxima visita centrada à direita.
- 2026-12-16 — Hoje: cada visita em três linhas fixas (cliente, visita, quem faz). Quem faz é o montador da visita ou
  a Equipe da loja; os montadores da obra deixaram de aparecer em visitas que não são deles.
- 2026-12-16 — Hoje: tocar em "Visitas atrasadas" leva à visita (uma: abre a obra; várias: desce até a lista). Barra
  inferior: Fotos vira só o botão centrado, sem texto embaixo.
- 2026-12-16 — Tema saiu de Ajustes e virou três ícones (monitor, sol, lua) na barra lateral, acima do nome do
  usuário; no celular fica no topo de Ajustes. Site publicado na Cloudflare (Workers, `wrangler.jsonc`), com
  pré-visualização por branch: cada PR ganha um endereço de teste; o site principal só muda no merge para a main.
  Configuração no painel: build `npm run build`, deploy `npx wrangler deploy`, preview `npx wrangler preview`,
  Preview URLs ligados e token de API próprio nas abas Production e Previews Base.
- 2026-12-16 — Últimos ajustes do dono: selo de status volta a ter o filete colorido e o fundo; Hoje mostra o nome
  completo da visita e o montador em selo (sem bairro), inclusive nas atrasadas; lista de Obras começa mais larga
  (520 px) e a margem entre lista e obra se arrasta; Agenda mais limpa (sem linhas verticais, ocupação fina só onde há
  visitas; no celular, uma linha por montador com ocupação e horários, e a linha do tempo do dia mantida, com nome completo
  da visita e montador). Sem funções novas.
- 2026-12-16 — Tela Fotos redesenhada para ocupar a tela (frontend-design): no computador, grade de blocos com capa 4:3
  da obra (mínimo 220 px por coluna), busca ao lado do título, grupos "Com visita hoje" e "Outras obras"; no celular,
  lista com capa de 56 px. Sem funções novas.
- 2026-12-16 — Visual aprovado pelo dono depois do antes e depois: montador em selo no canto inferior direito da linha
  da obra; topo da obra com um selo por montador (nome inteiro) e os ambientes dele ao lado; resumo por status recolhido
  numa barra fina que abre ao tocar; linhas de Obras sem a régua compacta; selo de status só com ícone e nome. Filtro por
  montador continua só dentro de Filtros (o atalho de fichas foi testado e descartado).
- 2026-12-16 — Obras: lista ao lado da obra só a partir de 1440 px (abaixo disso a obra abre em página própria), lista
  com 400 px e fotos da obra com no mínimo 128 px; barras de rolagem finas em todo o app. Sugestões para destacar os
  montadores e deixar o visual menos carregado enviadas ao dono (ver Perguntas em aberto).
- 2026-12-16 — Terceira rodada de ajustes do dono: no computador, as janelas de formulário (Enviar fotos, Visita feita,
  Agendar, Filtros etc.) abrem no meio da tela, com 600 px; na Agenda, a Equipe da loja fica num bloco separado, com as mesmas colunas dos montadores (refeito com frontend-design depois da primeira versão, reprovada); Ajustes
  no computador com menu à esquerda e a parte escolhida ocupando a tela (skill frontend-design).
- 2026-12-16 — Segunda rodada de ajustes do dono: Obras no computador não rola mais além do fim; nos Filtros, as opções de
  escolha única mostram um visto à direita no lugar do círculo; item ativo do menu lateral só com fundo escuro, sem faixa
  azul; Hoje reorganizado numa grade de 4 colunas alinhada aos números do dia (skill frontend-design); fonte Esquadro Sans
  (Atkinson Hyperlegible Next com o zero sem traço, licença OFL, ver src/estilos/fontes/LEIAME.md).
- 2026-12-16 — Ajustes pedidos pelo dono depois de testar a etapa 3: nome do dia por extenso ("Terça, 15/12"); Hoje ocupa
  telas largas, com as fotos em toda a largura embaixo; na obra, abas (Fotos, Visitas, Pendências, Ambientes, Dados) também
  no computador, no lugar do índice lateral; chave inglesa como símbolo de montador e ao lado do nome dele; ao marcar a
  entrega técnica como feita, a revisão programada já vem preenchida 5 meses depois. Os 4 alertas moderados e 1 alto do
  `npm audit` são do vite-plugin-pwa (workbox-build), usado só para montar o app; revisar na etapa 4.
- 2026-12-16 — Etapa 3 entregue: todas as telas da especificação funcionando com dados no aparelho (Dexie), fila de fotos com
  compressão em Web Worker, .zip no aparelho, PWA instalável que abre sem conexão. Revisões em docs/revisao-etapa-3.md:
  67 testes, 10 fluxos de ponta a ponta, WCAG 2.1 AA sem falhas pendentes (4 cores de loja, 2 temas), Lighthouse celular
  95–100, JS inicial 150 KB gzip. Skills usadas: frontend-design, design:design-system (auditoria), design:ux-copy,
  dataviz (números do dia, resumo por status, ocupação), design:accessibility-review, design:design-critique.

- 2026-12-16 — Dono aprovou a etapa 2. Especificação escrita com design:design-handoff em docs/especificacao-interface.md.
- 2026-12-16 — Etapa 2 entregue para aprovação: docs/design-system.md, docs/proposta-interface.md, docs/revisao-etapa-2.md e o
  canvas https://claude.ai/artifact/Bgczoz85E8AmuNKSZK5oD7. Skills usadas: frontend-design (direção e marca), design:design-system
  (tokens, status, regra da cor da loja, catálogo), design:ux-copy (textos), dataviz (status validados para daltonismo com o
  script da skill; números do dia, resumo e ocupação), design:design-critique (4 correções feitas).
- 2026-12-16 — Dono aprovou a proposta da etapa 1 e escolheu o nome Esquadro. Início da etapa 2.
- 2026-12-16 — Skills conferidas: as 9 estão disponíveis (frontend-design, design:design-system, design:ux-copy, dataviz,
  design:design-handoff, design:design-critique, design:accessibility-review, design:user-research, design:research-synthesis).
  Usada frontend-design para as opções de nome e marca neutra. Proposta da etapa 1 escrita:
  https://claude.ai/artifact/RXmXMHfVbtTun8CmZxPkQH. Perguntas enviadas ao dono.

## Decisões (2026-12-16, respostas do dono)

- 2026-12-16: dono pediu tirar a linha do tempo da Agenda do celular; as visitas do dia aparecem embaixo de cada
  montador e da Equipe da loja.

- 2026-12-16: mudanças vão em rodadas. Um PR aberto por rodada recebe todas as alterações (cada push atualiza o endereço de
  teste da Cloudflare); o dono faz o merge quando a rodada estiver completa.

- Nome do produto: Topus (antes Esquadro; marca neutra antes do login e ícone do app instalado).
- Proposta da etapa 1 (stack, arquitetura, banco e pontos menores) aprovada.
- Administrador só gerencia lojas e usuários; não abre obras, clientes nem fotos.
- Uma loja por login (sem vínculo de uma pessoa a várias lojas).
- Só o administrador convida e desativa usuários.
- Um endereço de site para todas as lojas; marca da loja aparece depois do login.
- Montador fica só no ambiente (a obra não tem montador próprio). Uma visita de montagem por montador cobre os ambientes dele naquela obra.
- "Entrega" = entrega técnica (etapa 5): antes dela, problema é pendência; depois, assistência. Os 5 meses contam de quando ela foi feita.
- Revisão programada = etapa 6, sem montador. Ao marcar a entrega técnica como feita, "Agendar a próxima visita" já vem com a revisão 5 meses depois da data da entrega técnica, às 08:00, e a pessoa pode ajustar (pedido do dono em 15/12; antes era criada sozinha).
- Três categorias de problema: pendência do cliente (antes da montagem, tipos atuais do cliente), pendência de montagem (até a entrega técnica)
  e assistência (depois). Pendência de montagem e assistência usam os 5 tipos de montagem.
  Status Assistência = assistência aberta; Obra com pendência = qualquer pendência aberta (cliente ou montagem).
- Implantação cria status novo "Em produção": pelo menos um ambiente com data de implantação até hoje e nenhuma visita feita;
  visita feita ou pendência passam na frente. Ordem proposta: Aguardando vistoria, Em produção, Obra com pendência, Liberada, Em montagem, Assistência, Concluída.
- Link do mapa usa rua, número, bairro, cidade e CEP (sem estado fixo).
- Conflitos: última gravação vence, por campo; exclusão vence edição.
- Nova obra no celular em 5 passos, um por tela.
- A obra abre na aba Fotos (abaixo do cabeçalho com as informações da obra).
- Proposta de interface da etapa 2 aprovada.
- Branch da etapa 3: claude/etapa-3-casca.

- 2026-12-16 (etapa 4): Edge Functions (criar loja, convidar e desativar usuário) ficam para a etapa 5, junto com o
  painel do administrador, que é quem as usa. Até lá a primeira loja e a primeira conta são criadas no painel do
  Supabase com `supabase/primeira-loja.sql`. Arquivos de fotos e obras excluídas são apagados do Storage pelo próprio app
  a partir da lista `arquivos_a_apagar`, mantida pelo banco (sem Edge Function).
- 2026-12-16 (etapa 4): "feita em" da visita usa a hora do aparelho no momento do registro (limitada à hora do servidor),
  para a contagem dos 5 meses não mudar quando a visita é registrada sem sinal.

## Perguntas em aberto

Suposições da etapa 3, para o dono confirmar (cada uma é fácil de mudar):

1. Tipo sugerido depois da entrega técnica é revisão; depois da revisão, revisão.
2. Números do dia: "Fotos hoje" conta as fotos enviadas hoje.
3. Nova pendência fora de uma visita, antes da entrega técnica, oferece os tipos do cliente e os de montagem; depois, só os de montagem (assistência).
4. Nova obra exige só o nome do cliente e pelo menos 1 ambiente; endereço e datas são opcionais.
5. Senha: o app não impõe regra própria de tamanho; vale a regra do Supabase (etapa 4).

## Sugestões fora do escopo

(nenhuma)

## Próximos passos

1. Dono testa a casca e aprova o Pull Request da etapa 3.
2. Depois da aprovação: roteiro de teste de usabilidade com a equipe de uma loja (design:user-research).
3. Etapa 4: dono revisa e faz o merge do PR 5 (Supabase já configurado e testado pelo dono).
4. Melhoria anotada: botão Voltar do Android fechar a janela aberta em vez de sair da tela.
