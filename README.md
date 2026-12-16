# Esquadro

App web (PWA) de pós-venda e montagem de móveis planejados, multiempresa.

## Rodar no computador

Precisa do Node.js 22 ou mais novo.

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes das regras de negócio
npm run build      # versão de produção em dist/
npx vite preview   # serve a versão de produção (com o app instalável)
```

Sem a configuração do Supabase (ex.: `npm run dev`), o app roda em **modo de demonstração**: qualquer e-mail e senha entram, os dados ficam só no navegador do aparelho e
nada é enviado. Em Ajustes dá para restaurar os dados de exemplo ou apagar tudo. Com `VITE_SUPABASE_URL` e
`VITE_SUPABASE_PUBLISHABLE_KEY` (em `.env.production`) o app usa o Supabase; ver `supabase/LEIAME.md`.

Documentos: `docs/design-system.md`, `docs/especificacao-interface.md`, `docs/revisao-etapa-3.md`. Andamento: `REGISTRO.md`.
