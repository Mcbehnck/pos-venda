import type { Endereco } from './tipos';

export const digitos = (v: string): string => v.replace(/\D/g, '');

/** 000.000.000-00 (aplica enquanto digita). */
export function mascararCpf(v: string): string {
  const d = digitos(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

/** (00) 00000-0000 ou (00) 0000-0000. */
export function mascararTelefone(v: string): string {
  const d = digitos(v).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

/** 00000-000. */
export function mascararCep(v: string): string {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export const cpfCompleto = (v: string) => digitos(v).length === 11;
export const telefoneCompleto = (v: string) => [10, 11].includes(digitos(v).length);
export const cepCompleto = (v: string) => digitos(v).length === 8;

export function linkWhatsapp(telefone: string): string | null {
  const d = digitos(telefone);
  return telefoneCompleto(d) ? `https://wa.me/55${d}` : null;
}

export function linkLigacao(telefone: string): string | null {
  const d = digitos(telefone);
  return telefoneCompleto(d) ? `tel:+55${d}` : null;
}

/** Endereço em uma linha: "Rua X, 12, ap. 3 · Bairro · Cidade". Partes vazias somem. */
export function enderecoEmLinha(e: Endereco): string {
  const ruaNumero = [e.rua, e.numero, e.complemento].map((s) => s.trim()).filter(Boolean).join(', ');
  return [ruaNumero, e.bairro.trim(), e.cidade.trim()].filter(Boolean).join(' · ');
}

/** Link do mapa: rua, número, bairro, cidade e CEP (decisão do dono: CEP no lugar do estado). */
export function linkMapa(e: Endereco): string | null {
  const partes = [[e.rua, e.numero].map((s) => s.trim()).filter(Boolean).join(', '), e.bairro, e.cidade, mascararCep(e.cep)]
    .map((s) => s.trim())
    .filter(Boolean);
  if (partes.length === 0) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(partes.join(', '))}`;
}
