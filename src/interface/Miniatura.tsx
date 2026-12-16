import { useEffect, useState } from 'react';
import type { Foto } from '../dominio/tipos';
import { repo } from '../app/repositorio';
import css from './diversos.module.css';

/** Miniatura 1:1 carregada sob demanda. */
export function Miniatura({ foto, alt, grande }: { foto: Foto; alt: string; grande?: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    void repo.urlDaFoto(foto, !grande).then((u) => vivo && setUrl(u));
    return () => {
      vivo = false;
    };
  }, [foto, grande]);
  return url ? <img src={url} alt={alt} loading="lazy" decoding="async" className={css.miniatura} /> : <span className={css.miniaturaVazia} role="img" aria-label={alt} />;
}
