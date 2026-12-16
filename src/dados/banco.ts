import Dexie, { type Table } from 'dexie';
import type { Ambiente, Cliente, Foto, Montador, Obra, Pendencia, Usuario, Visita, Loja } from '../dominio/tipos';

export type EstadoFila = 'na_fila' | 'comprimindo' | 'enviando' | 'enviada' | 'falhou';

/** Foto na fila persistente: o id da foto é reservado ao entrar na fila. */
export interface ItemFilaFoto {
  id: string;
  obra_id: string;
  ambiente_id: string;
  legenda: string;
  autor_id: string;
  autor_nome: string;
  original: Blob;
  nome_arquivo: string;
  comprimida: Blob | null;
  miniatura: Blob | null;
  tirada_em: string | null;
  estado: EstadoFila;
  progresso: number;
  erro: string | null;
  criada_em: string;
}

/** Arquivo guardado no aparelho (modo de demonstração e cache de miniaturas). */
export interface Arquivo {
  caminho: string;
  blob: Blob;
}

export interface Preferencia {
  chave: string;
  valor: unknown;
}

/** Banco local do aparelho (IndexedDB). As telas leem daqui; as gravações passam pelo repositório. */
export class BancoLocal extends Dexie {
  lojas!: Table<Loja, string>;
  usuarios!: Table<Usuario, string>;
  clientes!: Table<Cliente, string>;
  montadores!: Table<Montador, string>;
  obras!: Table<Obra, string>;
  ambientes!: Table<Ambiente, string>;
  visitas!: Table<Visita, string>;
  pendencias!: Table<Pendencia, string>;
  fotos!: Table<Foto, string>;
  arquivos!: Table<Arquivo, string>;
  filaFotos!: Table<ItemFilaFoto, string>;
  preferencias!: Table<Preferencia, string>;

  constructor(nome: string) {
    super(nome);
    this.version(1).stores({
      lojas: 'id',
      usuarios: 'id, loja_id',
      clientes: 'id, loja_id, nome',
      montadores: 'id, loja_id, nome',
      obras: 'id, loja_id, cliente_id, criada_em',
      ambientes: 'id, obra_id, montador_id',
      visitas: 'id, obra_id, data, montador_id',
      pendencias: 'id, obra_id, ambiente_id, resolvida_em',
      fotos: 'id, obra_id, ambiente_id, criada_em',
      arquivos: 'caminho',
      filaFotos: 'id, obra_id, estado, criada_em',
      preferencias: 'chave',
    });
  }
}

export const banco = new BancoLocal('esquadro-demo');
