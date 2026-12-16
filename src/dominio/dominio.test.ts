import { describe, expect, it } from 'vitest';
import type { Ambiente, Pendencia, Visita } from './tipos';
import { combina, iniciais, normalizar } from './texto';
import { enderecoEmLinha, linkLigacao, linkMapa, linkWhatsapp, mascararCep, mascararCpf, mascararTelefone } from './mascaras';
import { diasDaSemana, formatarData, formatarDataRelativa, gradeDoMes, inicioSemana, somarMeses } from './datas';
import { calcularStatus } from './status';
import { categoria, faseDaVisita, tiposPermitidos, TIPOS_MONTAGEM } from './pendencias';
import { quandoSugerido, montadorParaTipo, proximaVisita, situacaoEtapas, sugerirProximaAoConcluir, tipoSeguinte, tipoSugerido } from './visitas';
import { HORARIOS, horariosOcupados, horariosPorPeriodo, ocupacao, posicaoNaFaixa, primeiroHorarioLivre, temConflito, agendaDoDia } from './agenda';
import { adicionarAmbiente, moverAmbiente, removerAmbiente, renomearAmbiente, validarAmbientes, type AmbienteEditavel } from './ambientes';
import { confirmacaoExcluirMontador, confirmacaoExcluirObra, podeExcluirCliente } from './exclusao';
import { aplicarFiltros, contarOpcoes, FILTROS_PADRAO, type ResumoObra } from './filtros';
import { contraste, coresDaLoja } from './contraste';

const HOJE = '2026-12-15';
let n = 0;
const visita = (p: Partial<Visita>): Visita => ({
  id: `v${++n}`, loja_id: 'l1', obra_id: 'o1', tipo: 'vistoria_pre', data: HOJE, hora: '08:00',
  montador_id: null, observacao: '', feita: false, feita_em: null, ...p,
});
const pend = (p: Partial<Pendencia>): Pendencia => ({
  id: `p${++n}`, loja_id: 'l1', obra_id: 'o1', ambiente_id: 'a1', visita_id: null, tipo: 'cliente.piso',
  descricao: '', aberta_em: '2026-12-10T10:00:00-03:00', resolvida_em: null, ...p,
});
const amb = (p: Partial<Ambiente>): Ambiente => ({
  id: `a${++n}`, loja_id: 'l1', obra_id: 'o1', nome: 'Cozinha', ordem: 0, montador_id: null, data_implantacao: null, nome_automatico: true, ...p,
});

describe('texto', () => {
  it('normaliza sem acento e maiúsculas', () => expect(normalizar('  Área  GOURMET ')).toBe('area gourmet'));
  it('busca ignora acentos e combina palavras', () => {
    expect(combina('joao sao jose', ['João Silva', 'São José'])).toBe(true);
    expect(combina('maria', ['João'])).toBe(false);
  });
  it('busca por dígitos de telefone e CPF formatados', () => {
    expect(combina('99876', ['(51) 99876-5432'])).toBe(true);
    expect(combina('012.345', ['01234567890'])).toBe(true);
  });
  it('iniciais', () => expect(iniciais('ana maria souza')).toBe('AS'));
});

describe('máscaras e links', () => {
  it('CPF', () => expect(mascararCpf('01234567890')).toBe('012.345.678-90'));
  it('telefone 9 e 8 dígitos', () => {
    expect(mascararTelefone('51998765432')).toBe('(51) 99876-5432');
    expect(mascararTelefone('5132211234')).toBe('(51) 3221-1234');
  });
  it('CEP', () => expect(mascararCep('97010000')).toBe('97010-000'));
  it('links de contato', () => {
    expect(linkWhatsapp('(51) 99876-5432')).toBe('https://wa.me/5551998765432');
    expect(linkLigacao('(51) 99876-5432')).toBe('tel:+5551998765432');
    expect(linkWhatsapp('123')).toBeNull();
  });
  const end = { cep: '97010000', rua: 'Rua A', numero: '10', complemento: '', bairro: 'Centro', cidade: 'Santa Maria' };
  it('mapa usa CEP no lugar do estado', () => {
    expect(linkMapa(end)).toBe('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Rua A, 10, Centro, Santa Maria, 97010-000'));
  });
  it('endereço em linha omite partes vazias', () => expect(enderecoEmLinha(end)).toBe('Rua A, 10 · Centro · Santa Maria'));
});

describe('datas', () => {
  it('relativas', () => {
    expect(formatarDataRelativa(HOJE, HOJE)).toBe('Hoje');
    expect(formatarDataRelativa('2026-12-16', HOJE)).toBe('Amanhã');
    expect(formatarDataRelativa('2026-12-14', HOJE)).toBe('Ontem');
    expect(formatarDataRelativa('2026-12-21', HOJE)).toBe('Segunda, 21/12');
  });
  it('dd/mm/aaaa', () => expect(formatarData('2026-03-05')).toBe('05/03/2026'));
  it('semana começa no domingo', () => {
    expect(inicioSemana(HOJE)).toBe('2026-12-13');
    expect(diasDaSemana(HOJE)[6]).toBe('2026-12-19');
  });
  it('grade do mês começa no domingo', () => expect(gradeDoMes(2026, 11)[0]![0]).toBe('2026-11-29'));
  it('somar meses ajusta fim de mês', () => {
    expect(somarMeses('2026-09-30', 5)).toBe('2027-02-28');
    expect(somarMeses('2026-12-15', 5)).toBe('2027-05-15');
  });
});

describe('status da obra (7 regras, primeira verdadeira vence)', () => {
  const base = { visitas: [] as Visita[], pendencias: [] as Pendencia[], ambientes: [] as Ambiente[] };
  it('aguardando vistoria sem nada', () => expect(calcularStatus(base, HOJE)).toBe('aguardando_vistoria'));
  it('em produção com ambiente implantado e nenhuma visita feita', () => {
    expect(calcularStatus({ ...base, ambientes: [amb({ data_implantacao: '2026-12-10' })] }, HOJE)).toBe('em_producao');
    expect(calcularStatus({ ...base, ambientes: [amb({ data_implantacao: '2026-12-20' })] }, HOJE)).toBe('aguardando_vistoria');
  });
  it('visita feita passa na frente de em produção', () => {
    const s = calcularStatus({ ...base, ambientes: [amb({ data_implantacao: '2026-12-10' })], visitas: [visita({ feita: true, feita_em: '2026-12-11T10:00:00-03:00' })] }, HOJE);
    expect(s).toBe('liberada');
  });
  it('em montagem e concluída', () => {
    expect(calcularStatus({ ...base, visitas: [visita({ tipo: 'montagem', feita: true })] }, HOJE)).toBe('em_montagem');
    expect(calcularStatus({ ...base, visitas: [visita({ tipo: 'vistoria_pos', feita: true })] }, HOJE)).toBe('em_montagem');
    expect(calcularStatus({ ...base, visitas: [visita({ tipo: 'entrega_tecnica', feita: true, feita_em: '2026-12-12T10:00:00-03:00' })] }, HOJE)).toBe('concluida');
  });
  it('pendência aberta antes da entrega técnica = obra com pendência (cliente ou montagem)', () => {
    expect(calcularStatus({ ...base, pendencias: [pend({ tipo: 'cliente.gas' })] }, HOJE)).toBe('obra_com_pendencia');
    expect(calcularStatus({ ...base, pendencias: [pend({ tipo: 'montagem.avariada' })] }, HOJE)).toBe('obra_com_pendencia');
  });
  it('problema aberto depois da entrega técnica = assistência', () => {
    const v = [visita({ tipo: 'entrega_tecnica', feita: true, feita_em: '2026-12-12T10:00:00-03:00' })];
    const p = [pend({ tipo: 'montagem.ajuste', aberta_em: '2026-12-14T09:00:00-03:00' })];
    expect(calcularStatus({ ...base, visitas: v, pendencias: p }, HOJE)).toBe('assistencia');
  });
  it('pendência resolvida não conta', () => {
    expect(calcularStatus({ ...base, pendencias: [pend({ resolvida_em: '2026-12-11T10:00:00-03:00' })] }, HOJE)).toBe('aguardando_vistoria');
  });
});

describe('pendências', () => {
  it('categoria conforme o momento', () => {
    expect(categoria(pend({ tipo: 'cliente.piso' }), null)).toBe('pendencia_cliente');
    expect(categoria(pend({ tipo: 'montagem.outro' }), null)).toBe('pendencia_montagem');
    expect(categoria(pend({ aberta_em: '2026-12-14T00:00:00Z' }), '2026-12-12T00:00:00Z')).toBe('assistencia');
  });
  it('fase herdada da visita', () => {
    expect(faseDaVisita({ tipo: 'entrega_ambientes' })).toBe('cliente');
    expect(faseDaVisita({ tipo: 'vistoria_pos' })).toBe('montagem');
  });
  it('depois da entrega técnica só tipos de montagem', () => expect(tiposPermitidos('2026-12-12T00:00:00Z', 'cliente')).toBe(TIPOS_MONTAGEM));
});

describe('visitas', () => {
  it('tipo sugerido', () => {
    expect(tipoSugerido([])).toBe('vistoria_pre');
    expect(tipoSugerido([visita({ tipo: 'vistoria_pre', feita: true, data: '2026-12-01' }), visita({ tipo: 'entrega_ambientes', feita: true, data: '2026-12-05' })])).toBe('montagem');
    expect(tipoSugerido([visita({ tipo: 'entrega_tecnica', feita: true })])).toBe('revisao');
  });
  it('última feita por data e hora', () => {
    const vs = [visita({ tipo: 'montagem', feita: true, data: '2026-12-10', hora: '14:00' }), visita({ tipo: 'entrega_ambientes', feita: true, data: '2026-12-10', hora: '08:00' })];
    expect(tipoSugerido(vs)).toBe('vistoria_pos');
  });
  it('próxima visita: futura primeiro, senão a atrasada mais antiga', () => {
    const atrasada = visita({ data: '2026-12-01' });
    const futura = visita({ data: '2026-12-20' });
    expect(proximaVisita([atrasada, futura], HOJE)).toBe(futura);
    expect(proximaVisita([atrasada], HOJE)).toBe(atrasada);
    expect(proximaVisita([], HOJE)).toBeNull();
  });
  it('próxima visita sugerida ao concluir', () => {
    expect(sugerirProximaAoConcluir('montagem')).toBe(true);
    expect(sugerirProximaAoConcluir('entrega_tecnica')).toBe(true);
    expect(sugerirProximaAoConcluir('revisao')).toBe(false);
    expect(tipoSeguinte('entrega_tecnica')).toBe('revisao');
    expect(tipoSeguinte('vistoria_pre')).toBe('entrega_ambientes');
  });
  it('revisão programada sugerida 5 meses depois da entrega técnica', () => {
    expect(quandoSugerido({ tipo: 'entrega_tecnica', data: '2026-12-15' })).toEqual({ data: '2027-05-15', hora: '08:00' });
    expect(quandoSugerido({ tipo: 'entrega_tecnica', data: '2026-09-30' })).toEqual({ data: '2027-02-28', hora: '08:00' });
    expect(quandoSugerido({ tipo: 'montagem', data: '2026-12-15' })).toEqual({ data: null, hora: null });
  });
  it('só a montagem leva montador', () => {
    expect(montadorParaTipo('montagem', 'm1')).toBe('m1');
    expect(montadorParaTipo('vistoria_pre', 'm1')).toBeNull();
  });
  it('montagem só fica feita na régua quando todas as visitas de montagem estão feitas', () => {
    const r = situacaoEtapas([visita({ tipo: 'montagem', feita: true, data: '2026-12-10' }), visita({ tipo: 'montagem', data: HOJE })], HOJE);
    expect(r[2]!.estado).toBe('hoje');
    expect(r[0]!.estado).toBe('sem_visita');
  });
  it('etapa atrasada', () => expect(situacaoEtapas([visita({ data: '2026-12-01' })], HOJE)[0]!.estado).toBe('atrasada'));
});

describe('agenda', () => {
  it('25 horários de 07:00 a 19:00', () => {
    expect(HORARIOS.length).toBe(25);
    expect(HORARIOS[0]).toBe('07:00');
    expect(HORARIOS[24]).toBe('19:00');
  });
  it('grupos Manhã, Tarde, Noite', () => {
    expect(horariosPorPeriodo().map((g) => [g.periodo, g.horas.length])).toEqual([['Manhã', 10], ['Tarde', 12], ['Noite', 3]]);
  });
  const vs = [visita({ id: 'x1', montador_id: 'm1', hora: '08:00', tipo: 'montagem' }), visita({ id: 'x2', montador_id: 'm1', hora: '10:00', tipo: 'montagem' })];
  it('ocupados ignorando a visita em edição', () => {
    expect([...horariosOcupados(vs, 'm1', HOJE)]).toEqual(['08:00', '10:00']);
    expect([...horariosOcupados(vs, 'm1', HOJE, 'x1')]).toEqual(['10:00']);
  });
  it('conflito só no mesmo horário exato; várias por dia são permitidas', () => {
    expect(temConflito(vs, { montador_id: 'm1', data: HOJE, hora: '08:00' })?.id).toBe('x1');
    expect(temConflito(vs, { montador_id: 'm1', data: HOJE, hora: '08:30' })).toBeNull();
    expect(temConflito(vs, { id: 'x1', montador_id: 'm1', data: HOJE, hora: '08:00' })).toBeNull();
    expect(temConflito(vs, { montador_id: null, data: HOJE, hora: '08:00' })).toBeNull();
  });
  it('primeiro horário livre e posição na faixa', () => {
    expect(primeiroHorarioLivre(new Set(['07:00', '07:30']))).toBe('08:00');
    expect(posicaoNaFaixa('13:00')).toBe(0.5);
  });
  it('agenda do dia agrupa sem montador em Equipe da loja (null)', () => {
    const g = agendaDoDia([...vs, visita({ montador_id: null })], HOJE);
    expect(g.get('m1')?.length).toBe(2);
    expect(g.get(null)?.length).toBe(1);
    expect(ocupacao(g.get('m1')!).filter(Boolean).length).toBe(2);
  });
});

describe('ambientes', () => {
  const novo = (nome: string, automatico = true): AmbienteEditavel => ({ id: `n${++n}`, nome, ordem: 0, nome_automatico: automatico });
  it('tipo único sem número; a partir do segundo, todos numerados', () => {
    let l = adicionarAmbiente([], novo('Sala'));
    expect(l.map((a) => a.nome)).toEqual(['Sala']);
    l = adicionarAmbiente(l, novo('Sala'));
    expect(l.map((a) => a.nome)).toEqual(['Sala 1', 'Sala 2']);
    l = removerAmbiente(l, l[0]!.id);
    expect(l.map((a) => a.nome)).toEqual(['Sala']);
  });
  it('nome escrito à mão não é renumerado', () => {
    let l = adicionarAmbiente([], novo('Sala de TV', false));
    l = adicionarAmbiente(l, novo('Sala'));
    l = renomearAmbiente(l, l[1]!.id, 'Sala principal');
    l = adicionarAmbiente(l, novo('Sala'));
    expect(l.map((a) => a.nome)).toEqual(['Sala de TV', 'Sala principal', 'Sala']);
  });
  it('reordenar renumera na nova ordem', () => {
    let l = adicionarAmbiente(adicionarAmbiente([], novo('Quarto')), novo('Quarto'));
    const primeiro = l[0]!.id;
    l = moverAmbiente(l, primeiro, 1);
    expect(l.find((a) => a.id === primeiro)!.nome).toBe('Quarto 2');
  });
  it('mínimo 1 e nomes únicos sem acento/maiúsculas', () => {
    expect(validarAmbientes([])).toEqual({ tipo: 'vazio' });
    expect(validarAmbientes([novo('Suíte', false), novo('suite', false)])?.tipo).toBe('repetido');
    expect(validarAmbientes([novo('Cozinha')])).toBeNull();
  });
});

describe('exclusão', () => {
  it('cliente com obras bloqueado', () => {
    expect(podeExcluirCliente('Ana', 2)).toEqual({ permitido: false, mensagem: 'Não dá para excluir Ana: há 2 obras deste cliente.' });
    expect(podeExcluirCliente('Ana', 0).permitido).toBe(true);
  });
  it('confirmações com quantidades', () => {
    expect(confirmacaoExcluirMontador('Carlos', 3, 1)).toBe('Excluir Carlos? 3 ambientes e 1 visita ficarão sem montador.');
    expect(confirmacaoExcluirObra('Ana', 4, 1, 31)).toBe('Excluir a obra de Ana? Serão apagadas 4 visitas, 1 pendência e 31 fotos. Não dá para desfazer.');
  });
});

describe('filtros de obras', () => {
  const r = (p: Partial<ResumoObra>): ResumoObra => ({
    id: `r${++n}`, cliente: 'X', clienteTelefone: '', clienteCpf: '', rua: '', numero: '', bairro: '', cidade: 'Santa Maria',
    status: 'liberada', proxima: null, montadores: [], ambientes: [], criada_em: '2026-12-01T00:00:00Z', data_montagem: null, ...p,
  });
  const obras = [
    r({ cliente: 'Bruno', status: 'em_montagem', montadores: [{ id: 'm1', nome: 'Carlos' }], proxima: visita({ data: HOJE }) }),
    r({ cliente: 'Ana', status: 'liberada', cidade: 'Itaara', proxima: visita({ data: '2026-12-01' }) }),
    r({ cliente: 'Clara', status: 'em_montagem', montadores: [{ id: 'm2', nome: 'Diego' }] }),
  ];
  it('ordena por próxima visita com sem visita por último', () => {
    expect(aplicarFiltros(obras, FILTROS_PADRAO, '', HOJE).map((o) => o.cliente)).toEqual(['Ana', 'Bruno', 'Clara']);
  });
  it('filtra por status, montador (inclui sem montador), cidade e busca por montador', () => {
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, status: ['em_montagem'] }, '', HOJE).length).toBe(2);
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, montadores: ['sem'] }, '', HOJE).map((o) => o.cliente)).toEqual(['Ana']);
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, cidades: ['itaara'] }, '', HOJE).length).toBe(1);
    expect(aplicarFiltros(obras, FILTROS_PADRAO, 'diego', HOJE).map((o) => o.cliente)).toEqual(['Clara']);
  });
  it('próxima visita: atrasadas, hoje, sem visita', () => {
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, proxima: 'atrasadas' }, '', HOJE).map((o) => o.cliente)).toEqual(['Ana']);
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, proxima: 'hoje' }, '', HOJE).map((o) => o.cliente)).toEqual(['Bruno']);
    expect(aplicarFiltros(obras, { ...FILTROS_PADRAO, proxima: 'sem' }, '', HOJE).map((o) => o.cliente)).toEqual(['Clara']);
  });
  it('contagem de cada opção considera os outros filtros', () => {
    const c = contarOpcoes(obras, { ...FILTROS_PADRAO, status: ['em_montagem'] }, '', HOJE);
    expect(c.status.liberada).toBe(1);
    expect(c.status.em_montagem).toBe(2);
    expect(c.montadores.get('sem')).toBeUndefined();
    expect(c.montadores.get('m1')).toBe(1);
    expect(c.cidades.get('Santa Maria')).toBe(2);
  });
});

describe('cor da loja (contraste AA)', () => {
  const casos = ['#F2C200', '#1B2A4A', '#E6007E', '#8BC34A', '#FF6A00', '#FFFFFF', '#000000', '#00FF00'];
  for (const cor of casos) {
    it(`${cor} passa AA nos dois temas`, () => {
      for (const tema of ['claro', 'escuro'] as const) {
        const c = coresDaLoja(cor, tema);
        expect(contraste(c.acao, c.acaoTexto)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(c.texto, tema === 'claro' ? '#FFFFFF' : '#1B1E21')).toBeGreaterThanOrEqual(4.5);
      }
      expect(contraste(coresDaLoja(cor, 'escuro').acao, '#1B1E21')).toBeGreaterThanOrEqual(3);
    });
  }
  it('mantém a cor quando já passa', () => {
    expect(coresDaLoja('#F2C200', 'claro')).toEqual({ acao: '#F2C200', acaoTexto: '#16191C', texto: '#907307' });
    expect(coresDaLoja('#1B2A4A', 'claro').acao).toBe('#1B2A4A');
  });
});
