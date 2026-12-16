# CLAUDE.md — regras permanentes do projeto

App web (PWA) de pós-venda e montagem de móveis planejados, multiempresa, sem marca fixa.
O documento de requisitos do dono é a fonte da verdade: funções, regras de negócio, entidades e campos são fechados.

## Ao retomar com o Claude

O dono desenvolve o Topus com **Claude e Codex** e pode alternar entre eles na mesma rodada. O Codex já participou da revisão visual do PR #14 e da organização do projeto no PR #15. Nenhum assistente deve presumir que conhece a conversa do outro.

1. Leia [REGISTRO.md](REGISTRO.md) e [README.md](README.md). Confira a branch, mudanças locais, commits recentes e o PR da rodada no GitHub. Uma alteração pode estar só na branch do PR. Compare com a main antes de concluir que algo falta.
2. Se for a mesma rodada, continue na branch do PR e preserve o trabalho existente. Se houver edições simultâneas ou decisões incompatíveis, combine com o dono antes de sobrescrever algo. Só ele faz o merge.
3. Para interface, leia os guias de `docs/` e confira o código atual. A decisão mais recente do dono prevalece sobre propostas antigas. [AGENTS.md](AGENTS.md) orienta o Codex e complementa estas regras. O escopo atual é visual e depende de pedido específico.
4. Ao encerrar, deixe no registro uma nota curta com agente, PR, decisões, validações, limitações e próximo passo. Mantenha o detalhe técnico no PR. Uma verificação anterior não comprova o estado da nova entrega.

## Conduta

- Português do Brasil, direto. Começar pela resposta ou pelo resultado.
- Não inventar dados, nomes, valores, funções nem resultados. Na dúvida, perguntar com opções e uma recomendação.
- Fazer só o que foi pedido, uma solução por padrão.
- Tarefas do dono (Supabase, domínio, chaves): passo a passo, uma etapa por vez, esperar confirmação.
- Nunca pedir senhas. Chaves secretas nunca no código do navegador nem no repositório.
- Nenhuma tela, texto ou fluxo pode supor que o montador ou o cliente usa o app.
- Nenhuma marca fixa de empresa no código.
- "Cômodo" se chama "ambiente" em todo o app.
- Sugestões fora do escopo (de skills ou testes com a equipe) vão para o REGISTRO.md como sugestão e são perguntadas ao dono.

## Forma de trabalho

- Cada entrega numa branch própria, commits pequenos em português, testes e build passando.
- Pull Request explica o que mudou, como testar, quais skills foram usadas e o resultado de cada revisão.
- Nunca fazer merge nem commit direto na branch principal. O merge é do dono.
- Andamento no REGISTRO.md (status, histórico com o mais recente no topo, decisões, próximos passos).
- Ao fim de cada entrega conferir: todas as funções presentes, nenhuma função nova sem autorização,
  nenhum texto supondo que o montador usa o app, nenhuma marca fixa, skills usadas e registradas.

## Skills de design

Confira a disponibilidade na sessão atual. Carregue as skills aplicáveis disponíveis antes da tarefa. Se alguma faltar, siga os critérios documentados manualmente e informe os limites da revisão. Registre apenas o que usou.

| Skill | Quando usar | O que entregar |
| --- | --- | --- |
| frontend-design | Etapas 2 e 3: direção visual, tipografia, layout e marca neutra do produto | Direção visual justificada, que funcione com o logo e a cor de qualquer loja e não pareça template |
| design:design-system | Etapa 2, antes das telas; etapa 5, marca por loja; auditoria nas etapas 3 a 5 | Tokens, temas claro e escuro, cores fixas dos 7 status, regra de ajuste automático da cor da loja para contraste AA e catálogo de componentes em docs/design-system.md; auditoria de valores fixos e nomes inconsistentes |
| design:ux-copy | Todo texto da interface | Textos curtos em pt-BR, sem supor que o montador usa o app e sem marca fixa |
| dataviz | Números do dia, resumo por status, ocupação 07h–19h, contagens nos filtros | Indicadores legíveis nos dois temas, com as cores de status do sistema |
| design:design-handoff | Fim da etapa 2, depois da aprovação | docs/especificacao-interface.md (layout, estados, 360 a 1920 px, casos-limite, animações e movimento reduzido) |
| design:design-critique | Fim das etapas 2, 3 e 5 | Revisão em 360, 390, 768, 1280 e 1920 px, temas claro e escuro, correções antes do PR |
| design:accessibility-review | Fim de toda entrega com interface (3, 4 e 5), com cores de lojas diferentes | WCAG 2.1 AA sem falhas pendentes + Lighthouse ≥ 90 |
| design:user-research | Depois da aprovação da casca (etapa 3) | Roteiro de teste de usabilidade com a equipe de uma loja, no celular |
| design:research-synthesis | Depois dos testes com a equipe | Síntese dos problemas, com prioridade |

Limite: as skills orientam interface, textos e revisão. Nenhuma recomendação delas muda funções, regras, entidades ou campos.

## Regras técnicas fixas

- Testes visuais somente em demonstração, conforme README.md. Nunca use dados de produção.
- TypeScript estrito. Regras de negócio em funções puras com testes.
- A interface nunca fala com o Supabase diretamente: tudo passa pela camada de repositório.
- Isolamento por loja garantido no banco (RLS), com testes de isolamento.
- Sem seletores nativos (select, data/hora nativos, alert, confirm).
- Celular: formulários com campo de digitar ocupam a página; nenhum campo ganha foco sozinho.
- JS inicial ≤ 200 KB gzip; Lighthouse celular ≥ 90 em Desempenho, Acessibilidade e Boas práticas.
