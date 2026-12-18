import { Link } from 'react-router';
import type { DadosLoja } from '../../dados/consultas/dadosLoja';
import { dataDoCarimbo, formatarDataRelativa } from '../../dominio/datas';
import { NOME_STATUS, ORDEM_STATUS } from '../../dominio/status';
import { ResumoStatus } from '../../interface/ResumoStatus';
import { Icone } from '../../interface/Icone';
import { Miniatura } from '../../interface/Miniatura';
import { iniciais } from '../../dominio/texto';
import { Secao } from '../Pagina';
import css from './hoje.module.css';

type Props = { dados: DadosLoja; hoje: string };

function cliente(dados: DadosLoja, id: string) {
  return dados.cliente.get(dados.obra.get(id)?.cliente_id ?? '')?.nome;
}

function Item({ obra, nome, texto, quando }: { obra: string; nome?: string; texto: string; quando?: string }) {
  return (
    <li>
      <Link className={css.itemResumo} to={`/obras/${obra}`}>
        <span><strong>{nome}</strong>{texto}</span>
        {quando && <span>{quando}</span>}
      </Link>
    </li>
  );
}

function ObraSemAgenda({ dados, id, nome, status }: { dados: DadosLoja; id: string; nome: string; status: string }) {
  const obra = dados.obra.get(id);
  const foto = obra?.capa_foto_id ? dados.fotos.find((f) => f.id === obra.capa_foto_id) : undefined;
  return (
    <li>
      <Link className={css.itemResumo} to={`/obras/${id}`}>
        <span className={css.capaResumo}>
          {foto ? <Miniatura foto={foto} alt="" /> : <span className={css.iniciaisResumo}>{iniciais(nome)}</span>}
        </span>
        <span className={css.textosResumo}><strong>{nome}</strong><span>{status}</span></span>
      </Link>
    </li>
  );
}

export function Acompanhamento({ dados }: { dados: DadosLoja }) {
  const semAgenda = dados.resumos.filter((o) => o.status !== 'concluida' && !o.proxima)
    .sort((a, b) => a.criada_em.localeCompare(b.criada_em));
  return (
    <Secao titulo="Obras sem agendamento" id="sem-agenda" contagem={semAgenda.length}>
      {semAgenda.length ? (
        <ul className={css.resumoLista}>
          {semAgenda.map((o) => <ObraSemAgenda key={o.id} dados={dados} id={o.id} nome={o.cliente} status={NOME_STATUS[o.status]} />)}
        </ul>
      ) : <div className={css.vazio}><Icone nome="marca" tamanho={24} /><strong>Nada a agendar</strong></div>}
    </Secao>
  );
}

export function Atividade({ dados, hoje }: Props) {
  const eventos = [
    ...dados.visitas.filter((v) => v.feita && v.feita_em).map((v) => ({
      id: 'v' + v.id, obra: v.obra_id, data: v.feita_em!, texto: 'Visita concluída',
    })),
    ...dados.pendencias.filter((p) => p.resolvida_em).map((p) => ({
      id: 'p' + p.id, obra: p.obra_id, data: p.resolvida_em!, texto: 'Pendência resolvida',
    })),
    ...dados.fotos.slice(0, 5).map((f) => ({
      id: 'f' + f.id, obra: f.obra_id, data: f.criada_em, texto: 'Foto adicionada',
    })),
  ].sort((a, b) => Date.parse(b.data) - Date.parse(a.data)).slice(0, 5);
  const contagem = Object.fromEntries(ORDEM_STATUS.map((s) => [s, 0])) as Record<typeof ORDEM_STATUS[number], number>;
  for (const o of dados.resumos) contagem[o.status]++;
  return (
    <>
      <Secao titulo="Obras por status" id="status-obras" contagem={dados.resumos.length}>
        <ResumoStatus contagem={contagem} />
        <ul className={css.legenda}>
          {ORDEM_STATUS.filter((s) => contagem[s]).map((s) => (
            <li key={s}><span style={{ background: `var(--status-${s})` }} />{NOME_STATUS[s]}<strong>{contagem[s]}</strong></li>
          ))}
        </ul>
      </Secao>
      {eventos.length > 0 && (
        <Secao titulo="Últimas movimentações" id="movimentacoes">
          <ul className={css.resumoLista}>
            {eventos.map((e) => (
              <Item key={e.id} obra={e.obra} nome={cliente(dados, e.obra)} texto={e.texto}
                quando={formatarDataRelativa(dataDoCarimbo(e.data), hoje)} />
            ))}
          </ul>
        </Secao>
      )}
    </>
  );
}
