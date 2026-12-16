import { useEffect, useRef, useState } from 'react';
import { Janela } from './Janela';
import { Botao, BotaoIcone } from './Botao';
import { deData, gradeDoMes, hojeData, inicioSemana, paraData, somarDias, formatarData } from '../dominio/datas';
import css from './calendario.module.css';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const SEMANA = [
  ['D', 'Domingo'],
  ['S', 'Segunda'],
  ['T', 'Terça'],
  ['Q', 'Quarta'],
  ['Q', 'Quinta'],
  ['S', 'Sexta'],
  ['S', 'Sábado'],
] as const;

interface Props {
  titulo: string;
  valor: string | null;
  onEscolher: (d: string | null) => void;
  onFechar: () => void;
  /** semana: escolher a semana inteira (Agenda) */
  modo?: 'dia' | 'semana';
  permitirLimpar?: boolean;
}

/** Calendário próprio (sem seletor nativo). Semana começa no domingo. Setas do teclado navegam. */
export function Calendario({ titulo, valor, onEscolher, onFechar, modo = 'dia', permitirLimpar = true }: Props) {
  const hoje = hojeData();
  const [foco, setFoco] = useState(valor ?? hoje);
  const d = deData(foco);
  const grade = gradeDoMes(d.getFullYear(), d.getMonth());
  const ref = useRef<HTMLDivElement>(null);
  const moveuPorTeclado = useRef(false);
  const semanaEscolhida = valor && modo === 'semana' ? inicioSemana(valor) : null;

  useEffect(() => {
    if (!moveuPorTeclado.current) return;
    moveuPorTeclado.current = false;
    ref.current?.querySelector<HTMLButtonElement>(`[data-dia="${foco}"]`)?.focus();
  }, [foco]);

  const escolher = (dia: string | null) => {
    onEscolher(dia);
    onFechar();
  };
  const mudarMes = (delta: number) => {
    const n = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    setFoco(paraData(n));
  };
  function teclas(e: React.KeyboardEvent) {
    const passos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const p = passos[e.key];
    if (p === undefined) return;
    e.preventDefault();
    moveuPorTeclado.current = true;
    setFoco(somarDias(foco, p));
  }

  return (
    <Janela
      titulo={titulo}
      formato="folha"
      onFechar={onFechar}
      rodape={
        <>
          {permitirLimpar && (
            <Botao variante="fantasma" onClick={() => escolher(null)}>
              Limpar data
            </Botao>
          )}
          <Botao variante="secundario" onClick={() => escolher(hoje)}>
            {modo === 'semana' ? 'Esta semana' : 'Hoje'}
          </Botao>
        </>
      }
    >
      <div className={css.topo}>
        <BotaoIcone icone="voltar" rotulo="Mês anterior" onClick={() => mudarMes(-1)} />
        <p className={css.mes} aria-live="polite">
          {MESES[d.getMonth()]} de {d.getFullYear()}
        </p>
        <BotaoIcone icone="avancar" rotulo="Próximo mês" onClick={() => mudarMes(1)} />
      </div>
      <div ref={ref} role="grid" aria-label={`${MESES[d.getMonth()]} de ${d.getFullYear()}`} className={css.grade} onKeyDown={teclas}>
        <div role="row" className={css.linha}>
          {SEMANA.map(([curto, longo], i) => (
            <span key={i} role="columnheader" className={css.cabecalho}>
              <abbr title={longo} aria-label={longo}>
                {curto}
              </abbr>
            </span>
          ))}
        </div>
        {grade.map((semana) => {
          const naSemana = semanaEscolhida !== null && semana[0] === semanaEscolhida;
          return (
            <div role="row" key={semana[0]} className={[css.linha, naSemana ? css.semanaEscolhida : ''].join(' ')}>
              {semana.map((dia) => {
                const outroMes = deData(dia).getMonth() !== d.getMonth();
                const escolhido = modo === 'dia' ? dia === valor : naSemana;
                return (
                  <span role="gridcell" key={dia} aria-selected={escolhido}>
                    <button
                      type="button"
                      data-dia={dia}
                      tabIndex={dia === foco ? 0 : -1}
                      className={[css.dia, outroMes ? css.outroMes : '', dia === hoje ? css.hoje : '', modo === 'dia' && escolhido ? css.escolhido : ''].join(' ')}
                      aria-label={`${deData(dia).getDate()} de ${MESES[deData(dia).getMonth()]!.toLowerCase()} de ${deData(dia).getFullYear()}${dia === hoje ? ', hoje' : ''}`}
                      aria-current={dia === hoje ? 'date' : undefined}
                      onClick={() => escolher(dia)}
                    >
                      {deData(dia).getDate()}
                    </button>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </Janela>
  );
}
