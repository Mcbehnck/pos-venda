import type { Ambiente, Cliente, Foto, Montador, Obra, Pendencia, Visita, Loja, Usuario, TipoVisita } from '../../dominio/tipos';
import { hojeData, somarDias, somarMeses } from '../../dominio/datas';
import { renumerar } from '../../dominio/ambientes';

/** Dados de exemplo do modo de demonstração (fictícios). Datas relativas a hoje. */
export const LOJA_ID = 'loja-demo';

export interface DadosExemplo {
  loja: Loja;
  usuario: Usuario;
  clientes: Cliente[];
  montadores: Montador[];
  obras: Obra[];
  ambientes: Ambiente[];
  visitas: Visita[];
  pendencias: Pendencia[];
  /** fotos a gerar: registro + rótulo para desenhar */
  fotos: { foto: Foto; rotulo: string; tom: number }[];
}

const end = (rua: string, numero: string, bairro: string, cidade = 'Santa Maria', cep = '97010000', complemento = '') => ({
  cep, rua, numero, complemento, bairro, cidade,
});

export function gerarExemplo(agora: Date = new Date()): DadosExemplo {
  const hoje = hojeData(agora);
  const d = (n: number) => somarDias(hoje, n);
  const carimbo = (data: string, hora = '10:00') => new Date(`${data}T${hora}:00`).toISOString();
  let seq = 0;
  const id = (p: string) => `${p}-${++seq}`;

  const loja: Loja = { id: LOJA_ID, nome: 'Loja de demonstração', logo_clara: null, logo_escura: null, icone: null, cor: '#1B2A4A', ativa: true, criada_em: carimbo(d(-120)) };
  const usuario: Usuario = { id: 'usuario-demo', loja_id: LOJA_ID, nome: '', email: 'demo@exemplo.com', ativo: true, cor_avatar: 0 };

  const mont = (nome: string, telefone: string, bairro: string): Montador => ({
    id: id('m'), loja_id: LOJA_ID, nome, cpf: '', telefone, email: '', ...end('Rua das Oficinas', String(100 + seq), bairro),
  });
  const montadores = [
    mont('Carlos Pereira', '55991230001', 'Camobi'),
    mont('Diego Martins', '55991230002', 'Centro'),
    mont('Fábio Rocha', '55991230003', 'Nossa Senhora de Lourdes'),
    mont('Gustavo Lima', '55991230004', 'Patronato'),
    mont('Leandro Neves', '55991230005', 'Bela Vista'),
    mont('Rodrigo Lima', '55991230006', 'Itararé'),
  ];
  const [carlos, diego, fabio, gustavo] = montadores as [Montador, Montador, Montador, Montador];

  const cli = (nome: string, cpf: string, telefone: string, e: ReturnType<typeof end>): Cliente => ({
    id: id('c'), loja_id: LOJA_ID, nome, cpf, telefone, email: '', ...e,
  });
  const clientes = [
    cli('Ana Souza', '01234567890', '55999870001', end('Rua das Acácias', '1240', 'Centro', 'Santa Maria', '97010000', 'ap. 302')),
    cli('Bruno Teixeira', '12345678901', '55999870002', end('Avenida Presidente Vargas', '512', 'Centro')),
    cli('Clara Mendes', '23456789012', '55999870003', end('Rua Tuiuti', '88', 'Centro')),
    cli('Eduardo Nunes', '34567890123', '55999870004', end('Rua Venâncio Aires', '2035', 'Nossa Senhora de Fátima')),
    cli('Fernanda Alves', '45678901234', '55999870005', end('Rua Appel', '410', 'Bela Vista', 'Santa Maria', '97050000')),
    cli('Gabriel Costa', '56789012345', '55999870006', end('Rua Professor Braga', '77', 'Camobi', 'Santa Maria', '97105000')),
    cli('Helena Ribeiro', '67890123456', '55999870007', end('Rua dos Andradas', '1500', 'Centro')),
    cli('Igor Santos', '78901234567', '55999870008', end('Rua Silva Jardim', '3001', 'Nossa Senhora do Rosário')),
    cli('Júlia Prado', '89012345678', '55999870009', end('Rua Duque de Caxias', '640', 'Centro')),
    cli('Lucas Ferreira', '90123456789', '55999870010', end('Rua Pinheiro Machado', '2210', 'Itararé')),
    cli('Marina Oliveira', '01987654321', '55999870011', end('Estrada do Perau', '45', 'Centro', 'Itaara', '97185000')),
    cli('Paulo Reis', '12987654321', '55999870012', end('Rua Floriano Peixoto', '980', 'Centro')),
    cli('Rita Gomes', '23987654321', '55999870013', end('Rua Barão do Triunfo', '1120', 'Centro')),
  ];

  const obras: Obra[] = [];
  const ambientes: Ambiente[] = [];
  const visitas: Visita[] = [];
  const pendencias: Pendencia[] = [];
  const fotos: DadosExemplo['fotos'] = [];

  interface PlanoObra {
    cliente: Cliente;
    contrato: number;
    montagem: number | null;
    ambientes: [string, Montador | null, number | null][];
    visitas: [TipoVisita, number, string, Montador | null, boolean][];
    pendencias?: [string, number, string, number, number | null][];
    fotos?: number;
  }

  const criar = (p: PlanoObra) => {
    const obraId = id('o');
    const { id: _c, loja_id: _l, nome: _n, cpf: _cpf, telefone: _t, email: _e, ...endereco } = p.cliente;
    obras.push({
      id: obraId, loja_id: LOJA_ID, cliente_id: p.cliente.id, data_contrato: d(p.contrato),
      data_montagem: p.montagem === null ? null : d(p.montagem), observacao: '', criada_em: carimbo(d(p.contrato)),
      total_fotos: 0, capa_foto_id: null, ...endereco,
    });
    const ambs = renumerar(
      p.ambientes.map(([nome, m, impl], i): Ambiente => ({
        id: id('a'), loja_id: LOJA_ID, obra_id: obraId, nome, ordem: i, montador_id: m?.id ?? null,
        data_implantacao: impl === null ? null : d(impl), nome_automatico: true,
      })),
    );
    ambientes.push(...ambs);
    for (const [tipo, dia, hora, m, feita] of p.visitas) {
      visitas.push({
        id: id('v'), loja_id: LOJA_ID, obra_id: obraId, tipo, data: d(dia), hora, montador_id: tipo === 'montagem' ? m?.id ?? null : null,
        observacao: '', feita, feita_em: feita ? carimbo(d(dia), hora === '19:00' ? '19:00' : '18:00') : null,
      });
    }
    for (const [tipo, iAmb, descricao, aberta, resolvida] of p.pendencias ?? []) {
      pendencias.push({
        id: id('p'), loja_id: LOJA_ID, obra_id: obraId, ambiente_id: ambs[iAmb]!.id, visita_id: null, tipo, descricao,
        aberta_em: carimbo(d(aberta), '18:30'), resolvida_em: resolvida === null ? null : carimbo(d(resolvida), '11:00'),
      });
    }
    const qtd = p.fotos ?? 0;
    for (let i = 0; i < qtd; i++) {
      const a = ambs[i % ambs.length]!;
      const fid = id('f');
      const dia = d(-(i % 9));
      fotos.push({
        rotulo: a.nome,
        tom: (seq * 37) % 360,
        foto: {
          id: fid, loja_id: LOJA_ID, obra_id: obraId, ambiente_id: a.id, legenda: i % 3 === 0 ? 'Vista geral' : '',
          autor_id: 'usuario-demo', autor_nome: 'Equipe de demonstração', tirada_em: carimbo(dia, '09:15'),
          caminho: `lojas/${LOJA_ID}/obras/${obraId}/${fid}.jpg`, caminho_mini: `lojas/${LOJA_ID}/obras/${obraId}/${fid}_mini.jpg`,
          criada_em: carimbo(dia, `1${i % 9}:00`),
        },
      });
    }
  };

  const [ana, bruno, clara, eduardo, fernanda, gabriel, helena, igor, julia, lucas, marina, paulo, rita] = clientes as [
    Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente, Cliente,
  ];

  // Em montagem: montagem de hoje com Carlos às 08:00 e outra do mesmo montador às 14:00 (outra obra)
  criar({ cliente: ana, contrato: -60, montagem: 0, fotos: 14,
    ambientes: [['Cozinha', carlos, -45], ['Sala', diego, -45], ['Sala', diego, -45], ['Lavanderia', carlos, -45]],
    visitas: [['vistoria_pre', -20, '09:00', null, true], ['entrega_ambientes', -6, '10:00', null, true],
      ['montagem', -1, '08:00', diego, true], ['montagem', 0, '08:00', carlos, false]] });
  // Liberada: montagem hoje 14:00 com Carlos
  criar({ cliente: bruno, contrato: -50, montagem: 0, fotos: 6,
    ambientes: [['Cozinha', carlos, -35], ['Área gourmet', carlos, -35]],
    visitas: [['vistoria_pre', -15, '14:00', null, true], ['entrega_ambientes', -3, '09:30', null, true], ['montagem', 0, '14:00', carlos, false]] });
  // Aguardando vistoria: vistoria pré amanhã
  criar({ cliente: clara, contrato: -5, montagem: 25, ambientes: [['Quarto', fabio, null], ['Closet', fabio, null]],
    visitas: [['vistoria_pre', 1, '10:00', null, false]] });
  // Em produção: implantação passada, nenhuma visita feita
  criar({ cliente: eduardo, contrato: -30, montagem: 20, ambientes: [['Cozinha', gustavo, -10], ['Banheiro', gustavo, 5]],
    visitas: [['vistoria_pre', 6, '08:30', null, false]] });
  // Obra com pendência (cliente): vistoria pré feita com ponto elétrico aberto
  criar({ cliente: fernanda, contrato: -40, montagem: 10, fotos: 4, ambientes: [['Sala', fabio, -25], ['Escritório', fabio, -25]],
    visitas: [['vistoria_pre', -4, '15:00', null, true], ['entrega_ambientes', 3, '09:00', null, false]],
    pendencias: [['cliente.eletrico', 0, 'Tomada fora da posição do projeto', -4, null]] });
  // Obra com pendência (montagem): montagem feita, peça avariada
  criar({ cliente: gabriel, contrato: -70, montagem: -8, fotos: 8, ambientes: [['Cozinha', diego, -55], ['Lavabo', diego, -55]],
    visitas: [['vistoria_pre', -40, '09:00', null, true], ['entrega_ambientes', -15, '09:00', null, true],
      ['montagem', -8, '08:00', diego, true], ['vistoria_pos', 2, '16:00', null, false]],
    pendencias: [['montagem.avariada', 0, 'Porta do aéreo riscada', -8, null]] });
  // Assistência: entrega técnica feita, problema depois da entrega
  criar({ cliente: helena, contrato: -150, montagem: -60, fotos: 10, ambientes: [['Suíte', gustavo, -120], ['Closet', gustavo, -120], ['Banheiro', gustavo, -120]],
    visitas: [['vistoria_pre', -110, '09:00', null, true], ['entrega_ambientes', -70, '09:00', null, true], ['montagem', -60, '08:00', gustavo, true],
      ['vistoria_pos', -55, '10:00', null, true], ['entrega_tecnica', -50, '14:00', null, true], ['revisao', 100, '08:00', null, false]],
    pendencias: [['montagem.ajuste', 0, 'Porta do roupeiro desalinhada', -3, null]] });
  // Concluída: revisão programada daqui a ~4 meses
  criar({ cliente: igor, contrato: -120, montagem: -40, fotos: 9, ambientes: [['Cozinha', carlos, -90], ['Sala', carlos, -90]],
    visitas: [['vistoria_pre', -90, '09:00', null, true], ['entrega_ambientes', -45, '09:00', null, true], ['montagem', -40, '08:00', carlos, true],
      ['vistoria_pos', -35, '10:00', null, true], ['entrega_tecnica', -30, '15:00', null, true], ['revisao', somarDiasAte(hoje, somarMeses(d(-30), 5)), '08:00', null, false]],
    pendencias: [['montagem.faltando', 1, 'Puxador faltando', -40, -33]] });
  // Entrega técnica hoje (vistoria pós feita) — Em montagem
  criar({ cliente: julia, contrato: -90, montagem: -12, fotos: 7, ambientes: [['Cozinha', fabio, -70], ['Varanda', fabio, -70]],
    visitas: [['vistoria_pre', -60, '09:00', null, true], ['entrega_ambientes', -20, '09:00', null, true], ['montagem', -12, '08:00', fabio, true],
      ['vistoria_pos', -5, '10:00', null, true], ['entrega_tecnica', 0, '15:00', null, false]] });
  // Visita atrasada (vistoria pós de ontem) — Em montagem
  criar({ cliente: lucas, contrato: -80, montagem: -10, fotos: 5, ambientes: [['Quarto', gustavo, -60], ['Quarto', gustavo, -60]],
    visitas: [['vistoria_pre', -50, '09:00', null, true], ['entrega_ambientes', -18, '09:00', null, true], ['montagem', -10, '08:00', gustavo, true],
      ['vistoria_pos', -1, '14:00', null, false]] });
  // Outra cidade, liberada, montagem em 5 dias com Diego
  criar({ cliente: marina, contrato: -35, montagem: 5, ambientes: [['Cozinha', diego, -20]],
    visitas: [['vistoria_pre', -10, '09:00', null, true], ['montagem', 5, '08:00', diego, false]] });
  // Vistoria pré hoje (Equipe da loja)
  criar({ cliente: paulo, contrato: -8, montagem: 30, ambientes: [['Sala', null, null], ['Sala', null, null]],
    visitas: [['vistoria_pre', 0, '10:30', null, false]] });
  // Entrega dos ambientes amanhã
  criar({ cliente: rita, contrato: -25, montagem: 8, fotos: 3, ambientes: [['Cozinha', fabio, -15], ['Lavanderia', fabio, -15]],
    visitas: [['vistoria_pre', -7, '11:00', null, true], ['entrega_ambientes', 1, '13:30', null, false]] });

  // As 13 obras acima cobrem casos específicos. As demais dão volume às listas.
  const nomes = [
    'Alice', 'Bárbara', 'Caio', 'Daniel', 'Elisa', 'Felipe', 'Giovana', 'Henrique', 'Isabela', 'João',
    'Karina', 'Leonardo', 'Márcia', 'Natália', 'Otávio', 'Patrícia', 'Rafael', 'Sofia', 'Tiago', 'Vanessa',
    'André', 'Bianca', 'César', 'Débora', 'Enzo', 'Flávia', 'Guilherme', 'Heloísa', 'Ivone', 'José',
    'Luana', 'Miguel', 'Nádia', 'Pedro', 'Renata', 'Samuel', 'Maria Eduarda',
  ];
  const sobrenomes = ['Pires', 'Machado', 'Silveira', 'Freitas', 'Cardoso', 'Antunes', 'Lopes', 'Ramos'];
  const ruas = ['Rua das Hortênsias', 'Rua das Palmeiras', 'Avenida das Araucárias', 'Rua dos Ipês'];
  const bairros = ['Camobi', 'Centro', 'Bela Vista', 'Patronato', 'Itararé'];
  const plantas = [
    ['Cozinha', 'Sala', 'Suíte', 'Lavanderia'],
    ['Cozinha', 'Área gourmet', 'Lavabo', 'Varanda'],
    ['Quarto', 'Closet', 'Banheiro', 'Escritório'],
  ];

  nomes.forEach((nome, i) => {
    const extenso = i === nomes.length - 1;
    const endereco = end(
      extenso ? 'Avenida Professora Maria das Dores de Albuquerque' : ruas[i % ruas.length]!,
      String(215 + i * 37), bairros[i % bairros.length]!, 'Santa Maria', '97010000',
      extenso ? 'Condomínio Residencial Jardim das Acácias, bloco 12, apartamento 1504' : '',
    );
    const cliente = cli(extenso ? nome + ' de Almeida Vasconcelos e Albuquerque' : nome + ' ' + sobrenomes[i % sobrenomes.length]!,
      '', String(55999870014 + i), endereco);
    clientes.push(cliente);
    const m = montadores[i % montadores.length]!;
    const ambientesObra = [...plantas[i % plantas.length]!];
    if (i < 4) ambientesObra.push('Quarto');
    const plano: PlanoObra = {
      cliente, contrato: -90 - i, montagem: null,
      ambientes: ambientesObra.map((tipo) => [tipo, m, i < 6 ? null : -65]),
      visitas: [], fotos: i < 15 ? 0 : i < 17 ? 7 : 6,
    };
    if (i < 15) {
      // Seis aguardam vistoria e nove já têm implantação em produção.
      if (i < 3) plano.visitas.push(['vistoria_pre', [-2, 1, 4][i]!, '16:30', null, false]);
    } else if (i < 18) {
      const dia = -2 - (i - 15) * 5;
      plano.visitas.push(['vistoria_pre', dia, '11:00', null, true]);
      plano.pendencias = [['cliente.eletrico', 0, 'Reposicionar tomada conforme projeto', dia, null]];
    } else if (i < 21) {
      plano.montagem = i - 18;
      plano.visitas.push(['vistoria_pre', -25 - i, '10:00', null, true], ['montagem', plano.montagem, '11:30', m, false]);
    } else {
      const dia = i < 26 ? 20 - i : -i;
      plano.montagem = dia;
      plano.visitas.push(['entrega_ambientes', dia - 4, '09:30', null, true], ['montagem', dia, '10:00', m, true]);
      if (i < 26) {
        if (i < 23) {
          plano.ambientes[1]![1] = carlos;
          plano.visitas.push(['montagem', 0, i === 21 ? '10:00' : '16:30', carlos, false]);
        } else if (i < 25) plano.pendencias = [['montagem.ajuste', 0, 'Regular dobradiças', dia, -1]];
      } else {
        // Onze entregas técnicas, quatro com assistência posterior.
        plano.visitas.unshift(['vistoria_pre', dia - 14, '13:00', null, true]);
        plano.visitas.push(['vistoria_pos', dia + 3, '15:00', null, true], ['entrega_tecnica', dia + 7, '16:00', null, true]);
        plano.pendencias = [
          ['montagem.faltando', 1, 'Instalar puxador', dia, dia + 2],
          ['montagem.acabamento', 2, 'Revisar acabamento lateral', dia + 3, dia + 5],
        ];
        if (i < 30) plano.pendencias.push(['montagem.ajuste', 0, 'Ajustar alinhamento das portas', 25 - i, null]);
      }
    }
    criar(plano);
  });

  // total de fotos e capa (no banco real: gatilho)
  for (const o of obras) {
    const fs = fotos.filter((f) => f.foto.obra_id === o.id).map((f) => f.foto).sort((a, b) => b.criada_em.localeCompare(a.criada_em));
    o.total_fotos = fs.length;
    o.capa_foto_id = fs[0]?.id ?? null;
  }

  return { loja, usuario, clientes, montadores, obras, ambientes, visitas, pendencias, fotos };
}

function somarDiasAte(hoje: string, alvo: string): number {
  return Math.round((new Date(`${alvo}T12:00:00`).getTime() - new Date(`${hoje}T12:00:00`).getTime()) / 86_400_000);
}
