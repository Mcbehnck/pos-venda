import { useMemo, useState } from 'react';
import { passaBusca } from '../../dominio/filtros';
import { formatarDataRelativa } from '../../dominio/datas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { useHoje } from '../../app/hoje';
import { Campo } from '../../interface/Campo';
import { Icone } from '../../interface/Icone';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { useAcoes } from '../acoes';
import css from './fotos.module.css';

/** Fotos rápidas: escolhe a obra e vai direto ao envio. Obras com visita hoje aparecem primeiro. */
export default function Fotos() {
  const dados = useDadosLoja();
  const hoje = useHoje();
  const { abrirEnviarFotos } = useAcoes();
  const [busca, setBusca] = useState('');
  const lista = useMemo(() => {
    if (!dados) return [];
    const comHoje = new Set(dados.visitas.filter((v) => v.data === hoje).map((v) => v.obra_id));
    return dados.resumos
      .filter((o) => passaBusca(o, busca))
      .sort((a, b) => Number(comHoje.has(b.id)) - Number(comHoje.has(a.id)) || a.cliente.localeCompare(b.cliente, 'pt-BR'));
  }, [dados, busca, hoje]);

  return (
    <Pagina titulo="Enviar fotos">
      <p className={css.intro}>Escolha a obra das fotos.</p>
      <Campo rotulo="Buscar obra" rotuloOculto icone="buscar" type="search" placeholder="Cliente, endereço ou montador" valor={busca} onMudar={setBusca} />
      {!dados ? (
        <Esqueleto />
      ) : lista.length === 0 ? (
        <Vazio texto={busca ? `Nada encontrado para "${busca}".` : 'Nenhuma obra cadastrada.'} />
      ) : (
        <ul className={css.lista}>
          {lista.map((o) => (
            <li key={o.id}>
              <button type="button" className={css.linha} onClick={() => abrirEnviarFotos(o.id)}>
                <span className={css.textos}>
                  <span className={css.cliente}>{o.cliente}</span>
                  <span className={css.detalhe}>
                    {[o.bairro, o.proxima && o.proxima.data === hoje ? `visita ${formatarDataRelativa(o.proxima.data, hoje).toLowerCase()}, ${o.proxima.hora}` : null].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <Icone nome="camera" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Pagina>
  );
}
