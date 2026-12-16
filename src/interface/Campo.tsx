import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { mascararCep, mascararCpf, mascararTelefone } from '../dominio/mascaras';
import { Icone, type NomeIcone } from './Icone';
import css from './campo.module.css';

type Mascara = 'cpf' | 'telefone' | 'cep';
const MASCARAS: Record<Mascara, (v: string) => string> = { cpf: mascararCpf, telefone: mascararTelefone, cep: mascararCep };

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  rotulo: string;
  valor: string;
  onMudar: (v: string) => void;
  erro?: string | null;
  dica?: ReactNode;
  mascara?: Mascara;
  multilinha?: boolean;
  /** campo de senha com botão Mostrar/Ocultar */
  senha?: boolean;
  icone?: NomeIcone;
  rotuloOculto?: boolean;
}

export function Campo({ rotulo, valor, onMudar, erro, dica, mascara, multilinha, senha, icone, rotuloOculto, className, type = 'text', ...resto }: Props) {
  const id = useId();
  const [mostrar, setMostrar] = useState(false);
  const descritores = [erro ? `${id}-erro` : '', dica ? `${id}-dica` : ''].filter(Boolean).join(' ') || undefined;
  const mudar = (v: string) => onMudar(mascara ? MASCARAS[mascara](v) : v);
  const comum = {
    id,
    value: valor,
    'aria-invalid': erro ? true : undefined,
    'aria-describedby': descritores,
    className: [css.entrada, icone ? css.comIcone : '', senha ? css.comBotao : ''].join(' '),
  };
  return (
    <div className={[css.campo, className ?? ''].join(' ')}>
      <label htmlFor={id} className={rotuloOculto ? 'so-leitor' : css.rotulo}>
        {rotulo}
      </label>
      <div className={css.envoltorio}>
        {icone && <Icone nome={icone} tamanho={20} className={css.iconeCampo} />}
        {multilinha ? (
          <textarea {...comum} rows={3} onChange={(e) => mudar(e.target.value)} {...(resto as object)} />
        ) : (
          <input
            {...comum}
            type={senha ? (mostrar ? 'text' : 'password') : type}
            inputMode={mascara ? 'numeric' : resto.inputMode}
            onChange={(e) => mudar(e.target.value)}
            {...resto}
          />
        )}
        {senha && (
          <button type="button" className={css.mostrar} aria-pressed={mostrar} onClick={() => setMostrar((m) => !m)}>
            {mostrar ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {dica && (
        <p id={`${id}-dica`} className={css.dica}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className={css.erro}>
          <Icone nome="alerta" tamanho={16} /> {erro}
        </p>
      )}
    </div>
  );
}

interface PropsBotaoCampo {
  rotulo: string;
  /** texto mostrado; vazio mostra o marcador */
  texto: string;
  marcador?: string;
  onAbrir: () => void;
  erro?: string | null;
  icone?: NomeIcone;
  desativado?: boolean;
  motivoDesativado?: string;
}

/** Campo que abre uma janela de escolha (data, hora, montador, ambiente). Nunca um seletor nativo. */
export function CampoBotao({ rotulo, texto, marcador = 'Escolher', onAbrir, erro, icone = 'abaixo', desativado, motivoDesativado }: PropsBotaoCampo) {
  const id = useId();
  return (
    <div className={css.campo}>
      <span id={`${id}-rotulo`} className={css.rotulo}>
        {rotulo}
      </span>
      <button
        type="button"
        className={[css.entrada, css.botaoCampo].join(' ')}
        aria-labelledby={`${id}-rotulo ${id}-valor`}
        aria-describedby={erro ? `${id}-erro` : motivoDesativado ? `${id}-motivo` : undefined}
        aria-invalid={erro ? true : undefined}
        aria-disabled={desativado || undefined}
        onClick={desativado ? undefined : onAbrir}
      >
        <span id={`${id}-valor`} className={texto ? '' : css.marcador}>
          {texto || marcador}
        </span>
        <Icone nome={icone} tamanho={20} />
      </button>
      {desativado && motivoDesativado && (
        <p id={`${id}-motivo`} className={css.dica}>
          {motivoDesativado}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className={css.erro}>
          <Icone nome="alerta" tamanho={16} /> {erro}
        </p>
      )}
    </div>
  );
}
