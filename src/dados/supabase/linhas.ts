/** Regras puras da sincronização com o Supabase: colunas, conversão de linhas, diferenças e erros. */

export const TABELAS_LOJA = ['clientes', 'montadores', 'obras', 'ambientes', 'visitas', 'pendencias', 'fotos'] as const;
export type TabelaLoja = (typeof TABELAS_LOJA)[number];

const ENDERECO = 'cep,rua,numero,complemento,bairro,cidade';
const PESSOA = `id,loja_id,nome,cpf,telefone,email,${ENDERECO}`;

/** Colunas lidas do servidor (as técnicas ficam de fora, menos atualizado_em, usada só para o cursor). */
export const COLUNAS: Record<TabelaLoja | 'lojas' | 'usuarios', string> = {
  lojas: 'id,nome,logo_clara,logo_escura,icone,cor,ativa,criada_em',
  usuarios: 'id,loja_id,nome,email,ativo,cor_avatar,papel',
  clientes: PESSOA,
  montadores: PESSOA,
  obras: `id,loja_id,cliente_id,data_contrato,data_montagem,observacao,criada_em,${ENDERECO},total_fotos,capa_foto_id`,
  ambientes: 'id,loja_id,obra_id,nome,ordem,montador_id,data_implantacao,nome_automatico',
  visitas: 'id,loja_id,obra_id,tipo,data,hora,montador_id,observacao,feita,feita_em',
  pendencias: 'id,loja_id,obra_id,ambiente_id,visita_id,tipo,tipo_texto,descricao,aberta_em,resolvida_em,resolucao',
  fotos: 'id,loja_id,obra_id,ambiente_id,legenda,pendencia_id,etapa_pendencia,autor_id,autor_nome,tirada_em,caminho,caminho_mini,criada_em',
};

/** Campos que só o banco mantém: o app nunca os envia numa alteração. */
export const CAMPOS_DO_BANCO = new Set(['id', 'loja_id', 'criada_em', 'total_fotos', 'capa_foto_id', 'atualizado_em', 'papel']);

const CARIMBOS = ['criada_em', 'feita_em', 'aberta_em', 'resolvida_em', 'tirada_em'];

export type Linha = Record<string, unknown>;

export type Operacao =
  | { tipo: 'inserir'; tabela: TabelaLoja; linha: Linha }
  | { tipo: 'alterar'; tabela: TabelaLoja | 'usuarios'; id: string; campos: Linha }
  | { tipo: 'excluir'; tabela: TabelaLoja; id: string }
  | { tipo: 'rpc'; nome: 'criar_obra' | 'salvar_ambientes' | 'registrar_visita_feita'; args: Linha };

/** Linha do servidor no formato do app: hora hh:mm e carimbos ISO em UTC; colunas técnicas fora. */
export function linhaDoServidor<T>(l: Linha): T {
  const r: Linha = { ...l };
  delete r.atualizado_em;
  delete r.papel;
  if (typeof r.hora === 'string') r.hora = r.hora.slice(0, 5);
  for (const c of CARIMBOS) {
    const v = r[c];
    if (typeof v === 'string') r[c] = new Date(v).toISOString();
  }
  return r as T;
}

/** Só os campos que mudaram (última gravação vence por campo). Campos do banco nunca entram. */
export function diferenca(antes: Linha, depois: Linha): Linha {
  const d: Linha = {};
  for (const [k, v] of Object.entries(depois)) {
    if (CAMPOS_DO_BANCO.has(k)) continue;
    if (antes[k] !== v) d[k] = v;
  }
  return d;
}

/** Leitura incremental com folga: pega de novo os últimos minutos (gravações que terminaram depois). */
export const FOLGA_MS = 2 * 60 * 1000;
export function desdeCursor(cursor: string): string {
  return new Date(new Date(cursor).getTime() - FOLGA_MS).toISOString();
}

export function maiorCarimbo(atual: string | null, linhas: readonly Linha[], campo: string): string | null {
  let m = atual;
  for (const l of linhas) {
    const v = l[campo];
    if (typeof v === 'string' && (m === null || new Date(v).getTime() > new Date(m).getTime())) m = v;
  }
  return m;
}

export interface ErroServidor {
  code?: string;
  message?: string;
  status?: number;
}

/** Falha de rede (tentar de novo depois) ou recusa do servidor (desfazer e avisar). */
export function ehFalhaDeRede(e: ErroServidor | null | undefined, online: boolean): boolean {
  if (!online) return true;
  if (!e) return false;
  if (e.status !== undefined && (e.status === 0 || e.status >= 500 || e.status === 401)) return true;
  return !e.code;
}

/** Mensagem para a pessoa quando o servidor recusa uma alteração feita no aparelho. */
export function mensagemRecusa(e: ErroServidor): string {
  const m = e.message ?? '';
  if (e.code === '23505' && m.includes('visitas_montador_horario')) return 'O montador já tinha visita nesse horário. A visita foi desfeita.';
  if (e.code === '23505' || m.includes('ambientes_nome_unico')) return 'Já existe um ambiente com esse nome nesta obra. A alteração foi desfeita.';
  if (e.code === '23503') return 'O registro mudou em outro aparelho. A alteração foi desfeita.';
  if (e.code === '42501') return 'Sem acesso a esta loja. A alteração foi desfeita.';
  if (e.code === 'P0002') return 'O registro foi excluído em outro aparelho. A alteração foi desfeita.';
  return 'O servidor não aceitou uma alteração. Ela foi desfeita.';
}
