import { useState, type ReactNode } from 'react';
import { Janela } from './Janela';
import { Botao } from './Botao';
import { mensagemDeErro } from '../dados/erros';
import css from './confirmacao.module.css';

interface Props {
  titulo: string;
  children: ReactNode;
  confirmar: string;
  cancelar?: string;
  perigo?: boolean;
  onConfirmar: () => Promise<void> | void;
  onFechar: () => void;
}

/** Confirmação própria (nunca confirm nativo). Foco inicial em Cancelar. */
export function Confirmacao({ titulo, children, confirmar, cancelar = 'Cancelar', perigo, onConfirmar, onFechar }: Props) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  async function ok() {
    setSalvando(true);
    setErro(null);
    try {
      await onConfirmar();
      onFechar();
    } catch (e) {
      setErro(mensagemDeErro(e));
      setSalvando(false);
    }
  }
  return (
    <Janela
      titulo={titulo}
      formato="alerta"
      onFechar={salvando ? () => undefined : onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar} data-foco-inicial disabled={salvando}>
            {cancelar}
          </Botao>
          <Botao variante={perigo ? 'perigo' : 'principal'} onClick={ok} salvando={salvando}>
            {confirmar}
          </Botao>
        </>
      }
    >
      <div className={css.texto}>{children}</div>
      {erro && (
        <p role="alert" className={css.erro}>
          {erro}
        </p>
      )}
    </Janela>
  );
}
