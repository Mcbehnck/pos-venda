# Design system do Topus

Valores vigentes: [tokens.css](../src/estilos/tokens.css) (nada de valor fixo fora dele) e [base.css](../src/estilos/base.css). Componentes: `src/interface/`. Texto da interface em pt-BR, curto, sem supor que montador ou cliente usa o app e sem marca de empresa.

## 1. Direção visual

Uso na loja e em obra, muitas vezes sob luz forte: leitura rápida, alvos grandes, hierarquia clara. Base neutra, superfícies planas com borda fina, sem gradientes nem sombras decorativas. **Um único azul de destaque** (`--azul-topus`) para ação, seleção, foco e marca. **Não há cor por loja**: o logo da loja aparece só onde já existe (`LogoLoja`).

## 2. Tipografia

Geist, local (`src/estilos/fontes`), com `system-ui` de reserva. Tokens `--tipo-*`: título 1 (24/30), 2 (20/26), 3 (18/24), corpo (15/22), corpo forte, apoio (14/20), detalhe (13/18), número (28/32), rótulo de navegação e mini (12/16). Sem caixa alta.

## 3. Cores e temas

`<html data-tema="claro|escuro">`; "Sistema" segue `prefers-color-scheme`.

| Token | Claro | Escuro |
| --- | --- | --- |
| `--azul-topus` (ação, seleção, foco, marca) | #3d5f8f | #8fa9cf |
| `--cor-fundo` / `--cor-superficie` | #f6f6f4 / #ffffff | #141517 / #1c1d20 |
| `--cor-texto` / `--cor-texto-2` | #1b1c1f / #5b5e66 | #ececee / #a3a6ae |
| `--cor-perigo` | #b42318 | #f97066 |

Derivados: `--marca-acao`, `--marca-texto`, `--cor-foco`, `--cor-produto`, `--cabecalho-*`. Texto sobre fundo azul usa `--marca-acao-texto`. Avatares: `--avatar-0..7` (os índices 1 e 7 são o azul do tema; no escuro ficam #3d5f8f para manter contraste com o texto branco). Visualizador de fotos: `--visor-*`, sempre escuro.

### Status (cores fixas, nome + ícone, nunca só cor)

Aguardando vistoria `--status-aguardando_vistoria`, Em produção `--status-em_producao`, Obra com pendência `--status-obra_com_pendencia`, Liberada `--status-liberada`, Em montagem `--status-em_montagem` (= azul do tema), Assistência `--status-assistencia`, Concluída `--status-concluida`. Cada um tem valor claro e escuro em tokens.css. A régua da obra tem seis etapas, distintas dos sete status.

## 4. Espaço, forma e movimento

Espaço `--esp-1..7` (4, 8, 12, 16, 24, 32, 48). Raios: `--raio-1` 6, `--raio-2` 10 (cartão), `--raio-3` 16 (janela), `--raio-pilula`. Toque mínimo `--toque-min` 44 px. Medidas: topo 56, barra inferior 64, lateral 216, conteúdo até 1120. Movimento `--mov-rapido` 120 ms, `--mov-medio` 220 ms, `--curva`; com movimento reduzido só opacidade.

## 5. Componentes (`src/interface/` e `src/telas/`)

- **Botao**: principal (azul), secundário (borda), fantasma, perigo, ícone. Desativado a 55% de opacidade; `aria-busy` ao salvar mantendo a largura.
- **Campo**: rótulo visível, fundo da superfície, borda visível, erro por `aria-describedby`. **Escolha / Escolhas / Janela**: substituem `select` nativo (folha no celular, janela no computador). **Calendario** e **SeletorHorario**: substituem data e hora nativas.
- **Status**, **Montador** (nome com barra de 3 px azul na agenda), **Avatar**, **Miniatura**, **Regua**, **Ocupacao**, **ResumoStatus**, **EstadoLista**, **BarraConexao**, **Confirmacao**, **BotaoTema**.
- **Pagina** com barra de ações: pesquisa à esquerda; Filtrar (marca azul quando há filtro ativo) e Adicionar só com ícone, com `aria-label` e dica. Algumas páginas usam `semBusca`.
- **Cabeçalho** único. Celular: logo, título, botão de tema. Computador: logo, abas, tema, avatar com nome e loja. **Barra inferior** (celular): só ícones, Fotos circular elevada.
- **Ajustes** no computador: menu lateral à esquerda; no celular, páginas individuais e sem seletor de tema (fica o botão do cabeçalho). Rodapé: empresa, versão, "Topus 2026 · Todos os direitos reservados".

## 6. Regras de uso

- Azul só em ação, seleção, foco e marca. Estado nunca só por cor.
- Contraste AA nos dois temas (4,5:1 texto, 3:1 componentes e texto grande).
- Sem valores fixos de cor, tamanho ou fonte fora dos tokens; nomes de token em português.
- Sem `select`, `alert`, `confirm`, data ou hora nativos.

## 7. Auditoria (etapa 6)

Contraste de texto medido por script em 7 telas nos dois temas: sem falhas após o ajuste do avatar azul no escuro. `src/dominio/contraste.ts` (cor por loja) ficou sem uso na interface.
