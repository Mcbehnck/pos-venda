import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icone } from '../interface/Icone';
import css from './avisos.module.css';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'sucesso' | 'erro';
  desfazer?: () => void;
}

type Mostrar = (texto: string, opcoes?: { tipo?: Aviso['tipo']; desfazer?: () => void }) => void;

const Contexto = createContext<Mostrar | null>(null);
const DURACAO = 4000;
const MAXIMO = 3;

function ItemAviso({ aviso, fechar }: { aviso: Aviso; fechar: (id: number) => void }) {
  const [pausado, setPausado] = useState(false);
  const restante = useRef(DURACAO);
  useEffect(() => {
    if (pausado) return;
    const inicio = Date.now();
    const t = setTimeout(() => fechar(aviso.id), restante.current);
    return () => {
      clearTimeout(t);
      restante.current -= Date.now() - inicio;
    };
  }, [pausado, aviso.id, fechar]);

  return (
    <li
      className={css.aviso}
      data-tipo={aviso.tipo}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <Icone nome={aviso.tipo === 'erro' ? 'alerta' : 'feito'} tamanho={20} className={css.icone} />
      <span className={css.texto}>{aviso.texto}</span>
      {aviso.desfazer && (
        <button
          type="button"
          className={css.acao}
          onClick={() => {
            aviso.desfazer?.();
            fechar(aviso.id);
          }}
        >
          Desfazer
        </button>
      )}
    </li>
  );
}

export function ProvedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const seq = useRef(0);
  const fechar = useCallback((id: number) => setAvisos((l) => l.filter((a) => a.id !== id)), []);
  const mostrar = useCallback<Mostrar>((texto, op) => {
    const aviso: Aviso = { id: ++seq.current, texto, tipo: op?.tipo ?? 'sucesso', desfazer: op?.desfazer };
    setAvisos((l) => [...l, aviso].slice(-MAXIMO));
  }, []);
  const sucesso = avisos.filter((a) => a.tipo === 'sucesso');
  const erros = avisos.filter((a) => a.tipo === 'erro');

  return (
    <Contexto.Provider value={mostrar}>
      {children}
      <div className={css.area}>
        <ul aria-live="assertive" className={css.lista}>
          {erros.map((a) => <ItemAviso key={a.id} aviso={a} fechar={fechar} />)}
        </ul>
        <ul aria-live="polite" className={css.lista}>
          {sucesso.map((a) => <ItemAviso key={a.id} aviso={a} fechar={fechar} />)}
        </ul>
      </div>
    </Contexto.Provider>
  );
}

export function useAvisos(): Mostrar {
  const c = useContext(Contexto);
  if (!c) throw new Error('useAvisos fora do ProvedorAvisos');
  return c;
}
