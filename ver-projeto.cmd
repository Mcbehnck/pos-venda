@echo off
rem Abre o Topus em modo demonstracao (sem Supabase, dados fake no navegador)
cd /d "%~dp0"
if not exist node_modules call npm ci
set VITE_SUPABASE_URL=
set VITE_SUPABASE_PUBLISHABLE_KEY=
start "" http://localhost:5180
npx vite --port 5180 --strictPort
