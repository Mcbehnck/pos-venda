import { coresDaLoja } from '../dominio/contraste';

/** Aplica a cor da loja nos dois temas (regra de contraste AA em docs/design-system.md). */
export function aplicarMarca(cor: string | null) {
  let estilo = document.getElementById('marca-loja');
  if (!cor) {
    estilo?.remove();
    return;
  }
  if (!estilo) {
    estilo = document.createElement('style');
    estilo.id = 'marca-loja';
    document.head.appendChild(estilo);
  }
  const regra = (tema: 'claro' | 'escuro') => {
    const c = coresDaLoja(cor, tema);
    return `html[data-tema='${tema}']{--marca-acao:${c.acao};--marca-acao-texto:${c.acaoTexto};--marca-texto:${c.texto};}`;
  };
  estilo.textContent = regra('claro') + regra('escuro');
}
