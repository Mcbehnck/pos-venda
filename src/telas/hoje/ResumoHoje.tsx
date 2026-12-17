import { Link } from 'react-router';
import type { DadosLoja } from '../../dados/consultas/dadosLoja';
import { dataDoCarimbo, diasDaSemana, diferencaDias, formatarData, formatarDataRelativa, nomeDoDia } from '../../dominio/datas';
import { nomeDoTipo } from '../../dominio/pendencias';
import { NOME_STATUS, ORDEM_STATUS } from '../../dominio/status';
import type { Pendencia } from '../../dominio/tipos';
import { ResumoStatus } from '../../interface/ResumoStatus';
import { Icone } from '../../interface/Icone';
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

export function Acompanhamento({ dados, abertas, hoje }: Props & { abertas: Pendencia[] }) {
  const semAgenda = dados.resumos.filter((o) => o.status !== 'concluida' && !o.proxima)
    .sort((a, b) => a.criada_em.localeCompare(b.criada_em));
  const antigas = abertas.slice(-3).reverse();
  return (
    <>
      <Secao titulo="Obras sem agendamento" id="sem-agenda" contagem={semAgenda.length}>
        {semAgenda.length ? (
          <ul className={css.resumoLista}>
            {semAgenda.map((o) => <Item key={o.id} obra={o.id} nome={o.cliente} texto={NOME_STATUS[o.status]} />)}
          </ul>
        ) : <div className={css.vazio}><Icone nome="marca" tamanho={24} /><strong>Nada a agendar</strong></div>}
      </Secao>
      {antigas.length > 0 && (
        <Secao titulo="Pendências mais antigas" id="antigas">
          <ul className={css.resumoLista}>
            {antigas.map((p) => {
              const dias = diferencaDias(dataDoCarimbo(p.aberta_em), hoje);
              return <Item key={p.id} obra={p.obra_id} nome={cliente(dados, p.obra_id)} texto={nomeDoTipo(p.tipo)}
                quando={dias <= 0 ? 'Hoje' : dias === 1 ? '1 dia' : `${dias} dias`} />;
            })}
          </ul>
        </Secao>
      )}
    </>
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

function disponibilidade(livres: number, total: number) {
  if (livres === total) return 'Equipe livre';
  if (!livres) return 'Equipe ocupada';
  return livres === 1 ? '1 disponível' : `${livres} disponíveis`;
}

export function AgendaSemana({ dados, hoje }: Props) {
  const equipe = dados.montadores;
  return (
    <Secao titulo="Agenda da semana" id="semana">
      {equipe.length > 0 && <p className={css.nota}>Disponíveis são os montadores sem visitas no dia.</p>}
      <ul className={css.dias}>
        {diasDaSemana(hoje).slice(1).map((dia) => {
          const visitas = dados.visitas.filter((v) => v.data === dia);
          const ocupados = new Set(visitas.map((v) => v.montador_id));
          const livres = equipe.filter((m) => !ocupados.has(m.id)).length;
          return (
            <li key={dia} aria-current={dia === hoje ? 'date' : undefined}>
              <span>{nomeDoDia(dia).slice(0, 3)} · {formatarData(dia).slice(0, 5)}</span>
              <strong>{visitas.length} {visitas.length === 1 ? 'visita' : 'visitas'}</strong>
              {equipe.length > 0 && <span>{disponibilidade(livres, equipe.length)}</span>}
            </li>
          );
        })}
      </ul>
    </Secao>
  );
}
