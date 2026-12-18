# Interface do Topus

## 1. Navegação

Consulte [Moldura.tsx](../src/telas/Moldura.tsx), [tela.ts](../src/app/tela.ts) e o [design system](design-system.md).

- Celular até 899 px. Cabeçalho com logo, título da tela e botão de tema. Barra inferior só com ícones (Hoje, Obras, Fotos, Agenda, Ajustes); Fotos é circular e elevada e abre o envio na obra atual ou a escolha de obra. Preserve áreas seguras.
- Computador a partir de 900 px. Cabeçalho único: logo, abas (Hoje, Obras, Fotos, Agenda, Ajustes), botão de tema e avatar com nome e loja. A busca global fica em Ctrl K; a barra de ações de cada página tem pesquisa local, Filtrar e Adicionar (só ícone, com aria-label e dica).
- A partir de 1440 px, Obras pode mostrar a lista e a obra lado a lado.
### Tema

`<html data-tema="claro|escuro">` aplicado por script no `<head>` antes do primeiro desenho; "Sistema" segue `prefers-color-scheme` e muda ao vivo.

## 2. Telas

Use textos curtos em português brasileiro, dirigidos à equipe da loja. Mantenha ações, mensagens e validações existentes.

### Entrar, Nova senha, Seu nome

- Coluna única, máx. 400 px, centralizada no computador. Marca do produto (símbolo e logotipo no azul do tema, 56 px) + "Topus" + título.
- Campos com `<label>` visível, 52 px de altura, `--tipo-corpo`. Senha com botão Mostrar/Ocultar (`aria-pressed`).
- Erro: caixa `role="alert"` acima do botão Entrar. Botão em "Entrando…" e desativado enquanto espera.
- Esqueci minha senha: usa o e-mail digitado; sem e-mail, mostra erro no campo "Digite seu e-mail para receber o link.".
- Seu nome: campo Nome + "Salvar" + "Agora não" (fantasma). "Agora não" só fecha; pergunta de novo no próximo acesso.
- Login de loja desativada ou usuário desativado: mensagem de loja desativada; não entra.

### Hoje

Exibir somente períodos com visitas. Sem visitas de hoje em diante, reunir o aviso em uma faixa e usar duas colunas no computador se não houver atrasos. Destacar contagens que exigem ação. Na semana, disponibilidade significa não ter visita atribuída no dia.

Após amanhã, exibir até cinco visitas. Mostrar obras não concluídas sem visita pendente, as três pendências abertas mais antigas e as cinco últimas movimentações registradas entre visitas feitas, fotos e resoluções. A barra de status é visual e tem legenda com contagens. De segunda a sábado, mostrar visitas e montadores cadastrados sem visitas no dia.

Número "Visitas atrasadas" é tocável quando há atrasos: com uma, abre a obra dela; com várias, desce até a lista Atrasadas.

Visitas no Hoje (atrasadas, hoje, amanhã), sempre em três linhas: cliente; nome completo da visita; quem faz a visita (selo do montador ou selo neutro "Equipe da loja"). Sem bairro.

Preserve a data completa, os quatro indicadores, a agenda, as pendências e as fotos recentes. Destaque atrasos com texto e cor de perigo. Mantenha as ações de visita, reagendamento, contato e resolução de pendências. Adapte os painéis à largura disponível.

### Obras

- Busca, filtros salvos, fichas removíveis e barra de status sem interação, moldura ou texto visível. Os nomes e as contagens ficam disponíveis em Filtros e para leitores de tela.
- Lista no celular, com rolagem virtual para listas grandes. Grade de cartões no computador. Preserve capa, cliente, status, montadores e próxima visita. No computador, Nova obra já fica no cabeçalho.
- Na visão larga, o divisor começa com 520 px para a lista. Preserve o ajuste por arraste e teclado, a restauração da largura e a preferência local.
- Preveja carregamento, erro, lista vazia e busca sem resultados. Evite repetir ações já disponíveis.

### Filtros

Seções na ordem: Ordenar por (escolha única) · Próxima visita (escolha única) · Status (várias, na ordem oficial) · Montador (várias, inclui "Sem montador") · Cidade (várias). Cada opção com contagem à direita calculada com os outros filtros. Rodapé fixo: "Limpar" e "Ver N obras".

### Nova obra (5 passos no celular)

- Celular: um passo por página, indicador "Passo N de 5" + nome do passo; rodapé fixo com "Voltar" e "Continuar" (no último, "Criar obra"). Os dados ficam guardados ao voltar. Nenhum campo ganha foco ao abrir.
- Computador: uma página com as 5 seções em coluna (seções largas empilhadas) e "Criar obra" no fim.
- Passo 1 Cliente: busca por nome, CPF ou telefone; lista de resultados; "Novo cliente" abre os campos (nome, CPF, telefone, e-mail, endereço).
- Passo 2 Endereço da obra: copiado do cliente, editável; CEP preenche rua, bairro e cidade (ViaCEP); CEP não encontrado: "CEP não encontrado. Preencha o endereço."; sem conexão: campos liberados para digitar.
- Passo 3 Obra: fechamento do contrato, data da montagem (calendário próprio), observação.
- Passo 4 Ambientes: mínimo 1; tipos sugeridos em fichas + "Outro nome"; cada ambiente com montador (escolha com busca e opção vazia) e data de implantação; numeração automática.
- Passo 5 Primeira visita (opcional): interruptor "Agendar a primeira visita"; tipo, data, hora, montador só na montagem.
- Salvar: uma gravação só; abre a obra e mostra "Obra criada.". Erro de validação leva ao passo com o problema.

### Obra

- Cabeçalho: selo de status, nome do cliente (`--tipo-titulo-2`), endereço, montadores por ambiente; Ligar, WhatsApp e Mapa (3 colunas no celular, botões à direita no computador). Sem telefone: Ligar e WhatsApp desativados com motivo.
- Computador: informações e contatos no topo, próximo passo em faixa própria abaixo; andamento e resumo à esquerda (cerca de 25%), abas e conteúdo à direita (cerca de 75%). No celular, informações, próxima ação, andamento recolhível e abas aparecem em sequência. Editar obra abre Dados.
- Andamento vertical com seis marcadores arredondados. Verde para etapas realizadas, vermelho para atrasadas e o azul do Topus para a atual. Mostrar nome completo e data quando disponível. Selecionar uma etapa permite agendar, alterar ou consultar as visitas realizadas.
- Próximo passo: faixa com descrição, horário e ações lado a lado quando houver largura, empilhados no celular. Casos: visita de hoje ou atrasada: Visita feita / Reagendar; próxima visita: Alterar; pendências abertas: Ver pendências; obra concluída: só texto; nenhum: "Agendar {tipo sugerido}".
- Abas sublinhadas com contagens de fotos, visitas, pendências abertas e ambientes. Fotos abre por padrão, seguida de Visitas, Pendências, Ambientes e Dados.
- Fotos agrupadas por ambiente, com filtros e download ZIP. No celular, a câmera da barra inferior abre o envio diretamente. No computador, preserve o envio por arraste. A galeria vazia reúne instrução e botão de envio em uma área.

- Visitas: lista por data com tipo, data, hora, montador, feita/não feita; ações Alterar, Excluir, Visita feita.
- Pendências: abertas primeiro; categoria, tipo, ambiente, descrição, aberta em; Resolver / Reabrir; "Nova pendência" no topo, à esquerda (o mesmo vale para "Agendar visita" na aba Visitas).
- Ambientes: lista ordenada com montador e implantação; "Editar ambientes".
- Dados: endereço, contrato, montagem, observação, editáveis; "Excluir obra" (perigo) só no computador.

### Agendar visita, Visita feita, Pendência, Editar ambientes, Enviar fotos

- Celular: página inteira com rodapé fixo de ação. Computador: janela no meio da tela, 600 px de largura e até 880 px de altura (o meio rola), com fundo escurecido.
- Agendar visita: tipo com "Etapa N de 6" (sugerido pré-selecionado), data, hora (seletor de horários com Manhã/Tarde/Noite), montador só se tipo = Montagem, com a agenda do dia e o aviso "Livre" ou "Ocupado às hh:mm"; conflito bloqueia "Salvar" com a mensagem de conflito. Vindo de um montador na Agenda: tipo fixo Montagem e hora = primeiro horário livre.
- Visita feita: "Encontrou pendências?" Sim/Não; com Sim, lista de tipos da fase em caixas de marcar, cada uma com ambiente e descrição opcional; "Agendar a próxima visita" marcada com o tipo seguinte (desmarcada depois da revisão). Depois da entrega técnica, vem preenchida com Revisão programada, 5 meses depois da data da entrega técnica, às 08:00. "Salvar visita" grava tudo junto.
- Editar ambientes: arrastar para reordenar (com botões Subir/Descer para teclado e leitor de tela), renomear, remover; remover com fotos abre "Para qual ambiente elas vão?".
- Enviar fotos no celular. Escolha o ambiente ou crie um novo. Com um único ambiente, a seleção é automática. Toque em "Tirar foto" e, ao voltar da câmera, preencha a legenda opcional ao lado da miniatura. A foto mais recente aparece primeiro. "Tirar outra" mantém o ambiente e inicia uma legenda vazia. A galeria também permite legenda individual. Confirme em "Enviar" para adicionar à fila.
- No computador, a legenda vale para os próximos arquivos escolhidos ou arrastados. O aviso final informa a quantidade por ambiente.

### Fotos (escolher a obra para enviar fotos)

- Grupos: "Com visita hoje" (visitas ainda não feitas, pela hora) e "Outras obras" (A–Z); sem visitas hoje, um grupo só, "Obras". Busca por cliente ou bairro.
- Cada obra: capa (foto de capa ou a mais recente; sem fotos, as iniciais do cliente), cliente, "bairro · N fotos" e, se houver, "Visita hoje, HH:MM". Toque abre Enviar fotos com a obra escolhida.
- Celular: lista com capa de 56 px. Computador: título e busca na mesma linha; grade de blocos com capa 4:3, colunas de no mínimo 220 px ocupando a largura toda; ao passar o mouse, um ícone de câmera aparece sobre a capa.

### Visualizador de fotos

Tela cheia, fundo preto em qualquer tema. Barra superior: fechar, posição "3 de 12", menu com Compartilhar, Baixar, Trocar ambiente, Editar legenda, Excluir. Legenda, ambiente, autor e data embaixo. Zoom por pinça, roda do mouse e duplo toque (até 4×), arrastar quando ampliado, passar com gesto lateral ou setas; Esc fecha; pré-carrega a anterior e a seguinte.

### Agenda

- O resumo semanal exibe total, realizadas, agendadas e atrasadas, considerando o filtro de responsável. Atrasadas são visitas não realizadas em dias anteriores a hoje.
- No computador, alternar entre dia e semana. A grade de domingo a sábado tem uma linha por montador e outra para a equipe da loja. Selecionar o cabeçalho de um dia abre a visão diária. Em dias com mais de duas visitas por responsável, expandir os demais horários para ver seus cartões.
- No celular, a faixa de sete dias traz contagens e seleção do dia. Abaixo, as visitas aparecem por responsável.
- Cada cartão mostra horário, cliente e tipo. Abrir o cartão exibe detalhes e acesso à obra. Visitas em aberto permitem reagendar e registrar a conclusão. Usar o espaço livre ou o botão de adição para agendar.

### Busca global

Celular: página com campo no topo e resultados enquanto digita. Computador: janela central de 640 px (Ctrl K / Cmd K), setas navegam, Enter abre, Esc fecha. Resultado mostra cliente, endereço e o campo que bateu (telefone, CPF, montador ou ambiente).

### Ajustes, Cadastros, Conta, Painel do administrador

- Tema do sistema, claro e escuro: botão no cabeçalho; no celular não há seletor em Ajustes.
- Computador: menu lateral à esquerda (Demonstração, Clientes, Montadores, Conta, Sobre o app, Sair no fim) e conteúdo à direita. Celular: página de Ajustes com grupos e páginas individuais. Rodapé com empresa, versão e "Topus 2026 · Todos os direitos reservados". Restaurar e apagar dados de exemplo são exclusivas da demonstração.

- Clientes / Montadores: busca, linha com nome, telefone e "N obras"; formulário em página (celular) ou painel (computador); exclusão segue as regras de exclusão.
- Conta: nome, 8 cores de avatar (botões de rádio 44 px), e-mail só leitura, "Alterar senha" (senha atual + nova), "Sair".
- Painel do administrador: área própria, mesma moldura com itens Lojas e Sair; detalhes na etapa 5.

## 3. Componentes e estados

| Componente | Estado | Comportamento |
| --- | --- | --- |
| Botão principal | normal / pressionado / foco / desativado / salvando | `--marca-acao` (azul único); pressionado escurece 8% de luminosidade; foco anel `--cor-foco` 2 px com folga 2 px; desativado 55% opacidade + motivo; salvando: texto "Salvando…" e indicador, mantém a largura |
| Campo | livre / foco / erro | Use `--cor-borda-campo`, foco visível e mensagem ligada por `aria-describedby`. |
| Janela de escolha | aberta / com busca / vazia | celular: folha de baixo, tela cheia, título + fechar; computador: janela 480 px; opção vazia opcional no topo ("Nenhum") |
| Calendário | dia / semana | semana começa no domingo; "Hoje" e "Limpar data" no rodapé |
| Horários | livre / ocupado / escolhido | ocupado riscado com texto "ocupado"; escolhido com fundo `--marca-acao` |
| Aviso | sucesso / erro | canto inferior (acima da barra no celular), até 3, some em 4 s, pausa com foco/mouse |
| Estado de lista | carregando / vazio / erro | esqueleto de mesma altura da linha; vazio com ação; erro com "Tentar de novo" |

## 4. Casos-limite

- Nome de cliente longo: 1 linha com reticências na lista; quebra livre na obra.
- Endereço sem número ou sem complemento: omite a parte vazia e o separador.
- Obra sem fotos: capa com iniciais; estado vazio sem botão redundante.
- Obra sem visitas: primeira etapa destacada; Próximo passo "Agendar Vistoria pré".
- Muitos ambientes (> 6): fichas de filtro roláveis.
- Muitos montadores na agenda do celular: lista rolável; Equipe da loja sempre por último.
- Sem conexão: tudo funciona com os dados do aparelho; CEP e WhatsApp avisam que precisam de conexão; fotos vão para a fila.
- Recusa do servidor: desfaz no aparelho e mostra aviso de erro.
- Fotos falhando: selo vermelho no botão Fotos; Fila mostra "Falhou" com Reenviar e Descartar.
- Tela de 360 px: andamento recolhível, abas roláveis, números do dia 2 × 2, botões de ação lado a lado com no mínimo 44 px.
- Tela de 1920 px: aproveitar a largura preservando a legibilidade.

## 5. Movimento

| Elemento | Gatilho | Animação | Duração | Curva |
| --- | --- | --- | --- | --- |
| Folha / painel | abrir / fechar | celular: sobe da borda; computador: cresce de 98% a 100% no meio + fundo escurece | `--mov-medio` 220 ms | `cubic-bezier(.2,.8,.2,1)` |
| Janela central | abrir | aparece com leve escala 0,98→1 | `--mov-rapido` 120 ms | mesma |
| Aviso | entrar / sair | sobe 8 px + opacidade | 120 ms | mesma |
| Marca da régua | visita feita | confirmação verde | imediata | mesma |
| Troca de aba | toque | sublinhado desliza | 120 ms | mesma |

Com `prefers-reduced-motion: reduce`: só opacidade, sem deslocamento nem escala; a régua troca de estado sem animação.

## 6. Acessibilidade

- Ordem de foco segue a leitura: topo, barra de conexão, conteúdo, barra inferior (celular) ou cabeçalho, conteúdo (computador).
- Ao abrir janela: foco no título; Esc fecha; foco volta para quem abriu. Ao trocar de tela: foco no título da tela.
- Botões de ícone com `aria-label` ("Buscar obra", "WhatsApp do cliente", "Visita feita", "Baixar fotos deste ambiente em .zip").
- Avisos em `aria-live`; barra de conexão em `role="status"`; resultados de busca anunciam a quantidade.
- Régua: `<ol>` com o estado de cada etapa em texto.
- Contraste AA conferido nos dois temas com o azul único (valores em `docs/design-system.md`). Não há cor por loja.
- Tudo por teclado, inclusive reordenar ambientes (Subir/Descer) e o visualizador (setas, +/−, Esc).

## 7. Revisão de mudanças visuais

Use dados de demonstração em 360, 390, 768, 1280 e 1920 px, nos dois temas. Verifique também 900 e 1440 px se alterar a navegação ou o painel de Obras. Compare antes e depois com as mesmas condições.

- Teste nomes longos, listas vazias, erros e fila offline. Confira alvos de 44 px, teclado, foco, leitura por tecnologia assistiva e movimento reduzido.
- Confira WCAG 2.1 AA com revisão manual e automação disponível. No build de demonstração, meça o JavaScript inicial (até 200 KB gzip) e o Lighthouse móvel (mínimo de 90 em Desempenho, Acessibilidade e Boas práticas).
- Registre escopo, resultados e lacunas no PR. Diferencie testes automáticos, inspeção visual e medições.
