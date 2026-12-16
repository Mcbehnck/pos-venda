import type { Data, Hora, Id, Visita } from './tipos';

export const HORA_INICIO = '07:00';
export const HORA_FIM = '19:00';

/** Horários de 30 em 30 min, das 07:00 às 19:00 (25 horários). */
export const HORARIOS: readonly Hora[] = (() => {
  const lista: Hora[] = [];
  for (let m = 7 * 60; m <= 19 * 60; m += 30) {
    lista.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return lista;
})();

export type Periodo = 'Manhã' | 'Tarde' | 'Noite';

export function periodo(hora: Hora): Periodo {
  if (hora < '12:00') return 'Manhã';
  if (hora < '18:00') return 'Tarde';
  return 'Noite';
}

export function horariosPorPeriodo(): { periodo: Periodo; horas: Hora[] }[] {
  const grupos: { periodo: Periodo; horas: Hora[] }[] = [];
  for (const h of HORARIOS) {
    const p = periodo(h);
    const g = grupos[grupos.length - 1];
    if (g && g.periodo === p) g.horas.push(h);
    else grupos.push({ periodo: p, horas: [h] });
  }
  return grupos;
}

/** Horários ocupados do montador no dia, ignorando a visita em edição. */
export function horariosOcupados(visitas: readonly Visita[], montadorId: Id, data: Data, ignorarId?: Id | null): Set<Hora> {
  return new Set(
    visitas.filter((v) => v.montador_id === montadorId && v.data === data && v.id !== ignorarId).map((v) => v.hora),
  );
}

/** Conflito só no mesmo horário exato. */
export function temConflito(
  visitas: readonly Visita[],
  nova: { id?: Id | null; montador_id: Id | null; data: Data; hora: Hora },
): Visita | null {
  if (!nova.montador_id) return null;
  return (
    visitas.find(
      (v) => v.id !== nova.id && v.montador_id === nova.montador_id && v.data === nova.data && v.hora === nova.hora,
    ) ?? null
  );
}

export function primeiroHorarioLivre(ocupados: ReadonlySet<Hora>): Hora | null {
  return HORARIOS.find((h) => !ocupados.has(h)) ?? null;
}

/** Posição do horário na faixa 07h–19h, de 0 a 1. */
export function posicaoNaFaixa(hora: Hora): number {
  const [h, m] = hora.split(':').map(Number);
  const min = h! * 60 + m!;
  return Math.min(1, Math.max(0, (min - 7 * 60) / (12 * 60)));
}

/** Agenda do dia por montador; visitas sem montador vão para o grupo Equipe da loja (chave null). */
export function agendaDoDia(visitas: readonly Visita[], data: Data): Map<Id | null, Visita[]> {
  const mapa = new Map<Id | null, Visita[]>();
  for (const v of visitas.filter((x) => x.data === data).sort((a, b) => a.hora.localeCompare(b.hora))) {
    const chave = v.montador_id;
    mapa.set(chave, [...(mapa.get(chave) ?? []), v]);
  }
  return mapa;
}

/** Ocupação: um item por horário (25), verdadeiro se ocupado. */
export function ocupacao(visitasDoDia: readonly Visita[]): boolean[] {
  const ocupados = new Set(visitasDoDia.map((v) => v.hora));
  return HORARIOS.map((h) => ocupados.has(h));
}
