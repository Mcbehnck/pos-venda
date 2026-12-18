# Topus — instruções para o Codex

O dono alterna entre Claude e Codex. Antes de trabalhar, leia integralmente [CLAUDE.md](CLAUDE.md), [REGISTRO.md](REGISTRO.md), [README.md](README.md) e todos os documentos de `docs/`. Siga as regras compartilhadas e o procedimento de retomada em CLAUDE.md. A decisão mais recente do dono prevalece. Responda objetivamente em português brasileiro.

## Escopo

- Faça apenas as mudanças solicitadas. A fase visual prioriza consistência, legibilidade, hierarquia e usabilidade. Preserve funções, fluxos, entidades, campos, integrações e dependências. Registre sugestões separadamente.
- Confira a disponibilidade das skills listadas em CLAUDE.md a cada rodada. Se faltarem, aplique os critérios manualmente e informe as limitações.
- Consulte `src/estilos/tokens.css`, `base.css`, componentes de `src/interface/`, telas e configurações antes de editar. Preserve os temas claro e escuro, o azul único de destaque (`--azul-topus`; não há cor por loja), as cores fixas dos sete status, o contraste AA e os nomes acessíveis.
- Respeite as fronteiras de `src/app/`, `src/dominio/` e `src/dados/`. Preserve React, TypeScript estrito, Supabase com RLS, Dexie, sincronização, fotos, service worker e Cloudflare.

## Entrega

1. Confira a branch, os commits e o PR da rodada. Use uma branch própria e um único PR por rodada. Nunca faça merge, auto-merge ou commit direto na main.
2. Em mudanças visuais, siga o modo de demonstração do README e a matriz de revisão em `docs/especificacao-interface.md`. Capture antes e depois quando possível, mantendo dados, largura e tema. Nunca acesse produção para testes visuais.
3. Execute `npm test`, `npm run typecheck` e o build do README. Para mudanças de banco, execute também `npm run test:banco` em PostgreSQL local. Informe o que ficou sem testar e por quê.
4. Atualize REGISTRO.md, com a nota mais recente no topo. Descreva no PR o que mudou, como conferir, testes, auditorias, capturas e ferramentas efetivamente usadas. Não atribua medições antigas à entrega atual.
