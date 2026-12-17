# Design system do Topus

## 1. Direção visual

A equipe usa o Topus na loja e em obras, muitas vezes sob luz forte. Priorize leitura rápida, controles fáceis de tocar e hierarquia clara. Use a marca Topus com símbolo T e preserve a identidade configurável da loja.

A base é monocromática nos dois temas. Preserve status, alertas e avatares. Evite gradientes, sombras decorativas e rótulos em caixa alta. A régua da obra representa seis etapas, distintas dos sete status.

Os valores vigentes ficam em [tokens.css](../src/estilos/tokens.css). Reutilize os componentes de `src/interface/`.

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

Use os tokens de fundo, superfície, texto, borda e foco do tema ativo. Preserve foco visível e contraste AA. A cor da loja é reservada a ações e destaques.

### Cores dos 7 status (fixas, iguais em todas as lojas)

A ordem e os nomes seguem [status.ts](../src/dominio/status.ts). As cores vêm dos tokens de cada tema e os ícones de [Status.tsx](../src/interface/Status.tsx).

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

Confira o cálculo em [contraste.ts](../src/dominio/contraste.ts). Teste com cores claras, escuras e saturadas.

A cor da loja nunca é usada para status, foco ou perigo.

## 4. Espaçamento, raios, sombras, movimento
Separe grupos com espaço e superfícies de fundo. Use `--cor-controle` e `--cor-controle-hover` nas ações secundárias. Reserve linhas discretas para separar registros e mantenha sinais de foco, seleção e erro. Use sombras em elementos sobrepostos.

| Grupo | Tokens |
| --- | --- |
| Espaço (base 4) | `--esp-1` 4 · `--esp-2` 8 · `--esp-3` 12 · `--esp-4` 16 · `--esp-5` 24 · `--esp-6` 32 · `--esp-7` 48 px |
| Toque | `--toque-min` 44 px (todos os alvos); linhas de lista 56–72 px |
| Raio | 8 px nos detalhes, 14 px nos controles, 20 px nos cartões e 24 px nas janelas flutuantes, além do token de pílula |
| Movimento | 120 ou 220 ms. Respeite movimento reduzido. |
| Quebras | Computador a partir de 900 px e visão larga a partir de 1440 px |

## 5. Indicadores (dataviz)

- **Números do dia:** quatro números grandes (visitas, fotos, pendências abertas, visitas atrasadas), sem gráfico. Atrasadas > 0 ganha ícone de alerta e texto `--cor-perigo`.
- **Resumo por status:** barra segmentada horizontal com as 7 cores, 2 px de folga entre segmentos, e abaixo a lista de status com ícone, nome e contagem (a lista é a legenda e também o filtro).
- **Agenda** usa cartões com horário explícito, cliente e tipo. Realizadas usam verde e marca de confirmação. Atrasadas usam vermelho e ícone de alerta. O cabeçalho de hoje usa a cor de ação da loja.
- **Contagens nos filtros:** número ao lado de cada opção, `--tipo-detalhe`, alinhado à direita.
- Toda dica ao passar o mouse também existe como texto visível ou leitura por leitor de tela.

## 6. Catálogo de componentes obrigatórios

| Componente | Variantes e estados | Acessibilidade |
| --- | --- | --- |
| Botão | principal (azul Topus), secundário (fundo neutro), fantasma, perigo; normal, foco, pressionado, desativado, "Salvando…" com indicador | `<button>`; ícone sozinho leva `aria-label`; desativado com `aria-disabled` e motivo visível |
| Janela de escolha | lista simples, com busca opcional, com opção vazia opcional; celular: folha de baixo para cima em tela cheia; computador: janela central | `role="dialog"`, `aria-modal`, foco preso, Esc fecha, foco volta ao campo de origem |
| Calendário | mês com semana no domingo, Hoje, Limpar data, modo escolher semana | grade com setas do teclado, dia de hoje anunciado |
| Horários | grupos Manhã (07:00–11:30), Tarde (12:00–17:30), Noite (18:00–19:00); ocupados riscados e com texto "ocupado" para o montador escolhido | cada horário é um botão; ocupados desativados com motivo |
| Confirmação | normal e perigo (lista quantidades e "não dá para desfazer") | `role="alertdialog"`, foco inicial no botão de cancelar |
| Avisos | sucesso e erro, até 3 empilhados, somem em 4 s, pausam com foco ou mouse | região `aria-live="polite"` (erro: `assertive`) |
| Estados de lista | carregando (esqueleto de tamanho fixo), vazio (o que é + como começar), erro + "Tentar de novo" | `aria-busy` no carregando |
| Selo de status | nome sobre fundo tingido com a cor do status, 7 status | texto real, nunca só cor |
| Régua de etapas | 6 marcas; feita, agendada, atrasada, sem visita; adaptada à largura da obra | lista ordenada com o estado de cada etapa em texto |
| Barra de conexão | "Sem conexão · alterações serão enviadas"; fila de fotos com contagem | `role="status"` |
| Campo | texto, máscara (CPF, telefone, CEP), área de texto, campo que abre janela (data, hora, escolha); erro abaixo do campo | `<label>` sempre visível, erro ligado por `aria-describedby` |

Formulários com campo de digitar no celular ocupam a página inteira e rolam como um site; nenhum campo recebe foco ao abrir.
