# Topus

PWA de pós-venda e montagem de móveis planejados para equipes de lojas. React e TypeScript, com dados locais em Dexie, sincronização com Supabase e publicação na Cloudflare.

## Desenvolvimento local

Use Node.js 22 ou superior. Para testar com dados de exemplo, rode na raiz em Bash ou Zsh.

```sh
npm ci
VITE_SUPABASE_URL='' VITE_SUPABASE_PUBLISHABLE_KEY='' npm run dev
```

Abra o endereço informado pelo Vite em um perfil isolado. Na demonstração, os campos já vêm preenchidos com dados fictícios. Em Ajustes, confirme a seção de demonstração, onde é possível restaurar os exemplos. Os dados ficam no navegador.

## Verificação e PWA em demonstração

```sh
npm test
npm run typecheck
VITE_SUPABASE_URL='' VITE_SUPABASE_PUBLISHABLE_KEY='' npm run build
npm run preview
```

O build comum incorpora a configuração de `.env.production`. Alterar as variáveis só ao iniciar o preview não desliga o Supabase. Não publique o build de demonstração.

## Para continuar o trabalho

O dono alterna entre Claude e Codex. Comece pelo [registro compartilhado](REGISTRO.md) e confira o PR aberto. As [regras do projeto](CLAUDE.md) valem para ambos. O [guia do Codex](AGENTS.md) complementa essas regras.

- [Design system](docs/design-system.md) e [interface](docs/especificacao-interface.md)
- [Banco, acesso e configuração do Supabase](supabase/LEIAME.md)

## Prévia de testes

Na Cloudflare, apenas a branch `codex/loja-demo` usa a configuração de demonstração forçada por `WORKERS_CI_BRANCH`. Confirme a mensagem “Loja de demonstração” antes de entrar. Nunca use dados reais. A prévia não altera o ambiente de produção. Cada navegador guarda suas próprias alterações. Em Ajustes, “Restaurar dados de exemplo” substitui os registros locais e recalcula as datas em relação ao dia atual.
