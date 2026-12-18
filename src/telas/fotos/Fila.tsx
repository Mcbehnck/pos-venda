import { useEffect, useState } from 'react';
import type { ItemFilaFoto } from '../../dados/banco';
import { useFilaFotos, useDadosLoja } from '../../dados/consultas/dadosLoja';
import { useConectado } from '../../app/conexao';
import { repo } from '../../app/repositorio';
import { Botao } from '../../interface/Botao';
import { Vazio, Esqueleto } from '../../interface/EstadoLista';
import { Icone } from '../../interface/Icone';
import { Pagina } from '../Pagina';
import css from './fotos.module.css';

const NOME_ESTADO: Record<ItemFilaFoto['estado'], string> = {
  na_fila: 'Na fila',
  comprimindo: 'Preparando',
  enviando: 'Enviando',
  enviada: 'Enviada',
  falhou: 'Falhou',
};

function Previa({ blob }: { blob: Blob }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url ? <img src={url} alt="" className={css.previa} /> : <span className={css.previa} />;
}

/** Fila de fotos: estado de cada envio, progresso, Reenviar e Descartar. */
export default function Fila() {
  const fila = useFilaFotos();
  const dados = useDadosLoja();
  const conectado = useConectado();
  const enviando = (fila ?? []).filter((f) => f.estado === 'enviando' || f.estado === 'comprimindo').length;
  const total = fila?.length ?? 0;
  const feitas = (fila ?? []).filter((f) => f.estado === 'enviando' || f.estado === 'comprimindo' || f.estado === 'falhou').length;

  return (
    <Pagina semBusca titulo="Fila de fotos" voltar={() => history.back()}>
      {!conectado && (
        <p className={css.aviso}>
          <Icone nome="semConexao" tamanho={18} /> Sem conexão. As fotos serão enviadas quando o sinal voltar.
        </p>
      )}
      {total > 0 && (
        <p className={css.resumoFila} aria-live="polite">
          {enviando > 0 ? `Enviando ${Math.min(feitas, total)} de ${total}` : total === 1 ? '1 foto na fila' : `${total} fotos na fila`}
        </p>
      )}
      {!fila ? (
        <Esqueleto linhas={3} />
      ) : fila.length === 0 ? (
        <Vazio texto="Nenhuma foto na fila. Tudo enviado." />
      ) : (
        <ul className={css.lista}>
          {fila.map((f) => {
            const obra = dados?.obra.get(f.obra_id);
            const cliente = obra ? dados?.cliente.get(obra.cliente_id)?.nome : '';
            return (
              <li key={f.id} className={css.itemFila} data-falhou={f.estado === 'falhou' || undefined}>
                <Previa blob={f.miniatura ?? f.original} />
                <div className={css.textos}>
                  <span className={css.cliente}>{cliente}</span>
                  <span className={css.detalhe}>
                    {dados?.ambiente.get(f.ambiente_id)?.nome} · <strong className={css.estado}>{NOME_ESTADO[f.estado]}</strong>
                  </span>
                  {f.estado === 'enviando' && (
                    <progress className={css.progresso} value={f.progresso} max={1} aria-label={`Envio da foto: ${Math.round(f.progresso * 100)}%`} />
                  )}
                </div>
                {f.estado === 'falhou' && (
                  <div className={css.acoesFila}>
                    <Botao variante="principal" compacto onClick={() => void repo.reenviarFoto(f.id)}>
                      Reenviar
                    </Botao>
                    <Botao variante="fantasma" compacto onClick={() => void repo.descartarFoto(f.id)}>
                      Descartar
                    </Botao>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Pagina>
  );
}
