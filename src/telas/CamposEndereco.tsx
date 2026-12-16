import { useState } from 'react';
import type { Endereco } from '../dominio/tipos';
import { cepCompleto } from '../dominio/mascaras';
import { buscarCep } from '../dados/cep';
import { Campo } from '../interface/Campo';
import css from './formulario.module.css';

/** Endereço com CEP: o CEP completo preenche rua, bairro e cidade (ViaCEP). */
export function CamposEndereco({ valor, onMudar, erros }: { valor: Endereco; onMudar: (e: Endereco) => void; erros?: Partial<Record<keyof Endereco, string>> }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const mud = (p: Partial<Endereco>) => onMudar({ ...valor, ...p });

  async function mudarCep(cep: string) {
    const novo = { ...valor, cep };
    onMudar(novo);
    setAviso(null);
    if (!cepCompleto(cep)) return;
    setBuscando(true);
    const r = await buscarCep(cep);
    setBuscando(false);
    if (r.ok) onMudar({ ...novo, rua: r.endereco.rua || novo.rua, bairro: r.endereco.bairro || novo.bairro, cidade: r.endereco.cidade || novo.cidade });
    else setAviso(r.motivo === 'sem_conexao' ? 'Sem conexão: preencha o endereço.' : 'CEP não encontrado. Preencha o endereço.');
  }

  return (
    <div className={[css.grupo, css.endereco].join(" ")}>
      <Campo rotulo="CEP" mascara="cep" autoComplete="postal-code" valor={valor.cep} onMudar={mudarCep} dica={buscando ? 'Buscando endereço…' : aviso} className={css.curto} />
      <Campo rotulo="Rua" autoComplete="address-line1" valor={valor.rua} onMudar={(v) => mud({ rua: v })} erro={erros?.rua} />
      <div className={css.lado}>
        <Campo rotulo="Número" inputMode="numeric" valor={valor.numero} onMudar={(v) => mud({ numero: v })} />
        <Campo rotulo="Complemento" valor={valor.complemento} onMudar={(v) => mud({ complemento: v })} />
      </div>
      <Campo rotulo="Bairro" valor={valor.bairro} onMudar={(v) => mud({ bairro: v })} />
      <Campo rotulo="Cidade" autoComplete="address-level2" valor={valor.cidade} onMudar={(v) => mud({ cidade: v })} erro={erros?.cidade} />
    </div>
  );
}

export const ENDERECO_VAZIO: Endereco = { cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '' };
export const enderecoDe = (e: Endereco): Endereco => ({ cep: e.cep, rua: e.rua, numero: e.numero, complemento: e.complemento, bairro: e.bairro, cidade: e.cidade });
