# Supabase do Topus

- `migrations/`: banco inteiro (tabelas, RLS, gatilhos, gravações atômicas, Storage, Realtime). Rodar no SQL Editor.
- `primeira-loja.sql`: cria a primeira loja e liga uma conta a ela como responsável. Para cada nova loja, o dono define o responsável; ele convida a equipe em Ajustes > Usuários.
- `functions/convidar-usuario/`: Edge Function que envia o convite por e-mail (usa a chave de serviço, guardada só no Supabase).
- `functions/cancelar-convite/`: Edge Function que cancela um convite ainda não aceito (apaga a conta que nunca entrou).
- `testes/`: testes de isolamento entre lojas num Postgres local com imitação mínima do Supabase:
  `npm run test:banco` (precisa do PostgreSQL instalado).

O site usa só o endereço e a chave publicável (`.env.production`). A chave secreta nunca entra no site nem no repositório.
