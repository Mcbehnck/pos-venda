import { useMemo, useState } from 'react';
import { Janela } from './Janela';
import { Campo } from './Campo';
import { Icone } from './Icone';
import { combina } from '../dominio/texto';
import css from './escolha.module.css';

export interface Opcao<T> {
  valor: T;
  rotulo: string;
  detalhe?: string;
}

interface Props<T> {
  titulo: string;
  opcoes: readonly Opcao<T>[];
  valor: T | null;
  onEscolher: (v: T | null) => void;
  onFechar: () => void;
  /** mostra campo de busca (padrão: mais de 7 opções) */
  busca?: boolean;
  /** rótulo da opção vazia no topo ("Nenhum") */
  opcaoVazia?: string;
  vazio?: string;
}

/** Janela de escolha: folha em tela cheia no celular, janela central no computador. */
export function Escolha<T>({ titulo, opcoes, valor, onEscolher, onFechar, busca, opcaoVazia, vazio = 'Nada para escolher.' }: Props<T>) {
  const [termo, setTermo] = useState('');
  const comBusca = busca ?? opcoes.length > 7;
  const visiveis = useMemo(() => opcoes.filter((o) => combina(termo, [o.rotulo, o.detalhe])), [opcoes, termo]);
  const escolher = (v: T | null) => {
    onEscolher(v);
    onFechar();
  };
  return (
    <Janela titulo={titulo} formato="folha" onFechar={onFechar}>
      {comBusca && (
        <Campo rotulo="Buscar" rotuloOculto icone="buscar" valor={termo} onMudar={setTermo} placeholder="Buscar" className={css.busca} type="search" />
      )}
      <ul className={css.lista}>
        {opcaoVazia && !termo && (
          <li>
            <button type="button" className={css.opcao} aria-pressed={valor === null} onClick={() => escolher(null)}>
              <span className={css.textos}>
                <span>{opcaoVazia}</span>
              </span>
              {valor === null && <Icone nome="feito" tamanho={20} />}
            </button>
          </li>
        )}
        {visiveis.map((o) => (
          <li key={String(o.valor)}>
            <button type="button" className={css.opcao} aria-pressed={o.valor === valor} onClick={() => escolher(o.valor)}>
              <span className={css.textos}>
                <span>{o.rotulo}</span>
                {o.detalhe && <span className={css.detalhe}>{o.detalhe}</span>}
              </span>
              {o.valor === valor && <Icone nome="feito" tamanho={20} />}
            </button>
          </li>
        ))}
      </ul>
      {visiveis.length === 0 && <p className={css.vazio}>{termo ? `Nada encontrado para "${termo}".` : vazio}</p>}
    </Janela>
  );
}
