# Topus — registro compartilhado entre Claude e Codex

## Estado atual

- 2026-12-18 · Claude · `claude/corrige-convite` — Convite com mensagem de erro correta quando o servidor não responde e novo botão Cancelar convite (só para quem nunca entrou), com a Edge Function `cancelar-convite`. A função `convidar-usuario` precisa ter exatamente esse nome no Supabase (o editor já tirou o hífen e deixou `convidar-usu-rio`). Decisão do dono: demitido se desativa, não se exclui. Typecheck, 64 testes e build passaram; função nova ainda não publicada nem testada.

- 2026-12-18 · Claude · `claude/usuarios-loja` — Responsável da loja: novo papel `responsavel` (definido só pelo dono no SQL Editor/`primeira-loja.sql`), página Ajustes > Usuários (só para ele, só com internet, oculta na demonstração) para convidar por e-mail, reenviar convite e ativar/desativar a equipe da própria loja. Migração `20261218000002_responsavel_da_loja.sql` (papel, `sou_responsavel`, gatilho que só deixa o responsável mudar `ativo` da equipe, nunca de si ou de outro responsável) e Edge Function `convidar-usuario` (chave de serviço só no Supabase). Typecheck, 64 testes e build passaram. NÃO executados: testes de banco novos (sem PostgreSQL local), a função e o fluxo real de convite; sem conferência visual. Pendente do dono: aplicar a migração, publicar a função, liberar `/nova-senha` nas URLs de redirecionamento e definir o responsável de cada loja. Sugestão: o link do convite cai em Nova senha; um texto próprio de boas-vindas pode vir depois.

- 2026-12-18 · Claude · `claude/pendencias-fotos` — Visita feita: problemas com fotos e tipo digitado (RPC atualizada na mesma migração). Pendências lançadas agora têm Editar (tipo, ambiente, descrição, observação da resolução e novas fotos) e Excluir (com confirmação; apaga as fotos ligadas). Sem migração nova: as permissões de update/delete já existiam. Typecheck, testes e build passaram; sem conferência visual.

- 2026-12-18 · Claude · `claude/pendencias-fotos` — Nova pendência ganhou fotos (câmera ou galeria) e, ao escolher "Outro", campo para digitar o tipo. Resolver agora abre janela com observações e fotos (opcionais); a lista mostra fotos do problema, observação e fotos da resolução. Migração `20261218000001` (colunas `tipo_texto`, `resolucao` em pendências; `pendencia_id`, `etapa_pendencia` em fotos) precisa ser aplicada no Supabase pelo dono. Typecheck, testes e build passaram; sem conferência visual, Lighthouse ou WCAG e sem testes novos. Limite: problemas registrados em "Visita feita" seguem sem foto. Próximo passo: aplicar a migração e conferir em demonstração.

- **Claude, branch `redesign-visual`, etapa 7 (transições):** escala de movimento do transitions.dev nos tokens (`--duration-*`, `--ease-*`, `--distance-*`, `--scale-*`, `--blur-*`; nomes antigos `--mov-*` e `--curva` viraram apelidos). Janelas abrem em 250 ms e fecham em 150 ms (saída animada, fecha na hora com movimento reduzido). Entrada suave a cada troca de página, menu da conta com origem no avatar, avisos com desfoque leve, toque nos botões, abertura com fade e desfoque e as mesmas curvas. Removido `contraste.ts` (cor por loja) e o teste dele; título de Ajustes virou "Demonstração". Só CSS e um ajuste em Janela.tsx; sem biblioteca nova. Não usei transitions-ui-generation. Limite: movimentos não medidos em aparelho físico.

- **Claude, branch `redesign-visual`, ajuste de Ajustes:** no computador o menu virou barra lateral à esquerda (com Sair no fim); no celular saiu a opção de tema (fica só o botão do cabeçalho). Rodapé novo com empresa vinculada, versão do app e "Topus 2026 · Todos os direitos reservados".

- **Claude, branch `redesign-visual`, etapa 5 lote 3 (Fotos, Ajustes, Cadastros, Conta, Sobre, Fila):** Fotos e os cadastros de Clientes e Montadores usam a barra de ações (pesquisa local; Adicionar = Novo cliente/montador). Ajustes, Conta, Sobre e Fila sem barra de pesquisa. Telas de Acesso herdam os tokens novos (não reestilizadas à parte). Funções preservadas. Pendente: etapa 6 (revisão, Lighthouse, WCAG, abertura, ícones PNG do PWA, docs e AGENTS.md).

- **Claude, branch `redesign-visual`, etapa 5 lote 2 (Obras, Obra, Nova obra):** Obras usa a barra de ações (pesquisa local da lista, Filtrar = painel de filtros com marca azul quando ativo, Adicionar = Nova obra). Obra e Nova obra sem a pesquisa; Editar obra no título. Campos de formulário agora com fundo da superfície e borda visível. Botões deixam de quebrar palavra. Funções preservadas. Pendente: lote 3.

- **Claude, branch `redesign-visual`, etapa 5 lote 1 (Hoje e Agenda):** `Pagina` ganhou a barra de ações (pesquisa à esquerda; Filtrar e Adicionar só com ícone, com aria-label e tooltip) e o topo sem logo/título duplicado no celular. Hoje: Adicionar = Nova obra. Agenda: Filtrar = montador, Adicionar = Agendar visita; visita de montador com barra azul de 3 px. Funções preservadas. Pendente: lotes 2 e 3 (as demais páginas mostram a barra com pesquisa até serem revisadas).

- **Claude, branch `redesign-visual`, etapa 4:** cabeçalho do computador sem busca e sem + (ficam para a barra de ações da etapa 5; busca segue em Ctrl K), avatar com nome e loja, botão de tema em caixa com borda. Calendário, seletor de horário, opções de montador e botões reestilizados (azul só em seleção e ação). Funcionamento, teclado e componentes já existentes preservados. Typecheck, 73 testes e build ok; conferido em demonstração. Limites: Lighthouse e revisão WCAG completa ficam para a etapa 6.

- 2026-12-18 · Codex · Commit local em `codex/cabecalho-sobrio` — Ajustes reformulado com navegação agrupada no topo do computador, conteúdo em largura total e rolagem única. Cadastros, Conta, Sobre, demonstração e saída preservados. Celular mantém páginas individuais com grupos delimitados. Azul sóbrio, cantos de 8 px, contagens sem caixas e seletores que permitem quebra de linha. Guia de interface atualizado. 73 testes, typecheck e build de demonstração passaram; revisão estática manual sem skills específicas do CLAUDE, capturas novas, Lighthouse ou auditoria WCAG. Conferência visual pendente pelo bloqueio de navegador registrado. Apenas commit local, sem push ou atualização do PR #46. Próximo passo: conferir as seções de Ajustes em ambos os temas e tamanhos.

- 2026-12-18 · Codex · Commit local em `codex/cabecalho-sobrio` — Reformulação estrutural da ficha da obra: informações e contatos agrupados no topo; próxima ação em faixa independente com horário e botões; andamento/resumo à esquerda e painel de abas à direita no computador. Celular segue a sequência informação → próxima ação → andamento recolhível → abas. Listas internas sem caixas aninhadas, galeria vazia mais compacta e ações que quebram linha quando necessário. Todos os campos, abas e fluxos mantidos. Guia de interface atualizado. 73 testes, typecheck e build de demonstração passaram (entrada JS 187,75 kB gzip). Revisão estática; skills específicas do CLAUDE indisponíveis e conferência visual, capturas, WCAG e Lighthouse pendentes pelo bloqueio de navegador registrado. Apenas commit local, sem push ou alteração do PR #46. Próximo passo: conferir a nova organização em computador e celular.

- 2026-12-18 · Codex · Commit local em `codex/cabecalho-sobrio` — Ficha interna da obra com status em texto e ícone, montadores sem selos, separação do cabeçalho, azul sóbrio nas ações, abas com contagens entre parênteses e sublinhado fino. Superfícies de acompanhamento, listas, resumo do cliente e galeria vazia com contornos discretos e cantos de 8 px; metadados com mais respiro. Abas, campos, fluxos e funções preservados. 73 testes, typecheck e build de demonstração passaram (entrada JS 187,75 kB gzip). Revisão estática manual; skills específicas do CLAUDE indisponíveis. Sem captura posterior, Lighthouse ou auditoria WCAG pelo bloqueio de navegador já registrado. Sem push ou atualização do PR #46, conforme pedido. Próximo passo: conferir Fotos, Visitas, Pendências, Ambientes e Dados nos dois temas.

- 2026-12-18 · Codex · Commit local em `codex/cabecalho-sobrio` — Obras passou de cartões grandes para lista no computador, com miniatura e colunas Cliente, Status, Montador e Próxima visita. Status com nome e ícone sem selo preenchido, montadores sem caixa, filtros ativos neutros e cantos de 8 px. Lista móvel, altura usada pela virtualização, filtros e ações preservados. 73 testes, typecheck e build de demonstração passaram (entrada JS 187,73 kB gzip). Revisão estática manual; skills específicas do CLAUDE indisponíveis, sem novas capturas, Lighthouse ou revisão WCAG completa pelo bloqueio de navegador registrado. Sem push e sem atualização do PR #46, por instrução do dono. Próximo passo: conferir Obras nos dois temas e larguras antes de continuar.

- 2026-12-18 · Codex · PR #46 — Ajustada a legibilidade de Hoje após a captura enviada pelo dono: superfícies discretas por seção e indicador, cantos de 8 px, ícones próximos aos rótulos, contagens entre parênteses e ações secundárias novamente reconhecíveis como botões. Mantidos layout, azul sóbrio e linhas internas. 73 testes, typecheck e build de demonstração passaram novamente (entrada JS 187,64 kB gzip). Análise da captura fornecida e revisão estática manual; sem captura posterior, Lighthouse ou auditoria WCAG. Skills específicas do CLAUDE indisponíveis. Próximo passo: conferir o resultado no navegador.

- 2026-12-18 · Codex · PR #46, `codex/cabecalho-sobrio` — Acabamento sóbrio aplicado à aba Hoje: indicadores e seções sem caixas preenchidas, divisórias discretas, contagens sem selos, ações secundárias sem fundo permanente e azul moderado nas ações principais. Atrasos mantêm texto, ícone e linha vermelha. Saudação, data, três indicadores, colunas, informações e ações preservados. Nova execução: 73 testes, typecheck e build de demonstração passaram (entrada JS 187,65 kB gzip). Revisão estática manual; skills específicas do CLAUDE indisponíveis. Sem capturas ou validação visual, WCAG e Lighthouse nesta entrega pelo bloqueio de navegador já registrado. Próximo passo: conferir Hoje nos dois temas antes de avançar para outras abas.

- 2026-12-18 · Codex · `codex/cabecalho-sobrio` (base `minhas-alteracoes`) — Primeira aplicação da direção aprovada: cabeçalho do computador com azul sóbrio nos dois temas, navegação com sublinhado fino, busca e Fotos sem fundo permanente, controles e menu de conta com raio de 8 px. Organização de Hoje e conteúdo das abas preservados. 73 testes, typecheck e build de demonstração passaram; contraste calculado de Nova obra: 6,10:1 claro e 6,68:1 escuro. Revisão estática com terminal, sem skills específicas do CLAUDE disponíveis; sem novas capturas, Lighthouse ou auditoria WCAG completa (navegador integrado sem acesso local e Chrome não autorizado nesta sessão). Próximo passo: conferir visualmente o cabeçalho antes de avançar para Obras. PR destinado a `minhas-alteracoes`, sem merge automático.

- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Corrigida a saudação para usar `!` somente depois do nome, como em “Bom dia, Mateus!”. Validações ainda não executadas. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Corrigida a posição do `!` para aparecer depois do nome na saudação da aba Hoje. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Adicionado `!` ao fim da saudação da aba Hoje. Validações ainda não executadas. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Adicionada opção temporária Comic Sans ao seletor para verificar visualmente se a troca de fonte alcança toda a interface. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Reforçada a aplicação global da fonte escolhida em body, campos e botões, com prioridade no token `--fonte`. Testes, typecheck e build passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Seletor de fontes passou a aplicar explicitamente a família escolhida por `data-fonte`, garantindo a troca dos tokens tipográficos. Testes, typecheck e build passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Source Sans 3 incluída localmente nos pesos 400, 600 e 700, com licença, para o seletor temporário de fontes funcionar de verdade. Testes, typecheck e build passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Criado seletor temporário de fontes em Ajustes para comparar Esquadro/Atkinson, Inter, Source Sans 3 e IBM Plex Sans. Alternativas usam fontes do sistema quando disponíveis. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Caixas de Pendências abertas e Obras sem agendamento voltaram a ter altura natural, removendo o espaço vazio criado pelo alinhamento vertical. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Removida a caixa cinza das obras sem agendamento; miniatura, nome do cliente e status foram preservados. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Cada obra sem agendamento recebeu uma caixa cinza própria na aba Hoje, com estado de hover preservado. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Obras sem agendamento na aba Hoje passaram a usar miniatura de capa (ou iniciais), nome do cliente e status em linha, no padrão da lista de obras do celular. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Caixas da aba Hoje passaram a preencher o espaço vertical disponível; Obras sem agendamento acompanha a margem inferior de Visitas de hoje no computador. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Corrigido o hover do indicador Visitas atrasadas para preservar os cantos arredondados da caixa. Testes e typecheck passaram. Push não realizado.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Data da abertura centralizada abaixo da saudação da aba Hoje. Testes e typecheck passaram. Push não realizado, conforme pedido.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Saudação da aba Hoje centralizada horizontalmente no cabeçalho do computador. Testes e typecheck passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Os três indicadores restantes da aba Hoje passaram a ficar em caixas separadas, também no computador. Testes e typecheck passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Removido o indicador numérico Fotos hoje da aba Hoje. Os demais números foram preservados. Testes e typecheck passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Removidos da aba Hoje os blocos Visitas de amanhã e Próximas visitas; atrasadas e visitas de hoje foram preservadas. Testes e typecheck passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Removidas da aba Hoje as seções Fotos dos últimos 7 dias, Obras por status e Últimas movimentações. O indicador Fotos hoje foi preservado. Testes, typecheck e build passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Na Agenda semanal, a Equipe da loja passou a ficar em uma caixa própria, separada da tabela dos montadores. Testes, typecheck e build passaram.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — Na aba Hoje, a data da abertura passou para baixo da saudação.
- 2026-12-18 · Codex · Em andamento na branch `minhas-alteracoes` — CPF e e-mail de clientes, além de CPF e endereço de montadores, saíram da interface e das buscas; dados do banco preservados.

Etapas 1 a 4 entregues. O dono autorizou a mudança do fluxo de captura no celular. Administração e Edge Functions da etapa 5 continuam fora do escopo. O dono decide o merge. Antes de editar, consulte o PR da rodada e o procedimento em [CLAUDE.md](CLAUDE.md).

## Entregas recentes

- 2026-12-17 · Codex · `codex/hoje-rodada-2` — Hoje com oito fotos recentes, expansão da galeria, acesso à Agenda e ações alinhadas no celular. 73 testes, typecheck e build passaram. Chromium em seis larguras e dois temas, dados locais cheios e vazios simulados. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/refino-ajustes` — Ajustes com grupos e totais no celular, colunas de contatos, busca com contagem e perfil unificado. 73 testes, typecheck e build passaram. Playwright local em seis larguras nos dois temas. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/refino-agenda` — Agenda com contagens diárias, cartões semanais compactos e horário à esquerda na visão diária. 73 testes, typecheck e build passaram. Playwright local em seis larguras nos dois temas. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/refino-ficha` — Ficha com horário em destaque, montador separado, pendências sem repetição e filtros de ambientes em linhas. 73 testes, typecheck e build passaram. Playwright em seis larguras e dois temas com dados locais. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/refino-obras` — Lista de Obras com total filtrado, busca e filtros alinhados e horários nos cartões do computador. Passaram 73 testes, typecheck e build local. Chromium em seis larguras e dois temas. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/hoje-agenda-livre` — Fotos abaixo da agenda no computador sem visitas nem atrasos. Inclui #39, incorporado à branch da logo após #38. Testes, typecheck e build passaram. Chromium em seis larguras e dois temas com agenda vazia simulada e preenchida.

- 2026-12-17 · Codex · `codex/refino-hoje` — Hoje com indicadores compactos no celular, visitas feitas e fila única de pendências por antiguidade. 73 testes, typecheck e build passaram. Capturas locais antes e depois no Chromium, seis larguras e dois temas.

- 2026-12-17 · Codex · PR #38 — Mesma inicial azul no login, nova senha e cadastro do nome. Testes, typecheck e build passaram. Login revisado manualmente no Chromium com Playwright em 360 px claro e 1440 px escuro.

- 2026-12-17 · Codex · `codex/t-inicial` — T azul substitui a inicial do nome na abertura e nos cabeçalhos. Marca isolada das telas de acesso preservada. Passaram 73 testes, typecheck e build local. Playwright com Chromium em seis larguras e dois temas. Revisão manual sem skills de design ou aparelho físico.
- 2026-12-17 · Codex · `codex/topus-centralizado` — Primeira etapa no computador sobre o PR #36. Cabeçalho em uma linha, perfil com tema, Fotos, páginas centralizadas e Hoje com saudação e duas colunas. Ajustes com menu compacto, cadastros adaptáveis e Conta sem saída duplicada. Passaram 73 testes, typecheck e build local. Playwright com Chromium de 393 a 2560 px nos dois temas, com e sem conexão. Revisão manual sem skills de design ou aparelho físico.
- 2026-12-17 · Codex · `codex/superficies` — Superfícies sem contornos decorativos, cantos de 8 a 24 px e controles compartilhados. Passaram 73 testes, typecheck e build local. Capturas antes e depois em Chromium com 393 e 1440 px nos dois temas, incluindo Hoje, Agenda, Obras, detalhe e Ajustes. Removida a linha inferior do campo compartilhado e verificados foco e erro. Seletores de ambiente com raio de 14 px. Conferido foco de teclado no agendamento. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/menu-sem-contornos` — Removidos contornos visíveis dos quatro links do menu no computador. Passaram 73 testes, typecheck e build local. Playwright nos dois temas com Agenda ativa, área de clique e foco de teclado. Revisão manual sem skills de design.

- 2026-12-17 · Codex · `codex/azul-topus` — Azul #326FEA da logo nos dois temas, abertura, ações, montagem e avatares. Índigo e azul compartilham uma opção sem alterar registros. 73 testes, typecheck e build local passaram. Marca completa com nome ampliado e alinhado ao símbolo na abertura e nos cabeçalhos. Playwright em seis larguras de 360 a 1440 px nos dois temas. Contraste branco sobre azul 4,57:1. Texto azul pequeno em cinza pode ficar abaixo de 4,5:1. Revisão manual sem skills de design.
- 2026-12-17 · Codex · `codex/hoje-e-recarga` — Removida a agenda semanal da Hoje. Abertura a cada carregamento e ícones azuis do navegador e PWA. Passaram 73 testes, typecheck e build local. Chromium com recarga, reabertura, movimento reduzido e Hoje em duas larguras. Conferidos manifesto e cache. Revisão manual sem skills de design ou aparelho físico.

- 2026-12-17 · Codex · `codex/simbolo-abertura` — T da abertura no azul do ícone iOS em ambos os temas. Passaram 73 testes, typecheck, build local e conferência em Chromium móvel simulado com recarga. Revisão manual sem skills de design ou iPhone físico.


- 2026-12-17 · Codex · `codex/abertura-topus` — Abertura de 1,2 s em CSS por sessão de aba, com movimento reduzido respeitado. 73 testes, typecheck e build de demonstração passaram. Chromium móvel simulado em claro e escuro, recarga e nova abertura offline. Falta validar no aparelho após o merge.

- 2026-12-17 · Codex · `codex/telas-internas` — Telas internas e painéis carregados na abertura. Fotos e ZIP seguem sob demanda. 73 testes, typecheck e build de demonstração passaram. Chromium móvel offline reproduziu a tela vazia em cinco rotas antes e nenhuma depois. Entrada cresce 24,5 kB com gzip. Conferir no celular após o merge.

- 2026-12-17 · Codex · `codex/abas-celular` — Abas principais carregadas na abertura. Chromium móvel offline mostrou o estado vazio em quatro abas antes e nenhuma depois. 73 testes, typecheck e build de demonstração passaram. Acréscimo de 22 kB compactados na entrada. Conferir no aparelho após o merge.

- 2026-12-17 · Codex · `codex/alinha-hoje` — Marca alinhada à esquerda no celular e ícones de estados vazios da Hoje com 24 px. Passaram 73 testes, typecheck e build local. Playwright em cinco larguras com dados locais e revisão manual sem skills de design. Marca SVG incorporada com a cor do texto do tema. Conferidos os dois temas com pageshow simulado. Falta conferir no iPhone físico.

- 2026-12-17 · Codex · `codex/topus-sem-simbolo` — Apenas o nome Topus na entrada e no cabeçalho, com ícones externos preservados. Passaram 73 testes, typecheck e build local. Playwright em cinco larguras nos dois temas e conferência da marca compacta. Revisão manual sem skills de design.

- 2026-12-17 · Codex · `codex/icone-ios` — Ícone Apple com T azul sobre fundo branco e novo nome de arquivo. Passaram 73 testes, typecheck e build local. Conferidos cache, dimensão e contraste em fundos simulados. Revisão manual sem skills de design. Falta confirmar o tratamento automático em iPhone físico.

- 2026-12-17 · Codex · `codex/marca-topus` — Marca e ícones vetorizados pelas referências enviadas. Faixa azul nos dois temas. Passaram 73 testes, typecheck e build local. Playwright em cinco larguras na entrada e verificação da marca compacta. Conferidos manifesto e cache. Sem skills de design ou teste em aparelho físico. Próximo passo é revisar a prévia.

- 2026-12-17 · Codex · `codex/atualizacao-pwa` — Verificação ao abrir, voltar ao app e reconectar. Recarga automática antes de interagir e confirmação em Ajustes → Sobre o app depois disso. 73 testes, typecheck, build de demonstração e Playwright no Chromium móvel simulado passaram. Falta validar no aparelho após o merge.

- 2026-12-17 · Codex · PR #23 (em revisão, baseado no PR #22) — Cor azul fixa no lugar da cor configurável por loja, conforme pedido do dono. Azul escuro no tema claro e azul claro no escuro; removida aplicação dinâmica da cor da loja na sessão. Passaram 73 testes, typecheck e build de demonstração. Próximo passo: revisar o preview atualizado e fazer merge após o PR #22.

- 2026-12-17 · Codex · `codex/ficha-obra` — Ficha da obra com lateral de acompanhamento, etapas verticais recolhíveis no celular, abas com contagens, edição no topo e galeria integrada. Preview normal da loja, PR #20 separado. Passaram 73 testes, typecheck e build local. Playwright verificou sete larguras e dois temas com e sem fotos. Revisão manual sem skills de design, axe ou Lighthouse. Próximo passo é revisar o preview.

- 2026-12-17 · Codex · PR #21 — Corrigido o botão Livre que excedia as linhas vazias em 12 px. Playwright verificou semanas vazias e mistas, clique por linha e ausência de rolagem vertical extra em semana vazia (900, 1280 e 2048 px nos dois temas). Passaram 73 testes, typecheck e build de demonstração. Revisão manual sem skills de design. Próximo passo é conferir o preview.

- 2026-12-17 · Codex · `codex/agenda-semanal` — Agenda por responsável com cartões, resumo semanal, filtro e detalhes. PR #20 preservado. Passaram 73 testes, typecheck e build de demonstração. Playwright local com dados do #20 em seis larguras e dois temas, incluindo criação, troca de horário e conclusão. Revisão manual sem skills de design, axe ou Lighthouse. Próximo passo é revisar a Agenda.

- 2026-12-17 · Codex · PR #19 — Agenda compacta, colunas adaptadas, contadores e disponibilidade simplificada. Passaram 73 testes, typecheck e build de demonstração. Playwright em cinco larguras e dois temas com dados de exemplo e cenário reduzido. Sem skills de design, axe ou Lighthouse. Próximo passo é revisar o preview.

- 2026-12-16 · Codex · `codex/painel-hoje` — Seis resumos em Hoje e galeria com rolagem. Disponibilidade considera montadores cadastrados sem visita no dia. Passaram 73 testes, typecheck e build de demonstração. Playwright em cinco larguras e dois temas. Sem skills de design, axe ou Lighthouse. Próximo passo é revisar o PR.

- 2026-12-16 · Codex · `codex/barra-visual` — Barra de Obras apenas visual. Seleção por status em Filtros. Passaram 73 testes, typecheck e build de demonstração. Playwright validou a barra isolada em cinco larguras e dois temas. Skills de design indisponíveis. Falta revisão da tela completa no PR.

- 2026-12-16 · Codex · `codex/cartoes-e-contornos` — Hoje sem frases duplicadas nos quatro cartões vazios. Bordas contínuas e cantos arredondados. Passaram 73 testes, typecheck e build de demonstração. Playwright verificou CSS isolado em cinco larguras e dois temas. Skills de design indisponíveis. Falta revisar as telas completas no PR.

- 2026-12-16 · Codex · `codex/foto-celular` — Ambiente antes da câmera e legenda opcional por foto após a captura. Desktop preservado. Passaram 73 testes, typecheck e build de demonstração. Playwright simulou duas capturas. axe sem violações no painel em cinco larguras e dois temas. Lighthouse móvel na entrada 97/100/100. Falta validar a câmera em aparelho físico.

- 2026-12-16 · Codex · [PR #15](https://github.com/Mcbehnck/topus/pull/15) — Organização da documentação, instruções para alternar entre os assistentes e retirada do cache TypeScript do Git. Sem mudanças no aplicativo. 73 testes, typecheck e build de demonstração passaram. Entrada de 151,36 KB gzip. Revisão estática com Git e terminal. Skills de design do Claude indisponíveis. Sem nova auditoria visual, WCAG ou Lighthouse.
- 2026-12-16 · [PR #14](https://github.com/Mcbehnck/topus/pull/14) integrado — Base monocromática, navegação horizontal no computador, grade de Obras e ajustes de densidade. Cores de loja e semânticas preservadas. Validação visual ainda pendente.

Propostas e auditorias anteriores estão no [histórico anterior à consolidação](https://github.com/Mcbehnck/topus/tree/b47a398/docs). Registre aqui as decisões duradouras e mantenha as notas de execução no PR.

## Continuidade técnica

- A troca de Esquadro para Topus preservou a fonte Esquadro Sans e as chaves locais `esquadro-…` para não perder sessões, preferências ou alterações pendentes. O arquivo `wrangler.jsonc` já usa Topus. Confirme com o dono o estado das URLs externas antes de qualquer mudança.
- A interface acessa o repositório. O Supabase usa RLS por loja e armazenamento privado. As alterações locais entram na fila de saída. A sincronização usa Realtime, abertura, reconexão e verificação periódica. Se o servidor recusar uma alteração, o app avisa e recompõe o estado local.
- A fila de fotos, a compressão em worker, o download em ZIP e a PWA offline devem continuar funcionando. A configuração inicial está em [supabase/LEIAME.md](supabase/LEIAME.md).

## Decisões do dono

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
  visita feita ou pendência passam na frente. Ordem dos filtros: Aguardando vistoria, Em produção, Obra com pendência, Liberada, Em montagem, Assistência, Concluída.
- Link do mapa usa rua, número, bairro, cidade e CEP (sem estado fixo).
- Conflitos: última gravação vence, por campo; exclusão vence edição.
- Nova obra no celular em 5 passos, um por tela.
- A obra abre na aba Fotos (abaixo do cabeçalho com as informações da obra).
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

## Ideias sem autorização de implementação

- Teste de usabilidade no celular com uma equipe de loja.
- Avaliar se Voltar no Android deve fechar primeiro a janela aberta.
