# Proposta de interface do Esquadro

Status: proposta da etapa 2, aguardando aprovação do dono. Visual e tokens em `docs/design-system.md`.
Textos revisados com a skill design:ux-copy. Depois de aprovada, vira `docs/especificacao-interface.md` (design:design-handoff).

## 1. Navegação

### Celular (até 899 px)

Barra inferior fixa, sempre visível, com 5 lugares:

| Posição | Nome | Abre |
| --- | --- | --- |
| 1 | Hoje | Visão do dia (tela inicial) |
| 2 | Obras | Lista de obras |
| 3 | Fotos | Botão central maior: fotos rápidas (escolhe a obra; dentro de uma obra, vai direto ao envio dela) |
| 4 | Agenda | Agenda do dia |
| 5 | Ajustes | Tema, cadastros, conta, sobre, sair |

No topo de toda tela: título, botão de busca (lupa, busca global) e, quando houver, a barra de conexão
("Sem conexão · alterações serão enviadas" e "N fotos na fila"). Logo da loja no topo da tela Hoje.

### Computador (900 px ou mais)

Barra lateral esquerda fixa: logo da loja, campo "Buscar obra (Ctrl K)", botão "Nova obra", os mesmos 5 lugares
(Fotos vira item comum) e, embaixo, conta e barra de conexão. A partir de 1280 px, Obras mostra lista e obra lado a lado.

## 2. Mapa de telas (todas as funções do documento)

| Tela | Celular | Computador | Funções cobertas |
| --- | --- | --- | --- |
| Entrar | página inteira, marca neutra Esquadro | cartão central, marca neutra | e-mail e senha, login salvo, "Esqueci minha senha", erros |
| Nova senha | página | cartão central | link recebido por e-mail |
| Seu nome | página após o 1º login sem nome | cartão | nome, "Agora não" (pergunta de novo no próximo acesso) |
| Hoje | rolagem: números do dia, Atrasadas, Hoje, Amanhã, Pendências abertas, Fotos dos últimos 7 dias | duas colunas: agenda (atrasadas, hoje, amanhã) à esquerda; números, pendências e fotos à direita | Visita feita, Reagendar, WhatsApp do cliente, resolver pendência ali mesmo |
| Obras | busca no topo, resumo por status (barra + lista que filtra), botão Filtros, lista | lista com filtros em painel lateral; ≥ 1280 px lista + obra | busca, resumo, ordenar, filtros com contagem, filtros ativos removíveis e salvos no aparelho, Nova obra |
| Filtros | página inteira | painel lateral | ordenar, próxima visita, status, montador (com "Sem montador"), cidade; várias escolhas; contagens |
| Nova obra | página em 5 passos com "Passo N de 5" e voltar/avançar, salva no fim | uma página com as 5 seções em coluna | cliente (buscar ou criar), endereço com CEP, obra, ambientes com montador e implantação, primeira visita opcional |
| Obra | cabeçalho (cliente, selo de status, endereço, Ligar, WhatsApp, Mapa), régua de etapas, Próximo passo, abas Fotos · Visitas · Pendências · Ambientes · Dados | mesma ordem, abas viram seções com âncoras laterais | tudo da seção Obra; Excluir obra só no computador, em Dados |
| Agendar visita | página | janela lateral | tipo (sugerido, "Etapa N de 6"), data, hora, montador só na montagem com agenda do dia e aviso livre/ocupado, observação |
| Visita feita | página | janela lateral | "Encontrou pendências?", tipos da fase com descrição, ambiente de cada uma, "Agendar a próxima visita" |
| Pendência | página | janela lateral | nova (categoria conforme o momento, ambiente, tipo, descrição), resolver, reabrir |
| Editar ambientes | página | janela lateral | adicionar (tipos sugeridos ou nome livre), renomear, reordenar, remover com destino das fotos, montador e implantação |
| Enviar fotos | página | janela lateral com área de arrastar | ambiente obrigatório (+ Novo ambiente), legenda, Galeria, Tirar foto, Tirar outra, escolher arquivos, arrastar |
| Fila de fotos | página aberta pela barra de conexão | painel | estados, progresso, Reenviar, Descartar |
| Visualizador | tela cheia | tela cheia | zoom, arrastar, anterior/seguinte, Esc, compartilhar, baixar, trocar ambiente, editar legenda, excluir |
| Baixar .zip | escolha na galeria | idem | por ambiente ou obra inteira |
| Agenda | um dia: faixa da semana com contagem por dia, montadores com ocupação, Equipe da loja, linha do tempo | semana: montadores × dias, Equipe da loja, ocupação 07h–19h, agendar clicando na casa | escolher semana (anterior, seguinte, calendário, Hoje), agendar a partir do montador |
| Busca global | página com campo | janela central (Ctrl K) | cliente, telefone, CPF, endereço, montador, ambiente |
| Ajustes | lista | página com seções | Tema, Clientes, Montadores, Conta, Sobre, Sair; no modo de demonstração: Restaurar dados de exemplo, Apagar todos os dados (computador mostra as contagens) |
| Clientes / Montadores | lista com busca e quantidade de obras; formulário em página | lista + formulário lateral | novo, editar, excluir com as regras |
| Conta | página | seção | nome, cor do avatar (8), e-mail, alterar senha (pede a atual), sair |
| Painel do administrador | área própria após login de administrador | idem | criar loja, listar, editar marca, ativar/desativar, usuários por loja, convidar, desativar |

## 3. Régua de etapas

Seis marcas em linha, numeradas 1 a 6: Vistoria pré · Entrega · Montagem · Vistoria pós · Entrega técnica · Revisão.
Estados de cada marca: feita (cheia), agendada (contorno + data), atrasada (contorno com alerta), sem visita (vazia).
Tocar numa marca sem visita abre "Agendar visita" daquele tipo. Na lista de obras aparece compacta, sem nomes.

## 4. Textos principais (ux-copy)

| Lugar | Texto |
| --- | --- |
| Entrar | Título "Entrar" · campos "E-mail", "Senha" · botão "Entrar" · link "Esqueci minha senha" |
| Erro de login | "E-mail ou senha incorretos. Confira e tente de novo." |
| Loja desativada | "Esta loja está desativada. Fale com o administrador do sistema." |
| Esqueci a senha | "Enviamos um link para criar uma nova senha para {e-mail}. Veja sua caixa de entrada." |
| Nome no 1º acesso | "Qual é o seu nome?" · "Salvar" · "Agora não" |
| Hoje, vazio | "Nenhuma visita hoje." |
| Atrasadas | Título "Atrasadas" · botões "Visita feita" e "Reagendar" |
| Obras, vazio | "Nenhuma obra cadastrada. Crie a primeira para começar." · botão "Nova obra" |
| Obras, filtro sem resultado | "Nenhuma obra com esses filtros." · botão "Limpar filtros" |
| Busca sem resultado | "Nada encontrado para \"{termo}\"." |
| Nova obra salva | "Obra criada." |
| Próximo passo | "Visita de hoje", "Visita atrasada", "Próxima visita", "Pendências abertas", "Obra concluída", "Agendar {tipo}" |
| Visita feita | "Encontrou pendências?" · "Sim" / "Não" · "Agendar a próxima visita" · botão "Salvar visita" · aviso "Visita registrada." |
| Conflito de horário | "{Montador} já tem visita às {hh:mm} neste dia. Escolha outro horário." |
| Horário | "Livre" · "Ocupado" |
| Agenda, grupo sem montador | "Equipe da loja" |
| Fotos | "Galeria" · "Tirar foto" · "Tirar outra" · "Escolher arquivos" · "Arraste as fotos para cá" |
| Fotos adicionadas | "5 fotos adicionadas: Cozinha 3, Sala 2." |
| Fila | "3 fotos na fila" · "Enviando 2 de 3" · "Falhou" · "Reenviar" · "Descartar" |
| Sem conexão | "Sem conexão · alterações serão enviadas" |
| Recusa do servidor | "Não foi possível salvar {item}. A alteração foi desfeita." |
| Erro de lista | "Não foi possível carregar. Tentar de novo" |
| Excluir cliente com obras | "Não dá para excluir {nome}: há {N} obras deste cliente." |
| Excluir montador | "Excluir {nome}? {N} ambientes e {M} visitas ficarão sem montador." · "Excluir montador" / "Cancelar" |
| Excluir obra | "Excluir a obra de {cliente}? Serão apagadas {V} visitas, {P} pendências e {F} fotos. Não dá para desfazer." · "Excluir obra" / "Cancelar" |
| Remover ambiente com fotos | "{Ambiente} tem {N} fotos. Para qual ambiente elas vão?" |
| Botões salvando | "Salvando…" |

Nenhum texto se dirige a montador ou cliente: o montador aparece só como nome, telefone e agenda.

## 5. Pontos que dependem de você

1. Nova obra no celular em 5 passos (um por tela) ou uma página longa com as 5 seções. Proposta: 5 passos.
2. Na obra, a primeira aba aberta é Fotos (função central). Proposta: sim.
