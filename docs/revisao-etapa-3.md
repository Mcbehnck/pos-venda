# Revisões da etapa 3 (casca no modo de demonstração)

Data: 2026-12-16. Feitas sobre o build de produção (`npm run build` + `vite preview`), com os dados de exemplo.

## 1. Testes automáticos

- Vitest: 67 testes passando (regras de negócio, compressão de fotos, dados de exemplo).
- TypeScript estrito: sem erros. Build de produção: sem erros.
- Fluxos de ponta a ponta no navegador (Playwright, celular 390 px), todos passando:
  visita feita com pendência e próxima visita; reagendar atrasada; nova obra em 5 passos (com o erro de "pelo menos 1 ambiente"
  e a numeração Sala 1 / Sala 2); enviar foto (compressão e fila); remover ambiente com foto e escolher o destino;
  nova pendência; filtros com contagem e ficha removível; busca global por montador; visualizador com setas;
  agendar pela Agenda a partir de um montador. Nenhum erro no console.

## 2. design:accessibility-review (WCAG 2.1 AA)

Verificação automática (axe-core, regras WCAG 2.0/2.1 A e AA) em Hoje, Obras, Obra, Agenda, Nova obra e Ajustes, com
**4 cores de loja** (azul-marinho #1B2A4A, amarelo #F2C200, magenta #E6007E, verde-claro #8BC34A), temas claro e escuro,
em 390 px e 1280 px (96 combinações). Depois, com as janelas abertas: Visita feita, Agendar visita, Calendário, Horários,
Filtros, abas da obra, Fila de fotos, Conta e formulário de cliente, nos dois temas.

| # | Achado | Critério | Gravidade | Situação |
| --- | --- | --- | --- | --- |
| 1 | Botão da semana e dias da faixa da Agenda com nome acessível diferente do texto visível | 2.5.3 Rótulo no nome | Moderada | Corrigido |
| 2 | Dias do calendário com nome "01/12/2026" e texto visível "1" | 2.5.3 | Moderada | Corrigido ("1 de dezembro de 2026") |
| 3 | Itens de lista dentro de `role="radiogroup"` nos Filtros | 1.3.1 Informação e relações | Menor | Corrigido |
| 4 | Selo de fotos com falha: texto branco sobre `--cor-perigo` escuro (#F97066) ficava abaixo de 4.5:1 | 1.4.3 Contraste | Moderada | Corrigido (texto em `--cor-superficie`, 6.0:1) |

Resultado final: **nenhuma falha pendente**.

Teclado (computador): o primeiro Tab leva a "Pular para o conteúdo"; Ctrl K abre a busca com o foco no campo; setas e Enter
abrem o resultado; as janelas prendem o foco (25 Tabs seguidos continuam dentro), Esc fecha e o foco volta ao botão que abriu.
Régua, abas (setas), calendário (setas), reordenar ambientes (Subir/Descer) e visualizador (setas, +/−, Esc) funcionam pelo teclado.

## 3. Lighthouse (celular, padrão do Lighthouse 12)

| Tela | Desempenho | Acessibilidade | Boas práticas |
| --- | --- | --- | --- |
| Entrar | 95 | 100 | 100 |
| Hoje | 100 | 100 | 100 |
| Obras | 100 | 100 | 100 |
| Obra | 100 | 100 | 100 |
| Agenda | 100 | 100 | 100 |
| Ajustes | 99 | 100 | 100 |

JS inicial: 150 KB gzip (limite 200 KB). As telas e janelas são carregadas sob demanda.

## 4. design:design-system (auditoria)

- Cores fixas fora de `tokens.css`: 15 encontradas (visualizador, avatar, selos). Todas movidas para tokens
  (`--visor-*`, `--cor-sobre-cheio`). Restam só valores calculados em tempo de execução (zoom, altura do esqueleto).
- Tamanhos de letra soltos (12 e 13 px): trocados por `--tipo-mini` e `--tipo-apoio-menor`, acrescentados ao design system.
- Borda de campo: os valores da especificação (#9AA1A9 / #6B737C) ficavam abaixo de 3:1; usados #8A929A (3.15:1) e #7B838C (4.36:1).
- Ocupação: o documento dizia 24 casas; são 25 (07:00 a 19:00 de 30 em 30 min). Documento corrigido.
- Nomes: componentes e tokens em português, consistentes com o catálogo (`Botao`, `Campo`, `Janela`, `Escolha`, `Calendario`,
  `SeletorHorario`, `Confirmacao`, `Avisos`, `EstadoLista`, `SeloStatus`, `Regua`, `BarraConexao`, `Ocupacao`).

## 5. design:design-critique (360, 390, 768, 1280 e 1920 px, claro e escuro)

**Impressão geral:** a hierarquia funciona: em Hoje o olho vai primeiro para os números e para o cartão de atrasada (filete e
ícone em vermelho), e na obra a régua de etapas lê bem como assinatura do produto. A cor da loja aparece só em ações.

| Achado | Gravidade | Correção |
| --- | --- | --- |
| 768 px: topo alinhado à esquerda e conteúdo centralizado em 640 px, desalinhados | Moderada | Corrigido: topo acompanha a coluna |
| 360 px: contagens do resumo por status encostavam na borda do cartão | Moderada | Corrigido: colunas com `minmax(0, 1fr)` |
| Botão "Agendar" na célula da Agenda (computador) aparece só ao passar o mouse ou com foco e tem 32 px | Menor | Mantido: só no computador, alcançável por teclado |
| Fotos de exemplo cortadas na miniatura (o rótulo desenhado fica fora do corte 1:1) | Menor | Só nos dados de exemplo; sem mudança |

O que funciona: números do dia legíveis nos dois temas; régua compacta na lista dá a etapa sem abrir a obra; no computador
largo, lista e obra lado a lado; tema escuro sem perda de contraste com as 4 cores de loja.
