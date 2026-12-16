# REGISTRO.md — andamento

## Status

Etapa 1 concluída e aprovada. Etapa 2 (proposta de interface) em andamento. Nenhum código de app escrito.

## Histórico (mais recente no topo)

- 2026-12-16 — Dono aprovou a proposta da etapa 1 e escolheu o nome Esquadro. Início da etapa 2.
- 2026-12-16 — Skills conferidas: as 9 estão disponíveis (frontend-design, design:design-system, design:ux-copy, dataviz,
  design:design-handoff, design:design-critique, design:accessibility-review, design:user-research, design:research-synthesis).
  Usada frontend-design para as opções de nome e marca neutra. Proposta da etapa 1 escrita:
  https://claude.ai/artifact/RXmXMHfVbtTun8CmZxPkQH. Perguntas enviadas ao dono.

## Decisões (2026-12-16, respostas do dono)

- Nome do produto: Esquadro (marca neutra antes do login e ícone do app instalado).
- Proposta da etapa 1 (stack, arquitetura, banco e pontos menores) aprovada.
- Administrador só gerencia lojas e usuários; não abre obras, clientes nem fotos.
- Uma loja por login (sem vínculo de uma pessoa a várias lojas).
- Só o administrador convida e desativa usuários.
- Um endereço de site para todas as lojas; marca da loja aparece depois do login.
- Montador fica só no ambiente (a obra não tem montador próprio). Uma visita de montagem por montador cobre os ambientes dele naquela obra.
- "Entrega" = entrega técnica (etapa 5): antes dela, problema é pendência; depois, assistência. Os 5 meses contam de quando ela foi feita.
- Revisão programada = etapa 6, visita criada sozinha 5 meses após a entrega técnica feita, sem montador, hora inicial 08:00 ajustável.
- Três categorias de problema: pendência do cliente (antes da montagem, tipos atuais do cliente), pendência de montagem (até a entrega técnica)
  e assistência (depois). Pendência de montagem e assistência usam os 5 tipos de montagem.
  Status Assistência = assistência aberta; Obra com pendência = qualquer pendência aberta (cliente ou montagem).
- Implantação cria status novo "Em produção": pelo menos um ambiente com data de implantação até hoje e nenhuma visita feita;
  visita feita ou pendência passam na frente. Ordem proposta: Aguardando vistoria, Em produção, Obra com pendência, Liberada, Em montagem, Assistência, Concluída.
- Link do mapa usa rua, número, bairro, cidade e CEP (sem estado fixo).
- Conflitos: última gravação vence, por campo; exclusão vence edição.

## Perguntas em aberto

(nenhuma)

## Sugestões fora do escopo

(nenhuma)

## Próximos passos

1. Fechar as respostas e registrar as decisões aqui.
2. Etapa 2: direção visual, design system, navegação e telas.
