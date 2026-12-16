import type { Data, Hora } from './tipos';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

/** Nome do dia por extenso, sem "-feira": "Terça". */
export const nomeDoDia = (data: Data) => DIAS[deData(data).getDay()]!;
const p2 = (n: number) => String(n).padStart(2, '0');

/** Data local de um Date, aaaa-mm-dd. */
export function paraData(d: Date): Data {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}

/** Date local (meia-noite) de uma Data. */
export function deData(data: Data): Date {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(a!, m! - 1, d!);
}

export function hojeData(agora: Date = new Date()): Data {
  return paraData(agora);
}

export function somarDias(data: Data, dias: number): Data {
  const d = deData(data);
  d.setDate(d.getDate() + dias);
  return paraData(d);
}

/** Soma meses mantendo o dia; se o mês não tem o dia, usa o último dia do mês. */
export function somarMeses(data: Data, meses: number): Data {
  const [a, m, d] = data.split('-').map(Number);
  const alvo = new Date(a!, m! - 1 + meses, 1);
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(d!, ultimo));
  return paraData(alvo);
}

export function diferencaDias(de: Data, ate: Data): number {
  return Math.round((deData(ate).getTime() - deData(de).getTime()) / 86_400_000);
}

/** dd/mm/aaaa */
export function formatarData(data: Data | null): string {
  if (!data) return '';
  const [a, m, d] = data.split('-');
  return `${d}/${m}/${a}`;
}

/** "Hoje", "Amanhã", "Ontem" ou "Segunda, 14/12". */
export function formatarDataRelativa(data: Data, hoje: Data): string {
  const dif = diferencaDias(hoje, data);
  if (dif === 0) return 'Hoje';
  if (dif === 1) return 'Amanhã';
  if (dif === -1) return 'Ontem';
  const d = deData(data);
  return `${DIAS[d.getDay()]}, ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
}

export function formatarDataHoraRelativa(data: Data, hora: Hora, hoje: Data): string {
  return `${formatarDataRelativa(data, hoje)}, ${hora}`;
}

/** Domingo da semana da data (semana começa no domingo). */
export function inicioSemana(data: Data): Data {
  const d = deData(data);
  return somarDias(data, -d.getDay());
}

export function diasDaSemana(data: Data): Data[] {
  const ini = inicioSemana(data);
  return Array.from({ length: 7 }, (_, i) => somarDias(ini, i));
}

/** Semanas (domingo a sábado) que cobrem o mês, para o calendário. */
export function gradeDoMes(ano: number, mes0: number): Data[][] {
  const primeiro = paraData(new Date(ano, mes0, 1));
  let cursor = inicioSemana(primeiro);
  const semanas: Data[][] = [];
  do {
    semanas.push(Array.from({ length: 7 }, (_, i) => somarDias(cursor, i)));
    cursor = somarDias(cursor, 7);
  } while (deData(cursor).getMonth() === mes0);
  return semanas;
}

/** Data local de um carimbo ISO. */
export function dataDoCarimbo(carimbo: string): Data {
  return paraData(new Date(carimbo));
}

export function compararDataHora(a: { data: Data; hora: Hora }, b: { data: Data; hora: Hora }): number {
  return a.data === b.data ? a.hora.localeCompare(b.hora) : a.data.localeCompare(b.data);
}

/** "Terça, 15/12" */
export function formatarDiaCurto(data: Data): string {
  const d = deData(data);
  return `${DIAS[d.getDay()]}, ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
}
