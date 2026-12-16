# Revisão da proposta da etapa 2 (design:design-critique)

Data: 2026-12-16. Revisado: canvas "Esquadro — proposta de interface" (Direção visual, Entrar, Hoje, Obras, Obra no tema escuro, Computador).
Limite desta revisão: as telas desenhadas são de 390 px (celular) e 1440 px (computador), nos temas claro e escuro.
As larguras 360, 768, 1280 e 1920 px estão descritas em `docs/proposta-interface.md` e serão revisadas no código da etapa 3.

## Impressão geral

A interface lê como ferramenta de trabalho e não como template: grafite neutro, uma família tipográfica e a régua de etapas
como único elemento marcante. A cor da loja aparece só em ações e no item ativo, o que mantém a marca de qualquer loja legível.

## Achados e correções

| Achado | Gravidade | Correção |
| --- | --- | --- |
| Régua de etapas no celular (390 px): nomes de 6 etapas em colunas de ~60 px quebravam em duas linhas e encostavam | Alta | No celular a régua mostra só as marcas numeradas e, abaixo, a etapa atual por extenso ("Etapa 3 de 6 · Montagem · hoje, 08:00"); cada marca tem o nome completo para leitor de tela. **Corrigido.** |
| Abas da obra no celular (5 abas) não cabiam e "Pendências 1" quebrava | Média | Abas roláveis na horizontal, sem quebra de linha e sem barra de rolagem visível. **Corrigido.** |
| Obra no computador não mostrava os montadores dos ambientes, presentes no celular | Média | Linha "Montadores: …" acrescentada no cabeçalho. **Corrigido.** |
| Hoje no celular: última linha de fotos ficava sob a barra inferior | Baixa | Espaço inferior igual à altura da barra. **Corrigido.** |
| Botão "Enviar fotos" flutuante na obra cobre a última miniatura ao rolar até o fim | Baixa | Na etapa 3: espaço extra no fim da galeria. Anotado na especificação. |

## Hierarquia

- Celular, Hoje: o olho vai primeiro aos números do dia e ao "2 visitas atrasadas" em vermelho, que é a ação mais urgente. Correto.
- Obra: nome do cliente, depois o cartão Próximo passo com os dois botões. A galeria vem em seguida, como função central.
- Computador: lista e obra lado a lado; o cartão Próximo passo fica à direita, ao lado das fotos.

## Consistência

- Mesmos raios (4/8/14 px), mesma barra inferior e mesmos selos de status nas três telas de celular.
- A régua aparece igual em lista (compacta), obra no celular (marcas + etapa atual) e obra no computador (completa).

## Acessibilidade (checagem de projeto; a auditoria completa vem na etapa 3)

- Textos principais ≥ 4.5:1 nos dois temas; texto de apoio `#545B63` sobre branco 6.9:1 e `#A6ADB5` sobre `#1B1E21` 7.6:1.
- Todos os alvos ≥ 44 px, exceto os filtros de ambiente (40 px de altura com folga lateral), que sobem para 44 px na especificação.
- Status sempre com ícone + nome; régua com texto para leitor de tela.
- Foco: anel grafite/branco, nunca a cor da loja.
