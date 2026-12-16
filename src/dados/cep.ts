import { digitos } from '../dominio/mascaras';

export interface EnderecoDoCep {
  rua: string;
  bairro: string;
  cidade: string;
}

export type ResultadoCep = { ok: true; endereco: EnderecoDoCep } | { ok: false; motivo: 'nao_encontrado' | 'sem_conexao' };

/** Consulta o CEP no ViaCEP. */
export async function buscarCep(cep: string): Promise<ResultadoCep> {
  const d = digitos(cep);
  if (d.length !== 8) return { ok: false, motivo: 'nao_encontrado' };
  if (!navigator.onLine) return { ok: false, motivo: 'sem_conexao' };
  try {
    const r = await fetch(`https://viacep.com.br/ws/${d}/json/`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) return { ok: false, motivo: 'nao_encontrado' };
    const j = (await r.json()) as { erro?: boolean | string; logradouro?: string; bairro?: string; localidade?: string };
    if (j.erro) return { ok: false, motivo: 'nao_encontrado' };
    return { ok: true, endereco: { rua: j.logradouro ?? '', bairro: j.bairro ?? '', cidade: j.localidade ?? '' } };
  } catch {
    return { ok: false, motivo: navigator.onLine ? 'nao_encontrado' : 'sem_conexao' };
  }
}
