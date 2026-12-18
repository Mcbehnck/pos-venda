/** Entidades do Topus. Campos conforme o documento de requisitos (fechados). */

export type Id = string;
/** aaaa-mm-dd */
export type Data = string;
/** hh:mm */
export type Hora = string;
/** carimbo ISO 8601 com fuso */
export type Carimbo = string;

export interface Endereco {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
}

export interface Loja {
  id: Id;
  nome: string;
  logo_clara: string | null;
  logo_escura: string | null;
  icone: string | null;
  cor: string;
  ativa: boolean;
  criada_em: Carimbo;
}

export interface Usuario {
  id: Id;
  loja_id: Id;
  nome: string;
  email: string;
  ativo: boolean;
  cor_avatar: number;
  /** Responsável da loja: libera e desativa acessos. */
  responsavel?: boolean;
}

export interface Cliente extends Endereco {
  id: Id;
  loja_id: Id;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
}

export interface Montador extends Endereco {
  id: Id;
  loja_id: Id;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
}

export interface Obra extends Endereco {
  id: Id;
  loja_id: Id;
  cliente_id: Id;
  data_contrato: Data | null;
  data_montagem: Data | null;
  observacao: string;
  criada_em: Carimbo;
  /** mantidos pelo banco */
  total_fotos: number;
  capa_foto_id: Id | null;
}

export interface Ambiente {
  id: Id;
  loja_id: Id;
  obra_id: Id;
  nome: string;
  ordem: number;
  montador_id: Id | null;
  data_implantacao: Data | null;
  /** coluna técnica aprovada: nome gerado pela numeração automática */
  nome_automatico: boolean;
}

export type TipoVisita =
  | 'vistoria_pre'
  | 'entrega_ambientes'
  | 'montagem'
  | 'vistoria_pos'
  | 'entrega_tecnica'
  | 'revisao';

export interface Visita {
  id: Id;
  loja_id: Id;
  obra_id: Id;
  tipo: TipoVisita;
  data: Data;
  hora: Hora;
  montador_id: Id | null;
  observacao: string;
  feita: boolean;
  feita_em: Carimbo | null;
}

/** Código do tipo com a fase como prefixo, ex.: "cliente.piso", "montagem.outro". */
export type TipoPendencia = string;

export interface Pendencia {
  id: Id;
  loja_id: Id;
  obra_id: Id;
  ambiente_id: Id;
  visita_id: Id | null;
  tipo: TipoPendencia;
  descricao: string;
  /** Tipo digitado (usado quando o tipo escolhido é "Outro"). */
  tipo_texto: string;
  aberta_em: Carimbo;
  resolvida_em: Carimbo | null;
  /** Observação feita ao resolver. */
  resolucao: string;
}

export interface Foto {
  id: Id;
  loja_id: Id;
  obra_id: Id;
  ambiente_id: Id;
  legenda: string;
  /** Foto ligada a uma pendência: na abertura ou na resolução. */
  pendencia_id: Id | null;
  etapa_pendencia: 'abertura' | 'resolucao' | null;
  autor_id: Id;
  autor_nome: string;
  tirada_em: Carimbo | null;
  caminho: string;
  caminho_mini: string;
  criada_em: Carimbo;
}
