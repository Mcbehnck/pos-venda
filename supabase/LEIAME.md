# Supabase do Esquadro

- `migrations/`: banco inteiro (tabelas, RLS, gatilhos, gravações atômicas, Storage, Realtime). Rodar no SQL Editor.
- `primeira-loja.sql`: cria a primeira loja e liga uma conta a ela (até o painel do administrador existir).
- `testes/`: testes de isolamento entre lojas num Postgres local com imitação mínima do Supabase:
  `npm run test:banco` (precisa do PostgreSQL instalado).

O site usa só o endereço e a chave publicável (`.env.production`). A chave secreta nunca entra no site nem no repositório.
