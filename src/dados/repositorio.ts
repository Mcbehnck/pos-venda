import type { Ambiente, Cliente, Endereco, Foto, Id, Montador, Obra, Pendencia, TipoVisita, Usuario, Visita, Loja } from '../dominio/tipos';

export interface Sessao {
  usuario: Usuario;
  loja: Loja;
}

export interface UsuarioDaLoja {
  id: Id;
  nome: string;
  email: string;
  ativo: boolean;
  responsavel: boolean;
}

export interface NovaVisita {
  tipo: TipoVisita;
  data: string;
  hora: string;
  montador_id: Id | null;
  observacao: string;
}

export interface NovoAmbiente {
  id: Id;
  nome: string;
  ordem: number;
  nome_automatico: boolean;
  montador_id: Id | null;
  data_implantacao: string | null;
}

export interface DadosNovaObra {
  cliente: { existenteId: Id } | { novo: Omit<Cliente, 'id' | 'loja_id'> };
  endereco: Endereco;
  data_contrato: string | null;
  data_montagem: string | null;
  observacao: string;
  ambientes: NovoAmbiente[];
  primeiraVisita: NovaVisita | null;
}

export interface ProblemaRegistrado {
  tipo: string;
  ambiente_id: Id;
  descricao: string;
  tipo_texto?: string;
  /** Id reservado antes de gravar, para ligar as fotos. */
  id?: Id;
}

export interface DadosVisitaFeita {
  visitaId: Id;
  problemas: ProblemaRegistrado[];
  proxima: NovaVisita | null;
}

export interface VinculoPendencia {
  pendencia_id: Id;
  etapa: 'abertura' | 'resolucao';
}

export interface FotoParaEnviar {
  arquivo: Blob;
  nome: string;
}

/**
 * Camada de dados única. A interface nunca fala com o servidor: tudo passa por aqui.
 * Implementações: modo de demonstração (dados no aparelho) e Supabase (etapa 4).
 */
export interface Repositorio {
  readonly modo: 'demonstracao' | 'supabase';

  // Acesso e conta
  sessaoAtual(): Promise<Sessao | null>;
  entrar(email: string, senha: string): Promise<Sessao>;
  sair(): Promise<void>;
  enviarLinkNovaSenha(email: string): Promise<void>;
  /** pelo link recebido por e-mail */
  definirNovaSenha(nova: string): Promise<void>;
  alterarNome(nome: string): Promise<void>;
  alterarCorAvatar(cor: number): Promise<void>;
  alterarSenha(atual: string, nova: string): Promise<void>;

  // Usuários da loja (só o responsável; só com internet; indisponível na demonstração)
  usuariosDaLoja?(): Promise<UsuarioDaLoja[]>;
  convidarUsuario?(email: string): Promise<void>;
  alterarAcessoUsuario?(id: Id, ativo: boolean): Promise<void>;
  /** Só para convites que ainda não foram aceitos. */
  cancelarConvite?(id: Id): Promise<void>;

  // Cadastros
  salvarCliente(c: Cliente): Promise<void>;
  excluirCliente(id: Id): Promise<void>;
  salvarMontador(m: Montador): Promise<void>;
  excluirMontador(id: Id): Promise<void>;

  // Obras (gravações compostas são atômicas)
  criarObra(d: DadosNovaObra): Promise<Id>;
  salvarObra(o: Obra): Promise<void>;
  excluirObra(id: Id): Promise<void>;
  salvarAmbientes(obraId: Id, lista: NovoAmbiente[], destinoFotos: Record<Id, Id>): Promise<void>;

  // Visitas e pendências
  agendarVisita(obraId: Id, v: NovaVisita, id?: Id): Promise<Id>;
  excluirVisita(id: Id): Promise<void>;
  registrarVisitaFeita(d: DadosVisitaFeita): Promise<void>;
  novaPendencia(obraId: Id, p: ProblemaRegistrado): Promise<void>;
  resolverPendencia(id: Id, resolucao?: string): Promise<void>;
  reabrirPendencia(id: Id): Promise<void>;
  alterarPendencia(id: Id, c: Pick<Pendencia, 'tipo' | 'tipo_texto' | 'ambiente_id' | 'descricao' | 'resolucao'>): Promise<void>;
  /** Exclui só a pendência; as fotos ligadas são excluídas por quem chama. */
  excluirPendencia(id: Id): Promise<void>;

  // Fotos
  adicionarFotos(obraId: Id, ambienteId: Id, legenda: string, arquivos: FotoParaEnviar[], vinculo?: VinculoPendencia): Promise<void>;
  alterarFoto(f: Pick<Foto, 'id' | 'ambiente_id' | 'legenda'>): Promise<void>;
  excluirFoto(id: Id): Promise<void>;
  urlDaFoto(f: Foto, miniatura: boolean): Promise<string | null>;
  reenviarFoto(filaId: Id): Promise<void>;
  descartarFoto(filaId: Id): Promise<void>;

  // Modo de demonstração
  restaurarExemplo?(): Promise<void>;
  apagarTudo?(): Promise<void>;
}

export type { Ambiente, Pendencia, Visita };
