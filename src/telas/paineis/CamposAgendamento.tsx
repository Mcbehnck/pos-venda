import { useState } from 'react';
import type { Id, TipoVisita, Visita, Montador } from '../../dominio/tipos';
import { ETAPAS, etapa, levaMontador, TOTAL_ETAPAS } from '../../dominio/etapas';
import { horariosOcupados, temConflito } from '../../dominio/agenda';
import { formatarData } from '../../dominio/datas';
import { CampoBotao } from '../../interface/Campo';
import { Calendario } from '../../interface/Calendario';
import { SeletorHorario } from '../../interface/SeletorHorario';
import { Escolha } from '../../interface/Escolha';
import { Icone } from '../../interface/Icone';
import css from './paineis.module.css';

export interface ValorAgendamento {
  tipo: TipoVisita;
  data: string | null;
  hora: string | null;
  montador_id: Id | null;
}

interface Props {
  valor: ValorAgendamento;
  onMudar: (v: ValorAgendamento) => void;
  visitas: readonly Visita[];
  montadores: readonly Montador[];
  ignorarId?: Id | null;
  /** tipo sugerido, marcado na lista */
  sugerido?: TipoVisita;
  tipoFixo?: boolean;
  erros?: { data?: string | null; hora?: string | null };
}

export const rotuloTipo = (t: TipoVisita) => `Etapa ${etapa(t).numero} de ${TOTAL_ETAPAS} · ${etapa(t).nome}`;

/** Conflito de horário do montador, com a mensagem oficial. */
export function mensagemConflito(v: ValorAgendamento, visitas: readonly Visita[], montadores: readonly Montador[], ignorarId?: Id | null): string | null {
  if (!v.data || !v.hora || !levaMontador(v.tipo)) return null;
  const c = temConflito(visitas, { id: ignorarId, montador_id: v.montador_id, data: v.data, hora: v.hora });
  if (!c) return null;
  const nome = montadores.find((m) => m.id === v.montador_id)?.nome ?? 'O montador';
  return `${nome} já tem visita às ${v.hora} neste dia. Escolha outro horário.`;
}

/** Tipo, data, hora e montador (só na montagem), com a agenda do dia do montador. */
export function CamposAgendamento({ valor, onMudar, visitas, montadores, ignorarId, sugerido, tipoFixo, erros }: Props) {
  const [aberto, setAberto] = useState<'tipo' | 'data' | 'hora' | 'montador' | null>(null);
  const mud = (p: Partial<ValorAgendamento>) => onMudar({ ...valor, ...p });
  const comMontador = levaMontador(valor.tipo);
  const montador = montadores.find((m) => m.id === valor.montador_id) ?? null;
  const ocupados = comMontador && valor.montador_id && valor.data ? horariosOcupados(visitas, valor.montador_id, valor.data, ignorarId) : new Set<string>();
  const doDia =
    comMontador && valor.montador_id && valor.data
      ? visitas.filter((v) => v.montador_id === valor.montador_id && v.data === valor.data && v.id !== ignorarId).sort((a, b) => a.hora.localeCompare(b.hora))
      : [];
  const conflito = mensagemConflito(valor, visitas, montadores, ignorarId);

  return (
    <div className={css.campos}>
      <CampoBotao
        rotulo="Tipo"
        texto={rotuloTipo(valor.tipo)}
        onAbrir={() => setAberto('tipo')}
        desativado={tipoFixo}
      />
      <div className={css.lado}>
        <CampoBotao rotulo="Data" texto={formatarData(valor.data)} marcador="Escolher data" icone="calendario" onAbrir={() => setAberto('data')} erro={erros?.data} />
        <CampoBotao rotulo="Hora" texto={valor.hora ?? ''} marcador="Escolher hora" icone="relogio" onAbrir={() => setAberto('hora')} erro={erros?.hora} />
      </div>
      {comMontador && (
        <CampoBotao rotulo="Montador" texto={montador?.nome ?? ''} marcador="Sem montador" onAbrir={() => setAberto('montador')} />
      )}
      {comMontador && montador && valor.data && (
        <div className={css.agendaDia}>
          <p className={css.agendaTitulo}>
            Agenda de {montador.nome} em {formatarData(valor.data)}
          </p>
          {doDia.length === 0 ? (
            <p className={css.livre}>
              <Icone nome="feito" tamanho={18} /> Livre
            </p>
          ) : (
            <ul>
              {doDia.map((v) => (
                <li key={v.id} className={css.agendaItem}>
                  Ocupado às {v.hora}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {conflito && (
        <p role="alert" className={css.conflito}>
          <Icone nome="alerta" tamanho={18} /> {conflito}
        </p>
      )}

      {aberto === 'tipo' && (
        <Escolha
          titulo="Tipo de visita"
          busca={false}
          opcoes={ETAPAS.map((e) => ({ valor: e.tipo, rotulo: `Etapa ${e.numero} de ${TOTAL_ETAPAS} · ${e.nome}`, detalhe: e.tipo === sugerido ? 'Sugerido' : undefined }))}
          valor={valor.tipo}
          onEscolher={(t) => t && mud({ tipo: t, montador_id: levaMontador(t) ? valor.montador_id : null })}
          onFechar={() => setAberto(null)}
        />
      )}
      {aberto === 'data' && <Calendario titulo="Data da visita" valor={valor.data} permitirLimpar={false} onEscolher={(d) => mud({ data: d })} onFechar={() => setAberto(null)} />}
      {aberto === 'hora' && <SeletorHorario valor={valor.hora} ocupados={ocupados} montador={montador?.nome} onEscolher={(h) => mud({ hora: h })} onFechar={() => setAberto(null)} />}
      {aberto === 'montador' && (
        <Escolha
          titulo="Montador"
          opcoes={montadores.map((m) => ({ valor: m.id, rotulo: m.nome }))}
          valor={valor.montador_id}
          opcaoVazia="Sem montador"
          vazio="Nenhum montador cadastrado."
          onEscolher={(id) => mud({ montador_id: id })}
          onFechar={() => setAberto(null)}
        />
      )}
    </div>
  );
}
