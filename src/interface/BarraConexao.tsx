import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { banco } from '../dados/banco';
import { useConectado } from '../app/conexao';
import { useFilaFotos } from '../dados/consultas/dadosLoja';
import { Icone } from './Icone';
import css from './barraConexao.module.css';

export function resumoFila(fila: readonly { estado: string }[]) {
  const falhas = fila.filter((f) => f.estado === 'falhou').length;
  const enviando = fila.filter((f) => f.estado === 'enviando' || f.estado === 'comprimindo').length;
  return { total: fila.length, falhas, enviando };
}

export function textoFila(fila: readonly { estado: string }[]): string | null {
  const { total, falhas } = resumoFila(fila);
  if (total === 0) return null;
  if (falhas > 0) return falhas === 1 ? '1 foto falhou' : `${falhas} fotos falharam`;
  return total === 1 ? '1 foto na fila' : `${total} fotos na fila`;
}

/** Aparece só quando há algo a dizer: sem conexão, alterações por enviar ou fotos na fila. Toque abre a Fila de fotos. */
export function BarraConexao({ lateral }: { lateral?: boolean }) {
  const conectado = useConectado();
  const fila = useFilaFotos() ?? [];
  const fotos = textoFila(fila);
  const falhou = resumoFila(fila).falhas > 0;
  const alteracoes = useLiveQuery(() => banco.saida.count(), [], 0);
  const partes = [!conectado ? 'Sem conexão · alterações serão enviadas' : alteracoes > 0 ? 'Enviando alterações' : null, fotos].filter(Boolean);
  if (lateral) {
    if (!partes.length) return null;
    const rotulo = partes.join(' · ');
    return <div role="status" className={css.area}><Link to="/fila" className={css.indicador} aria-label={rotulo} title={rotulo} data-falhou={falhou || undefined}><Icone nome={!conectado ? "semConexao" : falhou ? "alerta" : partes.length ? "sincronizando" : "feito"} tamanho={20} className={conectado && !falhou && partes.length ? css.girando : undefined} /></Link><span className="so-leitor">{rotulo}</span></div>;
  }
  return (
    <div role="status" className={[css.area, lateral ? css.lateral : ''].join(' ')}>
      {partes.length > 0 && (
        <Link to="/fila" className={css.barra} data-falhou={falhou || undefined}>
          <Icone nome={!conectado ? 'semConexao' : falhou ? 'alerta' : 'sincronizando'} tamanho={18} />
          <span>{partes.join(' · ')}</span>
        </Link>
      )}
      {lateral && partes.length === 0 && (
        <span className={css.ok}>
          <Icone nome="feito" tamanho={18} /> Tudo enviado
        </span>
      )}
    </div>
  );
}
