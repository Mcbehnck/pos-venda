# Design system do Esquadro

Status: aprovado pelo dono em 2026-12-16. Feita com as skills frontend-design, design:design-system e dataviz.

## 1. Direção visual

**Ferramenta de medida, sem marca de loja.** O Esquadro é usado por equipes de loja dentro de obras: celular na mão,
luz forte, pressa. A interface é neutra (grafite e branco frios) para que o logo e a cor de qualquer loja se encaixem sem
brigar. A única ousadia visual é a **régua de etapas**: as 6 etapas da obra desenhadas como uma régua com marcações,
do mesmo jeito em toda a interface (lista, obra, visita feita). Ela é a assinatura do produto.

- Nada de gradientes, cartões idênticos com sombra ou rótulos em caixa alta.
- A cor da loja aparece só em ações e destaques. A cor dos status é do sistema e nunca muda.
- A marca neutra (antes do login e no ícone do app instalado) é o canto em L do esquadro, em grafite.

## 2. Tipografia

Uma família só: **Esquadro Sans**, cópia da Atkinson Hyperlegible Next (licença OFL) com o zero sem o traço diagonal, hospedada no próprio app, subconjunto latino, pesos 400, 600 e 700 (ver `src/estilos/fontes/LEIAME.md`).
Escolhida por legibilidade em tela pequena e sol forte (letras como I, l, 1 e 0, O bem diferentes), o que importa para
CPF, telefone, CEP e números de rua.

| Token | Tamanho / altura | Peso | Uso |
| --- | --- | --- | --- |
| `--tipo-titulo-1` | 28 / 34 px | 700 | Título de tela (computador) |
| `--tipo-titulo-2` | 22 / 28 px | 700 | Título de tela (celular), nome do cliente na obra |
| `--tipo-titulo-3` | 18 / 24 px | 600 | Seções |
| `--tipo-corpo` | 16 / 24 px | 400 | Texto e campos (16 px evita zoom automático no iPhone) |
| `--tipo-apoio` | 14 / 20 px | 400 | Metadados, legendas |
| `--tipo-detalhe` | 13 / 18 px | 600 | Selos de status, contagens |
| `--tipo-numero` | 32 / 36 px | 700 | Números do dia |

Datas, horas e contagens usam `font-variant-numeric: tabular-nums` quando ficam em coluna.

## 3. Cores

### Base neutra

| Token | Claro | Escuro | Uso |
| --- | --- | --- | --- |
| `--cor-fundo` | `#F2F3F4` | `#121416` | Fundo da página |
| `--cor-superficie` | `#FFFFFF` | `#1B1E21` | Listas, painéis, janelas |
| `--cor-superficie-2` | `#E8EAEC` | `#25292D` | Campos, áreas selecionadas, régua vazia |
| `--cor-superficie-3` | `#D6DADE` | `#353A40` | Item ativo do menu lateral |
| `--cor-linha` | `#D5D9DD` | `#363B40` | Divisórias e bordas |
| `--cor-texto` | `#16191C` | `#ECEEF0` | Texto principal |
| `--cor-texto-2` | `#545B63` | `#A6ADB5` | Texto de apoio (≥ 4.5:1 nos dois temas) |
| `--cor-foco` | `#16191C` | `#ECEEF0` | Anel de foco (2 px + 2 px de folga), nunca a cor da loja |
| `--cor-perigo` | `#B42318` | `#F97066` | Excluir, erros |
| `--cor-sucesso` | `#0F7A33` | `#4ADE80` | Avisos de sucesso |
| `--cor-esquadro` | `#2B3036` | `#D7DBDF` | Marca neutra (antes do login) |

### Cores dos 7 status (fixas, iguais em todas as lojas)

Validadas com o script da skill dataviz, na ordem dos filtros (pares vizinhos), nos dois temas:
claro sobre `#FFFFFF`: tudo passa, pior par para daltonismo ΔE 8.3; escuro sobre `#1B1E21`: tudo passa, pior par ΔE 8.2.

| Ordem | Status | Claro | Escuro | Ícone |
| --- | --- | --- | --- | --- |
| 1 | Aguardando vistoria | `#6A4CE2` | `#9887EF` | relógio |
| 2 | Em produção | `#EE7FAC` | `#E24D8B` | fábrica |
| 3 | Obra com pendência | `#F2A600` | `#D28E05` | triângulo de alerta |
| 4 | Liberada | `#00B894` | `#00A888` | cadeado aberto |
| 5 | Em montagem | `#257DE0` | `#338CED` | chave |
| 6 | Assistência | `#EC4647` | `#EB6263` | ferramenta com cruz |
| 7 | Concluída | `#008A17` | `#008A17` | marca de feito |

Regras: o status sempre aparece com o **nome escrito**, nunca só pela cor. O selo de status mostra só o nome, sobre um
fundo tingido com a cor do status (`color-mix` de 22% da cor com `--cor-superficie`); o texto usa sempre `--cor-texto`,
o que mantém contraste AA nos dois temas. Onde o status aparece sem selo (resumo por status, filtros), vai com o ícone.

### Cor da loja: regra de ajuste automático (contraste AA)

A loja cadastra uma cor (`#RRGGBB`). O app deriva três tokens, mudando só a luminosidade em OKLCH (o matiz fica;
a saturação cai só se sair da faixa de cor da tela), em passos de 0,005, até passar o contraste:

| Token | Alvo | Regra |
| --- | --- | --- |
| `--marca-acao` + `--marca-acao-texto` | texto do botão ≥ 4.5:1 | Se texto branco passa, usa a cor original com texto branco. Senão, se texto grafite `#16191C` passa, usa a original com texto grafite. Senão, escurece até o branco passar. |
| `--marca-texto` (claro) | ≥ 4.5:1 sobre `--cor-superficie` | Escurece até passar. |
| `--marca-texto` (escuro) | ≥ 4.5:1 sobre `--cor-superficie` escura | Clareia até passar. |
| `--marca-acao` (escuro) | ≥ 3:1 sobre a superfície escura | Clareia o fundo do botão até destacar da página; depois escolhe o texto como acima. |

Exemplos calculados (estes valores serão testes automatizados em `src/dominio`):

| Cor da loja | Botão (fundo / texto) | Texto no tema claro | Texto no tema escuro |
| --- | --- | --- | --- |
| Amarelo `#F2C200` | `#F2C200` / grafite (10.5:1) | `#907307` (4.52:1) | `#F2C200` (9.96:1) |
| Azul-marinho `#1B2A4A` | `#1B2A4A` / branco (14.2:1) | `#1B2A4A` (14.2:1) | `#7185AB` (4.50:1) |
| Magenta `#E6007E` | `#E6007E` / branco (4.50:1) | `#E6007E` (4.50:1) | `#F92A8D` (4.58:1) |
| Verde-claro `#8BC34A` | `#8BC34A` / grafite (8.41:1) | `#538304` (4.55:1) | `#8BC34A` (7.97:1) |
| Laranja `#FF6A00` | `#FF6A00` / grafite (6.15:1) | `#C65204` (4.56:1) | `#FF6A00` (5.83:1) |

A cor da loja nunca é usada para status, foco ou perigo.

## 4. Espaçamento, raios, sombras, movimento

| Grupo | Tokens |
| --- | --- |
| Espaço (base 4) | `--esp-1` 4 · `--esp-2` 8 · `--esp-3` 12 · `--esp-4` 16 · `--esp-5` 24 · `--esp-6` 32 · `--esp-7` 48 px |
| Toque | `--toque-min` 44 px (todos os alvos); linhas de lista 56–72 px |
| Raio | `--raio-1` 4 px (selos, miniaturas) · `--raio-2` 8 px (campos, botões) · `--raio-3` 14 px (janelas, folhas) · cantos retos na régua |
| Sombra | `--sombra-1` só em janelas e barra inferior: `0 8px 24px rgb(0 0 0 / .14)` claro, `0 8px 24px rgb(0 0 0 / .5)` escuro. Listas não têm sombra; separam por linha. |
| Movimento | `--mov-rapido` 120 ms · `--mov-medio` 220 ms · `cubic-bezier(.2,.8,.2,1)`. Com movimento reduzido: só troca de opacidade, sem deslocamento. |
| Quebras | celular 360–899 px · computador ≥ 900 px · largo ≥ 1280 px (lista + obra lado a lado) |

## 5. Indicadores (dataviz)

- **Números do dia:** quatro números grandes (visitas, fotos, pendências abertas, visitas atrasadas), sem gráfico. Atrasadas > 0 ganha ícone de alerta e texto `--cor-perigo`.
- **Resumo por status:** barra segmentada horizontal com as 7 cores, 2 px de folga entre segmentos, e abaixo a lista de status com ícone, nome e contagem (a lista é a legenda e também o filtro).
- **Ocupação 07h–19h:** 25 casas de 30 min (07:00 a 19:00, os mesmos 25 horários do seletor) por montador e dia; casa ocupada preenchida com `--cor-texto-2`, livre com `--cor-superficie-2`. Sem cor de status (ocupação não é status).
- **Contagens nos filtros:** número ao lado de cada opção, `--tipo-detalhe`, alinhado à direita.
- Toda dica ao passar o mouse também existe como texto visível ou leitura por leitor de tela.

## 6. Catálogo de componentes obrigatórios

| Componente | Variantes e estados | Acessibilidade |
| --- | --- | --- |
| Botão | principal (cor da loja), secundário (contorno), fantasma, perigo; normal, foco, pressionado, desativado, "Salvando…" com indicador | `<button>`; ícone sozinho leva `aria-label`; desativado com `aria-disabled` e motivo visível |
| Janela de escolha | lista simples, com busca opcional, com opção vazia opcional; celular: folha de baixo para cima em tela cheia; computador: janela central | `role="dialog"`, `aria-modal`, foco preso, Esc fecha, foco volta ao campo de origem |
| Calendário | mês com semana no domingo, Hoje, Limpar data, modo escolher semana | grade com setas do teclado, dia de hoje anunciado |
| Horários | grupos Manhã (07:00–11:30), Tarde (12:00–17:30), Noite (18:00–19:00); ocupados riscados e com texto "ocupado" para o montador escolhido | cada horário é um botão; ocupados desativados com motivo |
| Confirmação | normal e perigo (lista quantidades e "não dá para desfazer") | `role="alertdialog"`, foco inicial no botão de cancelar |
| Avisos | sucesso e erro, até 3 empilhados, somem em 4 s, pausam com foco ou mouse | região `aria-live="polite"` (erro: `assertive`) |
| Estados de lista | carregando (esqueleto de tamanho fixo), vazio (o que é + como começar), erro + "Tentar de novo" | `aria-busy` no carregando |
| Selo de status | nome sobre fundo tingido com a cor do status, 7 status | texto real, nunca só cor |
| Régua de etapas | 6 marcas; feita, agendada, atrasada, sem visita; compacta (lista) e completa (obra) | lista ordenada com o estado de cada etapa em texto |
| Barra de conexão | "Sem conexão · alterações serão enviadas"; fila de fotos com contagem | `role="status"` |
| Campo | texto, máscara (CPF, telefone, CEP), área de texto, campo que abre janela (data, hora, escolha); erro abaixo do campo | `<label>` sempre visível, erro ligado por `aria-describedby` |

Formulários com campo de digitar no celular ocupam a página inteira e rolam como um site; nenhum campo recebe foco ao abrir.
