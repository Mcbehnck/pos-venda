import { Janela } from './Janela';
import { horariosPorPeriodo } from '../dominio/agenda';
import css from './seletorHorario.module.css';

interface Props {
  valor: string | null;
  ocupados: ReadonlySet<string>;
  /** nome do montador, para o aviso dos ocupados */
  montador?: string | null;
  onEscolher: (h: string) => void;
  onFechar: () => void;
}

/** Horários de 07:00 a 19:00 em Manhã, Tarde e Noite; ocupados riscados e desativados. */
export function SeletorHorario({ valor, ocupados, montador, onEscolher, onFechar }: Props) {
  return (
    <Janela titulo="Hora" formato="folha" onFechar={onFechar}>
      {montador && ocupados.size > 0 && <p className={css.nota}>Horários riscados: {montador} já tem visita.</p>}
      {horariosPorPeriodo().map(({ periodo, horas }) => (
        <section key={periodo} className={css.grupo} aria-labelledby={`periodo-${periodo}`}>
          <h3 id={`periodo-${periodo}`} className={css.titulo}>
            {periodo}
          </h3>
          <div className={css.horas}>
            {horas.map((h) => {
              const ocupado = ocupados.has(h);
              return (
                <button
                  key={h}
                  type="button"
                  className={css.hora}
                  aria-pressed={h === valor}
                  aria-disabled={ocupado || undefined}
                  aria-label={ocupado ? `${h}, ocupado` : h}
                  onClick={
                    ocupado
                      ? undefined
                      : () => {
                          onEscolher(h);
                          onFechar();
                        }
                  }
                >
                  <span className={ocupado ? css.riscado : ''}>{h}</span>
                  {ocupado && <span className={css.ocupado}>ocupado</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </Janela>
  );
}
