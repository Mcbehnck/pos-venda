/**
 * Depois de uma publicação nova, uma aba aberta da versão anterior pode pedir um arquivo de tela que não existe mais.
 * Nesse caso o app recarrega uma vez para pegar a versão nova (no máximo uma vez a cada 30 s, para não entrar em laço).
 */
const CHAVE = 'esquadro-recarregou-em';

export const ehArquivoAntigo = (e: unknown) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to load module script/i.test(
    e instanceof Error ? e.message : String(e),
  );

export function recarregarParaVersaoNova(): boolean {
  const ultima = Number(sessionStorage.getItem(CHAVE) ?? 0);
  if (Date.now() - ultima < 30_000) return false;
  sessionStorage.setItem(CHAVE, String(Date.now()));
  location.reload();
  return true;
}

export function ouvirArquivosAntigos() {
  window.addEventListener('vite:preloadError', (e) => {
    if (recarregarParaVersaoNova()) e.preventDefault();
  });
}
