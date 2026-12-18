import { useEffect, useRef, useState } from 'react';
import { Botao, BotaoIcone } from '../../interface/Botao';
import css from './seletorFotos.module.css';

interface Escolhida {
  chave: string;
  arquivo: File;
  url: string;
}

interface Props {
  rotulo: string;
  onMudar: (arquivos: File[]) => void;
}

const ehImagem = (a: File) => a.type.startsWith('image/') || /\.(jpe?g|png|heic|webp)$/i.test(a.name);

/** Escolha de fotos (câmera ou galeria) com miniaturas; entrega a lista de arquivos a quem usa. */
export function SeletorFotos({ rotulo, onMudar }: Props) {
  const [fotos, setFotos] = useState<Escolhida[]>([]);
  const galeria = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const ativas = useRef(new Set<string>());

  useEffect(() => {
    const urls = ativas.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function atualizar(lista: Escolhida[]) {
    setFotos(lista);
    onMudar(lista.map((f) => f.arquivo));
  }
  function adicionar(arquivos: File[]) {
    const novas = arquivos.filter(ehImagem).map((arquivo) => {
      const url = URL.createObjectURL(arquivo);
      ativas.current.add(url);
      return { chave: crypto.randomUUID(), arquivo, url };
    });
    if (novas.length) atualizar([...fotos, ...novas]);
  }
  function tirar(f: Escolhida) {
    URL.revokeObjectURL(f.url);
    ativas.current.delete(f.url);
    atualizar(fotos.filter((x) => x.chave !== f.chave));
  }
  const ler = (e: React.ChangeEvent<HTMLInputElement>) => {
    adicionar([...(e.target.files ?? [])]);
    e.target.value = '';
  };

  return (
    <div className={css.seletor}>
      <p className={css.rotulo}>{rotulo}</p>
      <input ref={galeria} type="file" accept="image/*" multiple hidden onChange={ler} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={ler} />
      <div className={css.botoes}>
        <Botao variante="secundario" icone="galeria" onClick={() => galeria.current?.click()}>
          Galeria
        </Botao>
        <Botao variante="secundario" icone="camera" onClick={() => camera.current?.click()}>
          Tirar foto
        </Botao>
      </div>
      {fotos.length > 0 && (
        <ul className={css.grade} aria-label="Fotos escolhidas">
          {fotos.map((f) => (
            <li key={f.chave} className={css.miniatura}>
              <img src={f.url} alt={f.arquivo.name} />
              <BotaoIcone icone="fechar" rotulo={`Tirar ${f.arquivo.name}`} variante="secundario" className={css.tirar} onClick={() => tirar(f)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
