# Especificação da interface do Esquadro (etapa 2, aprovada)

Aprovada pelo dono em 2026-12-16. Feita com a skill design:design-handoff a partir do canvas
[Esquadro — proposta de interface](https://claude.ai/artifact/Bgczoz85E8AmuNKSZK5oD7), de `docs/design-system.md` e de
`docs/proposta-interface.md`. Guia a etapa 3. Valores sempre por token (nomes em `docs/design-system.md`).

## 1. Estrutura geral

### Pontos de quebra

| Faixa | Nome | Estrutura |
| --- | --- | --- |
| 360–599 px | celular | coluna única, margem lateral `--esp-4`; barra inferior de 5 itens |
| 600–899 px | celular largo / tablet em pé | igual ao celular; conteúdo limitado a 640 px centralizado; grades de fotos com 6 colunas |
| 900–1439 px | computador | barra lateral de 248 px + conteúdo (máx. 1040 px); obra abre em página própria |
| ≥ 1440 px | computador largo | Obras: lista 400 px + obra ao lado; Agenda semana em largura total |

Fotos da obra: 4 colunas até 520 px de largura da obra; acima disso, colunas de no mínimo 128 px. Barras de rolagem finas (8 px), na cor `--cor-borda-campo`.

Por que: a equipe usa o celular dentro da obra, com uma mão; o computador é o escritório, onde lista e obra lado a lado poupam idas e voltas.

### Moldura do celular

- Topo (56 px): título da tela ou logo da loja (só em Hoje), botão Buscar (44 × 44). Com `env(safe-area-inset-top)`.
- Barra de conexão logo abaixo do topo, só quando há algo a dizer (sem conexão, fotos na fila, sincronizando). Toque abre a Fila de fotos.
- Barra inferior (64 px + `env(safe-area-inset-bottom)`): Hoje, Obras, Fotos (só o botão, 60 × 48, centrado, sem texto embaixo; nome "Fotos" para leitor de tela; fundo `--marca-acao`, selo com a quantidade na fila), Agenda, Ajustes. Item ativo: ícone e texto em `--marca-texto`, peso 700, `aria-current="page"`.
- O conteúdo termina com espaço igual à altura da barra inferior + 16 px (e + 68 px quando há botão flutuante).

### Moldura do computador

- Barra lateral 248 px: logo da loja (máx. 160 × 48), "Buscar obra" com `Ctrl K` (abre Busca global), botão "Nova obra", 5 itens, rodapé com estado de sincronização e conta (avatar + nome).
- Item ativo: fundo `--cor-superficie-2` e filete interno de 3 px em `--marca-acao`.

### Tema

`<html data-tema="claro|escuro">` aplicado por script no `<head>` antes do primeiro desenho; "Sistema" segue `prefers-color-scheme` e muda ao vivo.

## 2. Telas

Para cada tela: estrutura, estados e casos-limite. Textos exatos em `docs/proposta-interface.md` §4.

### Entrar, Nova senha, Seu nome

- Coluna única, máx. 400 px, centralizada no computador. Marca Esquadro (56 px) + "Esquadro" + título.
- Campos com `<label>` visível, 52 px de altura, `--tipo-corpo`. Senha com botão Mostrar/Ocultar (`aria-pressed`).
- Erro: caixa `role="alert"` acima do botão Entrar. Botão em "Entrando…" e desativado enquanto espera.
- Esqueci minha senha: usa o e-mail digitado; sem e-mail, mostra erro no campo "Digite seu e-mail para receber o link.".
- Seu nome: campo Nome + "Salvar" + "Agora não" (fantasma). "Agora não" só fecha; pergunta de novo no próximo acesso.
- Login de loja desativada ou usuário desativado: mensagem de loja desativada; não entra.

### Hoje

Número "Visitas atrasadas" é tocável quando há atrasos: com uma, abre a obra dela; com várias, desce até a lista Atrasadas.

Visitas no Hoje (atrasadas, hoje, amanhã), sempre em três linhas: cliente; nome completo da visita; quem faz a visita (selo do montador ou selo neutro "Equipe da loja"). Sem bairro.

Ordem no celular: data de hoje ("Terça, 15/12") · Números do dia · Atrasadas · Agenda de hoje · Amanhã · Pendências abertas · Fotos dos últimos 7 dias.

- Números do dia: grade 2 × 2 (celular) ou 4 × 1 (computador), separada por linhas de 1 px; número `--tipo-numero`, rótulo `--tipo-apoio` abaixo. "Visitas atrasadas" > 0 em `--cor-perigo` com ícone; = 0 em `--cor-texto-2`.
- Atrasadas: cartão por visita com quando (em `--cor-perigo`), cliente, tipo · montador · bairro, botões "Visita feita" (principal) e "Reagendar" (secundário). Seção some quando vazia.
- Agenda de hoje: linha com hora (tabular, 48 px), cliente, detalhe; botões WhatsApp e Visita feita (44 × 44, ícone + `aria-label`). Toque na linha abre a obra. Vazio: "Nenhuma visita hoje.".
- Amanhã: só leitura, mesma linha sem botões.
- Pendências abertas: tipo, cliente · ambiente, botão "Resolver" (marca resolvida na hora, com aviso e "Desfazer" no aviso por 4 s).
- Fotos dos últimos 7 dias: grade 4 colunas (celular) / 8 (computador), miniaturas 1:1, carregamento preguiçoso; toque abre o visualizador com as fotos dessa lista.
- Computador: grade de 4 colunas iguais, ocupando a largura da tela. No topo, os 4 números, um por coluna, nesta ordem: Visitas atrasadas, Visitas hoje, Pendências abertas, Fotos hoje. Embaixo, a agenda (Atrasadas, Hoje, Amanhã) ocupa as 2 colunas da esquerda e as Pendências as 2 da direita. As Fotos ficam embaixo, na largura toda; a partir de 1680 px, sobem para a direita, embaixo das Pendências. As atrasadas viram linhas com Visita feita e Reagendar à direita.

### Obras

- Topo: título + "Nova obra". Campo de busca (48 px) que filtra enquanto digita (cliente, bairro, cidade, rua, número, montador; sem acento e maiúsculas).
- Resumo por status: barra segmentada (12 px, 2 px entre segmentos, segmento com valor 0 não aparece) + lista de 7 linhas em 2 colunas (ícone, nome, contagem). Tocar uma linha liga/desliga aquele status no filtro (`aria-pressed`).
- "Filtros · N" abre Filtros (página no celular, janela no meio da tela no computador). Filtros ativos viram fichas removíveis ("× " com `aria-label="Remover filtro …"`). Filtros salvos no aparelho.
- Linha da obra (96 px): capa 64 px (foto mais recente ou iniciais em `--cor-superficie-2`); 1ª linha: cliente; 2ª linha: selo de status (só o nome, fundo tingido com a cor do status); 3ª linha: selo do montador (chave inglesa + primeiros nomes, borda `--cor-borda-campo`, cantos redondos). Sem bairro. As três linhas têm o mesmo respiro entre si (6 px). Próxima visita ("Hoje, 08:00", "Amanhã", "Segunda, 14/12"; atrasada em `--cor-perigo` com ícone) à direita, centrada na altura da linha.
- Resumo por status: barra fina (8 px) com "Por status" e seta; ao tocar, abre as contagens por status, que filtram. Aberto ou fechado fica salvo no aparelho.
- Topo da obra: um selo por montador (nome inteiro) com os ambientes dele ao lado.
- Telas largas (≥ 1440 px): lista e obra lado a lado. A lista começa com 520 px; a margem entre as duas se arrasta (de 340 px até deixar 520 px para a obra), com setas do teclado (24 px por toque), Home/End, e toque duplo volta ao padrão. A largura fica salva no aparelho.
- Lista com altura de linha fixa e rolagem virtual acima de 100 obras.
- Estados: carregando (6 linhas-esqueleto), vazio, sem resultado com filtros ("Limpar filtros"), erro com "Tentar de novo".

### Filtros

Seções na ordem: Ordenar por (escolha única) · Próxima visita (escolha única) · Status (várias, na ordem oficial) · Montador (várias, inclui "Sem montador") · Cidade (várias). Cada opção com contagem à direita calculada com os outros filtros. Rodapé fixo: "Limpar" e "Ver N obras".

### Nova obra (5 passos no celular)

- Celular: um passo por página, indicador "Passo N de 5" + nome do passo; rodapé fixo com "Voltar" e "Continuar" (no último, "Criar obra"). Os dados ficam guardados ao voltar. Nenhum campo ganha foco ao abrir.
- Computador: uma página com as 5 seções em coluna (máx. 720 px) e "Criar obra" no fim.
- Passo 1 Cliente: busca por nome, CPF ou telefone; lista de resultados; "Novo cliente" abre os campos (nome, CPF, telefone, e-mail, endereço).
- Passo 2 Endereço da obra: copiado do cliente, editável; CEP preenche rua, bairro e cidade (ViaCEP); CEP não encontrado: "CEP não encontrado. Preencha o endereço."; sem conexão: campos liberados para digitar.
- Passo 3 Obra: fechamento do contrato, data da montagem (calendário próprio), observação.
- Passo 4 Ambientes: mínimo 1; tipos sugeridos em fichas + "Outro nome"; cada ambiente com montador (escolha com busca e opção vazia) e data de implantação; numeração automática.
- Passo 5 Primeira visita (opcional): interruptor "Agendar a primeira visita"; tipo, data, hora, montador só na montagem.
- Salvar: uma gravação só; abre a obra e mostra "Obra criada.". Erro de validação leva ao passo com o problema.

### Obra

- Cabeçalho: selo de status, nome do cliente (`--tipo-titulo-2`), endereço, montadores por ambiente; Ligar, WhatsApp e Mapa (3 colunas no celular, botões à direita no computador). Sem telefone: Ligar e WhatsApp desativados com motivo.
- Régua: celular mostra marcas numeradas 1–6 + linha "Etapa N de 6 · Nome · quando"; computador mostra nomes e datas sob cada marca. Tocar numa marca sem visita abre Agendar visita daquele tipo; com visita, abre a visita.
- Próximo passo: cartão com um dos casos (visita de hoje ou atrasada: Visita feita / Reagendar; próxima visita: Alterar; pendências abertas: Ver pendências; obra concluída: só texto; nenhum: "Agendar {tipo sugerido}").
- Abas (celular): Fotos (padrão) · Visitas · Pendências · Ambientes · Dados; roláveis na horizontal, sem quebra. Computador: Fotos no centro, demais como seções acessadas pelo índice à direita.
- Fotos: fichas de filtro por ambiente ("Todos" + cada ambiente, 44 px, sem número); grupos por ambiente com "· N fotos" no título e botão "Baixar .zip" do ambiente; grade 4 colunas (celular) / 8 (computador); "Baixar .zip" da obra no topo, à esquerda; botão flutuante "Enviar fotos" no celular; área "Arraste as fotos para cá" no computador.
- Visitas: lista por data com tipo, data, hora, montador, feita/não feita; ações Alterar, Excluir, Visita feita.
- Pendências: abertas primeiro; categoria, tipo, ambiente, descrição, aberta em; Resolver / Reabrir; "Nova pendência" no topo, à esquerda (o mesmo vale para "Agendar visita" na aba Visitas).
- Ambientes: lista ordenada com montador e implantação; "Editar ambientes".
- Dados: endereço, contrato, montagem, observação, editáveis; "Excluir obra" (perigo) só no computador.

### Agendar visita, Visita feita, Pendência, Editar ambientes, Enviar fotos

- Celular: página inteira com rodapé fixo de ação. Computador: janela no meio da tela, 600 px de largura e até 880 px de altura (o meio rola), com fundo escurecido.
- Agendar visita: tipo com "Etapa N de 6" (sugerido pré-selecionado), data, hora (seletor de horários com Manhã/Tarde/Noite), montador só se tipo = Montagem, com a agenda do dia e o aviso "Livre" ou "Ocupado às hh:mm"; conflito bloqueia "Salvar" com a mensagem de conflito. Vindo de um montador na Agenda: tipo fixo Montagem e hora = primeiro horário livre.
- Visita feita: "Encontrou pendências?" Sim/Não; com Sim, lista de tipos da fase em caixas de marcar, cada uma com ambiente e descrição opcional; "Agendar a próxima visita" marcada com o tipo seguinte (desmarcada depois da revisão). Depois da entrega técnica, vem preenchida com Revisão programada, 5 meses depois da data da entrega técnica, às 08:00. "Salvar visita" grava tudo junto.
- Editar ambientes: arrastar para reordenar (com botões Subir/Descer para teclado e leitor de tela), renomear, remover; remover com fotos abre "Para qual ambiente elas vão?".
- Enviar fotos: ambiente obrigatório (fichas + "+ Novo ambiente"), legenda opcional; celular: "Galeria" e "Tirar foto", depois "Tirar outra"; computador: "Escolher arquivos" e arrastar. Aviso final conta por ambiente.

### Fotos (escolher a obra para enviar fotos)

- Grupos: "Com visita hoje" (visitas ainda não feitas, pela hora) e "Outras obras" (A–Z); sem visitas hoje, um grupo só, "Obras". Busca por cliente ou bairro.
- Cada obra: capa (foto de capa ou a mais recente; sem fotos, as iniciais do cliente), cliente, "bairro · N fotos" e, se houver, "Visita hoje, HH:MM". Toque abre Enviar fotos com a obra escolhida.
- Celular: lista com capa de 56 px. Computador: título e busca na mesma linha; grade de blocos com capa 4:3, colunas de no mínimo 220 px ocupando a largura toda; ao passar o mouse, um ícone de câmera aparece sobre a capa.

### Visualizador de fotos

Tela cheia, fundo preto em qualquer tema. Barra superior: fechar, posição "3 de 12", menu com Compartilhar, Baixar, Trocar ambiente, Editar legenda, Excluir. Legenda, ambiente, autor e data embaixo. Zoom por pinça, roda do mouse e duplo toque (até 4×), arrastar quando ampliado, passar com gesto lateral ou setas; Esc fecha; pré-carrega a anterior e a seguinte.

### Agenda

- Celular: faixa da semana (Domingo a Sábado, rola para o lado em telas estreitas) com contagem por dia, hoje destacado, setas e "Hoje", calendário no modo semana; abaixo, um bloco "Montadores" com uma linha por montador e, 16 px abaixo, o bloco "Equipe da loja". Cada linha: nome, "Livre" sem visitas e botão "+" (Agendar; montagem no 1º horário livre); com visitas, a faixa de ocupação 07h–19h (4 px) e, embaixo do nome, as visitas do dia (hora, cliente, nome completo da visita). Sem linha do tempo separada (decisão do dono).
- Computador: grade montadores × 7 dias e, 16 px abaixo, um segundo bloco só com a linha "Equipe da loja", com as mesmas colunas (o cabeçalho dos dias aparece só no bloco de cima). Só linhas horizontais; dias em `--cor-texto-2`, hoje em negrito com sublinhado e coluna levemente tingida. Faixa de ocupação (4 px) só nas células com visitas; cada visita: hora em negrito + cliente, tipo embaixo. Passar o mouse numa célula mostra a área de agendar (borda tracejada e "+" no meio), que ocupa todo o espaço livre da célula: a célula inteira num dia vazio, o espaço abaixo das visitas num dia com visitas.

### Busca global

Celular: página com campo no topo e resultados enquanto digita. Computador: janela central de 640 px (Ctrl K / Cmd K), setas navegam, Enter abre, Esc fecha. Resultado mostra cliente, endereço e o campo que bateu (telefone, CPF, montador ou ambiente).

### Ajustes, Cadastros, Conta, Painel do administrador

- Tema: três ícones (monitor = Sistema, sol = Claro, lua = Escuro), grupo de opções com setas do teclado. No computador, fica na barra lateral, acima do nome do usuário, ocupando a largura da barra; no celular, no topo de Ajustes (é a única tela sem barra lateral).
- Ajustes: no celular, Tema no topo e lista de seções (Clientes, Montadores, Conta, Sobre o app, Sair), cada uma numa página. No computador, menu fixo de 280 px à esquerda (Geral: Dados de demonstração, só no modo de demonstração; Cadastros: Clientes e Montadores, com a quantidade; Você: Conta e Sobre o app; Sair no pé) e a parte escolhida ocupando o resto da tela. Conta em duas colunas; Clientes e Montadores em grade de linhas (mínimo 320 px por coluna); modo de demonstração acrescenta "Restaurar dados de exemplo" e "Apagar todos os dados" (com confirmação de perigo; no computador, as contagens).
- Clientes / Montadores: busca, linha com nome, telefone e "N obras"; formulário em página (celular) ou painel (computador); exclusão segue as regras de exclusão.
- Conta: nome, 8 cores de avatar (botões de rádio 44 px), e-mail só leitura, "Alterar senha" (senha atual + nova), "Sair".
- Painel do administrador: área própria, mesma moldura com itens Lojas e Sair; detalhes na etapa 5.

## 3. Componentes e estados

| Componente | Estado | Comportamento |
| --- | --- | --- |
| Botão principal | normal / pressionado / foco / desativado / salvando | `--marca-acao`; pressionado escurece 8% de luminosidade; foco anel `--cor-foco` 2 px com folga 2 px; desativado 40% opacidade + motivo; salvando: texto "Salvando…" e indicador, mantém a largura |
| Campo | normal / foco / erro / desativado | borda 1 px `--cor-borda-campo`: `#8A929A` (claro, 3.15:1) ou `#7B838C` (escuro, 4.36:1), ajustados na etapa 3 para passar 3:1; foco borda 2 px `--cor-texto`; erro borda `--cor-perigo` + mensagem abaixo ligada por `aria-describedby` |
| Janela de escolha | aberta / com busca / vazia | celular: folha de baixo, tela cheia, título + fechar; computador: janela 480 px; opção vazia opcional no topo ("Nenhum") |
| Calendário | dia / semana | semana começa no domingo; "Hoje" e "Limpar data" no rodapé |
| Horários | livre / ocupado / escolhido | ocupado riscado com texto "ocupado"; escolhido com fundo `--marca-acao` |
| Aviso | sucesso / erro | canto inferior (acima da barra no celular), até 3, some em 4 s, pausa com foco/mouse |
| Estado de lista | carregando / vazio / erro | esqueleto de mesma altura da linha; vazio com ação; erro com "Tentar de novo" |

## 4. Casos-limite

- Nome de cliente longo: 1 linha com reticências na lista; quebra livre na obra.
- Endereço sem número ou sem complemento: omite a parte vazia e o separador.
- Obra sem fotos: capa com iniciais; aba Fotos vazia com "Nenhuma foto ainda." e "Enviar fotos".
- Obra sem visitas: régua toda vazada; Próximo passo "Agendar Vistoria pré".
- Muitos ambientes (> 6): fichas de filtro roláveis.
- Muitos montadores na agenda do celular: lista rolável; Equipe da loja sempre por último.
- Sem conexão: tudo funciona com os dados do aparelho; CEP e WhatsApp avisam que precisam de conexão; fotos vão para a fila.
- Recusa do servidor: desfaz no aparelho e mostra aviso de erro.
- Fotos falhando: selo vermelho no botão Fotos; Fila mostra "Falhou" com Reenviar e Descartar.
- Tela de 360 px: régua compacta, abas roláveis, números do dia 2 × 2, botões de ação lado a lado com no mínimo 44 px.
- Tela de 1920 px: conteúdo limitado; nenhuma linha de texto acima de ~80 caracteres.

## 5. Movimento

| Elemento | Gatilho | Animação | Duração | Curva |
| --- | --- | --- | --- | --- |
| Folha / painel | abrir / fechar | celular: sobe da borda; computador: cresce de 98% a 100% no meio + fundo escurece | `--mov-medio` 220 ms | `cubic-bezier(.2,.8,.2,1)` |
| Janela central | abrir | aparece com leve escala 0,98→1 | `--mov-rapido` 120 ms | mesma |
| Aviso | entrar / sair | sobe 8 px + opacidade | 120 ms | mesma |
| Marca da régua | visita feita | a marca enche de baixo para cima | 220 ms | mesma |
| Troca de aba | toque | sublinhado desliza | 120 ms | mesma |

Com `prefers-reduced-motion: reduce`: só opacidade, sem deslocamento nem escala; a régua troca de estado sem animação.

## 6. Acessibilidade

- Ordem de foco segue a leitura: topo, barra de conexão, conteúdo, barra inferior (celular) ou barra lateral, conteúdo (computador).
- Ao abrir janela: foco no título; Esc fecha; foco volta para quem abriu. Ao trocar de tela: foco no título da tela.
- Botões de ícone com `aria-label` ("Buscar obra", "WhatsApp do cliente", "Visita feita", "Baixar fotos deste ambiente em .zip").
- Avisos em `aria-live`; barra de conexão em `role="status"`; resultados de busca anunciam a quantidade.
- Régua: `<ol>` com o estado de cada etapa em texto.
- Contraste conferido com cores de loja claras, escuras e saturadas (regra em `docs/design-system.md`).
- Tudo por teclado, inclusive reordenar ambientes (Subir/Descer) e o visualizador (setas, +/−, Esc).
