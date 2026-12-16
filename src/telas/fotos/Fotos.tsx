import { useMemo, useState } from 'react';
import { passaBusca } from '../../dominio/filtros';
import { iniciais } from '../../dominio/texto';
import type { ResumoObra } from '../../dominio/filtros';
import { useDadosLoja, type DadosLoja } from '../../dados/consultas/dadosLoja';
import { useComputador } from '../../app/tela';
import { Miniatura } from '../../interface/Miniatura';
import { useHoje } from '../../app/hoje';
import { Campo } from '../../interface/Campo';
import { Icone } from '../../interface/Icone';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { useAcoes } from '../acoes';
import css from './fotos.module.css';

/** Fotos rápidas: escolhe a obra e vai direto ao envio. Obras com visita hoje aparecem primeiro. */
function Bloco({ o, d, hoje, abrir }: { o: ResumoObra; d: DadosLoja; hoje: string; abrir: (id: string) => void }) {
  const fotos = d.fotosDaObra.get(o.id) ?? [];
  const obra = d.obra.get(o.id);
  const capa = (obra?.capa_foto_id && fotos.find((f) => f.id === obra.capa_foto_id)) || fotos[fotos.length - 1];
  const visitaHoje = o.proxima && o.proxima.data === hoje ? o.proxima : null;
  return (
    <li>
      <button type="button" className={css.bloco} onClick={() => abrir(o.id)}>
        <span className={css.capa}>
          {capa ? <Miniatura foto={capa} alt="" /> : <span className={css.semCapa}>{iniciais(o.cliente)}</span>}
          <span className={css.camera} aria-hidden="true">
            <Icone nome="camera" tamanho={20} />
          </span>
        </span>
        <span className={css.textos}>
          <span className={css.cliente}>{o.cliente}</span>
          <span className={css.detalhe}>
            {[o.bairro, fotos.length === 1 ? '1 foto' : `${fotos.length} fotos`].filter(Boolean).join(' · ')}
          </span>
          {visitaHoje && <span className={css.hoje}>Visita hoje, {visitaHoje.hora}</span>}
        </span>
      </button>
    </li>
  );
}

/**
 * Fotos: escolhe a obra e vai direto ao envio.
 * Celular: lista. Computador: grade de blocos com a capa da obra, ocupando a largura da tela.
 * Obras com visita hoje ficam num grupo à parte, no topo.
 */
export default function Fotos() {
  const dados = useDadosLoja();
  const hoje = useHoje();
  const computador = useComputador();
  const { abrirEnviarFotos } = useAcoes();
  const [busca, setBusca] = useState('');
  const { deHoje, demais } = useMemo(() => {
    if (!dados) return { deHoje: [], demais: [] };
    const comHoje = new Set(dados.visitas.filter((v) => v.data === hoje && !v.feita).map((v) => v.obra_id));
    const todas = dados.resumos.filter((o) => passaBusca(o, busca)).sort((a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR'));
    const hora = (o: ResumoObra) => (o.proxima?.data === hoje ? o.proxima.hora : '99');
    return { deHoje: todas.filter((o) => comHoje.has(o.id)).sort((a, b) => hora(a).localeCompare(hora(b))), demais: todas.filter((o) => !comHoje.has(o.id)) };
  }, [dados, busca, hoje]);
  const total = deHoje.length + demais.length;

  const grupo = (titulo: string, obras: ResumoObra[]) =>
    obras.length > 0 && (
      <section className={css.grupo} aria-label={titulo}>
        <h2 className={css.grupoTitulo}>
          {titulo} <span className={css.grupoContagem}>{obras.length}</span>
        </h2>
        <ul className={css.grade}>
          {obras.map((o) => (
            <Bloco key={o.id} o={o} d={dados!} hoje={hoje} abrir={abrirEnviarFotos} />
          ))}
        </ul>
      </section>
    );

  return (
    <Pagina titulo="Enviar fotos" largura={computador ? 'ampla' : 'normal'}>
      <div className={css.topo}>
        <p className={css.intro}>Escolha a obra das fotos.</p>
        <div className={css.busca}>
          <Campo rotulo="Buscar obra" rotuloOculto icone="buscar" type="search" placeholder="Cliente, endereço ou montador" valor={busca} onMudar={setBusca} />
        </div>
      </div>
      {!dados ? (
        <Esqueleto />
      ) : total === 0 ? (
        <Vazio texto={busca ? `Nada encontrado para "${busca}".` : 'Nenhuma obra cadastrada.'} />
      ) : (
        <>
          {grupo('Com visita hoje', deHoje)}
          {grupo(deHoje.length > 0 ? 'Outras obras' : 'Obras', demais)}
        </>
      )}
    </Pagina>
  );
}
