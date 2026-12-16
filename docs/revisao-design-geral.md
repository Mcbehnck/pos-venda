# Revisão de design geral (design:design-critique) — 16/12/2026

Telas: Entrar, Hoje, Obras, Obra, Nova obra, Agenda, Fotos, Ajustes, Clientes. Capturas em 390 px (escuro) e 1280 px
(claro), com amostras da obra em 360, 768 e 1920 px, no modo de demonstração.

## Impressão geral

O app está consistente: mesma moldura, mesmos selos de status, botões e listas em todas as telas, e a ação principal de
cada tela é clara. A maior oportunidade é cortar repetições (o mesmo botão em dois lugares) e acertar alguns pesos de
título que competem entre si.

## Problemas, por prioridade

| # | Tela | Problema | Prioridade | Recomendação |
|---|------|----------|------------|--------------|
| 1 | Obras (computador) | "Nova obra" aparece duas vezes: na barra lateral e no topo da página | Alta | Tirar o botão do topo no computador; no celular ele continua, porque lá não há barra lateral |
| 2 | Hoje (celular) | Nome da loja (24 px) e a data (22 px) ficam empilhados com quase o mesmo peso; o filete fica centralizado sob o nome, desalinhado do resto, que é à esquerda | Alta | No topo do celular, nome da loja em 18 px e filete alinhado à esquerda; a data continua como título |
| 3 | Obra (celular, 360–390 px) | A aba "Dados" fica cortada na borda, sem sinal de que a faixa rola | Média | Reduzir o espaço entre as abas para as 5 caberem a partir de 360 px |
| 4 | Agenda (computador) | Linhas dos montadores com sobra de altura; a Equipe da loja fica abaixo da dobra | Média | Altura da linha igual ao conteúdo, com mínimo de uma visita |
| 5 | Hoje (computador) | Atrasadas usam "Visita feita" com texto; as de hoje usam só o ícone de visto | Média | Mesmo padrão nas duas listas (ícone com texto "Feita" no computador) |
| 6 | Obra (1920 px) | Fotos com 133 px de largura deixam a área larga quase vazia | Baixa | Miniaturas crescerem até ~180 px em telas largas |
| 7 | Agenda | "Hoje" com aparência de desativado na semana atual | Baixa | Manter, mas com o texto "Esta semana" mais claro ou esconder o botão na semana atual |

## Corrigidos no PR 6

Itens 1 a 5, escolhidos pelo dono. Itens 6 e 7 ficam como estão.

## O que funciona bem

- Números do dia e lista de atrasadas no topo de Hoje: a primeira coisa que a equipe precisa ver.
- Linha das 6 etapas na obra: mostra em um olhar onde a obra está.
- Celular: a barra inferior com a câmera no centro deixa o envio de fotos a um toque.
- Temas claro e escuro coerentes; selos de status legíveis nos dois.

## Acessibilidade (amostra)

Textos e selos com contraste AA nos dois temas; alvos de toque com 44 px ou mais; foco visível. Sem falhas novas.
