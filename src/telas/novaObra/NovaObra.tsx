import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { Cliente, Endereco, Id } from '../../dominio/tipos';
import type { NovoAmbiente } from '../../dados/repositorio';
import { combina } from '../../dominio/texto';
import { formatarData } from '../../dominio/datas';
import { validarAmbientes, mensagemErroAmbientes } from '../../dominio/ambientes';
import { enderecoEmLinha } from '../../dominio/mascaras';
import { levaMontador } from '../../dominio/etapas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useTela } from '../../app/tela';
import { Botao } from '../../interface/Botao';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Calendario } from '../../interface/Calendario';
import { Interruptor } from '../../interface/Escolhas';
import { Icone } from '../../interface/Icone';
import { CamposEndereco, ENDERECO_VAZIO, enderecoDe } from '../CamposEndereco';
import { ListaAmbientes } from '../paineis/ListaAmbientes';
import { CamposAgendamento, mensagemConflito, type ValorAgendamento } from '../paineis/CamposAgendamento';
import { Pagina } from '../Pagina';
import { useSalvar } from '../salvar';
import css from './novaObra.module.css';
import cssForm from '../formulario.module.css';

const PASSOS = ['Cliente', 'Endereço da obra', 'Obra', 'Ambientes', 'Primeira visita'] as const;

type NovoCliente = Omit<Cliente, 'id' | 'loja_id'>;
const CLIENTE_VAZIO: NovoCliente = { nome: '', cpf: '', telefone: '', email: '', ...ENDERECO_VAZIO };

/** Nova obra: no celular, 5 passos (um por página); no computador, uma página com as 5 seções. Grava tudo de uma vez. */
export default function NovaObra() {
  const dados = useDadosLoja();
  const tela = useTela();
  const navigate = useNavigate();
  const avisar = useAvisos();
  const { salvando, erro, setErro, salvar } = useSalvar();
  const [passo, setPasso] = useState(0);
  const [busca, setBusca] = useState('');
  const [clienteId, setClienteId] = useState<Id | null>(null);
  const [novo, setNovo] = useState<NovoCliente | null>(null);
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);
  const [enderecoTocado, setEnderecoTocado] = useState(false);
  const [contrato, setContrato] = useState<string | null>(null);
  const [montagem, setMontagem] = useState<string | null>(null);
  const [observacao, setObservacao] = useState('');
  const [calendario, setCalendario] = useState<'contrato' | 'montagem' | null>(null);
  const [ambientes, setAmbientes] = useState<NovoAmbiente[]>([]);
  const [agendar, setAgendar] = useState(false);
  const [visita, setVisita] = useState<ValorAgendamento>({ tipo: 'vistoria_pre', data: null, hora: null, montador_id: null });
  const [obsVisita, setObsVisita] = useState('');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const computador = tela !== 'celular';

  const clientes = dados?.clientes ?? [];
  const resultados = useMemo(
    () =>
      busca.trim()
        ? clientes.filter((c) => combina(busca, [c.nome, c.cpf, c.telefone])).slice(0, 20)
        : [...clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    [busca, clientes],
  );
  const clienteEscolhido = clienteId ? dados?.cliente.get(clienteId) : undefined;

  function escolherCliente(c: Cliente) {
    setClienteId(c.id);
    setNovo(null);
    if (!enderecoTocado) setEndereco(enderecoDe(c));
  }
  const mudarEndereco = (e: Endereco) => {
    setEndereco(e);
    setEnderecoTocado(true);
  };

  /** Valida um passo; devolve os erros dele. */
  function errosDoPasso(p: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (p === 0 && !clienteId && !novo) e.cliente = 'Escolha um cliente ou cadastre um novo.';
    if (p === 0 && novo && !novo.nome.trim()) e.nome = 'Digite o nome do cliente.';
    if (p === 3) {
      const ea = validarAmbientes(ambientes);
      if (ea) e.ambientes = mensagemErroAmbientes(ea);
    }
    if (p === 4 && agendar) {
      if (!visita.data) e.data = 'Escolha a data.';
      if (!visita.hora) e.hora = 'Escolha a hora.';
      const c = dados ? mensagemConflito(visita, dados.visitas, dados.montadores) : null;
      if (c) e.conflito = c;
    }
    return e;
  }

  function avancar() {
    const e = errosDoPasso(passo);
    setErros(e);
    if (Object.keys(e).length) return;
    if (passo === 0 && novo && !enderecoTocado) setEndereco(enderecoDe(novo));
    setPasso(passo + 1);
    window.scrollTo({ top: 0 });
  }

  async function criar() {
    for (let p = 0; p < PASSOS.length; p++) {
      const e = errosDoPasso(p);
      if (Object.keys(e).length) {
        setErros(e);
        if (!computador) setPasso(p);
        else document.getElementById(`passo-${p}`)?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    setErros({});
    let criada: Id | null = null;
    const ok = await salvar(async () => {
      criada = await repo.criarObra({
        cliente: clienteId ? { existenteId: clienteId } : { novo: { ...novo!, nome: novo!.nome.trim() } },
        endereco,
        data_contrato: contrato,
        data_montagem: montagem,
        observacao: observacao.trim(),
        ambientes: ambientes.map((a, i) => ({ ...a, ordem: i })),
        primeiraVisita: agendar ? { tipo: visita.tipo, data: visita.data!, hora: visita.hora!, montador_id: levaMontador(visita.tipo) ? visita.montador_id : null, observacao: obsVisita.trim() } : null,
      });
    });
    if (ok && criada) {
      avisar('Obra criada.');
      navigate(`/obras/${criada}`, { replace: true });
    } else if (!computador) {
      setPasso(4);
    }
  }

  const secoes: ReactNode[] = [
    // 1 Cliente
    <div className={cssForm.grupo} key="cliente">
      {clienteEscolhido ? (
        <div className={css.escolhido}>
          <div>
            <p className={css.escolhidoNome}>{clienteEscolhido.nome}</p>
            <p className={css.detalhe}>{[clienteEscolhido.telefone, enderecoEmLinha(clienteEscolhido)].filter(Boolean).join(' · ')}</p>
          </div>
          <Botao variante="secundario" compacto onClick={() => setClienteId(null)}>
            Trocar
          </Botao>
        </div>
      ) : novo ? (
        <>
          <Campo rotulo="Nome" autoComplete="off" valor={novo.nome} onMudar={(v) => setNovo({ ...novo, nome: v })} erro={erros.nome} />
          <div className={cssForm.lado}>
            <Campo rotulo="CPF" mascara="cpf" valor={novo.cpf} onMudar={(v) => setNovo({ ...novo, cpf: v })} />
            <Campo rotulo="Telefone" mascara="telefone" type="tel" valor={novo.telefone} onMudar={(v) => setNovo({ ...novo, telefone: v })} />
          </div>
          <Campo rotulo="E-mail" type="email" inputMode="email" valor={novo.email} onMudar={(v) => setNovo({ ...novo, email: v })} />
          <h3 className={css.subtitulo}>Endereço do cliente</h3>
          <CamposEndereco valor={enderecoDe(novo)} onMudar={(e) => setNovo({ ...novo, ...e })} />
          <Botao variante="fantasma" onClick={() => setNovo(null)}>
            Buscar cliente cadastrado
          </Botao>
        </>
      ) : (
        <>
          <Campo rotulo="Buscar cliente" icone="buscar" type="search" placeholder="Nome, CPF ou telefone" valor={busca} onMudar={setBusca} erro={erros.cliente} />
          <Botao variante="secundario" icone="mais" onClick={() => setNovo({ ...CLIENTE_VAZIO, nome: /\d/.test(busca) ? '' : busca.trim() })}>
            Novo cliente
          </Botao>
          {(busca.trim() || resultados.length > 0) && (
            <>
              {busca.trim() && (
                <p className="so-leitor" aria-live="polite">
                  {resultados.length} {resultados.length === 1 ? 'cliente encontrado' : 'clientes encontrados'}
                </p>
              )}
              {resultados.length === 0 ? (
                <p className={css.detalhe}>Nada encontrado para "{busca}".</p>
              ) : (
                <ul className={css.resultados}>
                  {resultados.map((c) => (
                    <li key={c.id}>
                      <button type="button" className={css.resultado} onClick={() => escolherCliente(c)}>
                        <span className={css.escolhidoNome}>{c.nome}</span>
                        <span className={css.detalhe}>{[c.telefone, c.cpf, c.bairro].filter(Boolean).join(' · ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </div>,
    // 2 Endereço
    <div key="endereco">
      {(clienteEscolhido || novo) && <p className={css.nota}>Copiado do cliente. Altere se a obra for em outro endereço.</p>}
      <CamposEndereco valor={endereco} onMudar={mudarEndereco} />
    </div>,
    // 3 Obra
    <div className={cssForm.grupo} key="obra">
      <div className={cssForm.lado}>
        <CampoBotao rotulo="Fechamento do contrato" texto={formatarData(contrato)} marcador="Sem data" icone="calendario" onAbrir={() => setCalendario('contrato')} />
        <CampoBotao rotulo="Data da montagem" texto={formatarData(montagem)} marcador="Sem data" icone="calendario" onAbrir={() => setCalendario('montagem')} />
      </div>
      <Campo rotulo="Observação" multilinha valor={observacao} onMudar={setObservacao} />
    </div>,
    // 4 Ambientes
    <ListaAmbientes key="ambientes" lista={ambientes} onMudar={setAmbientes} montadores={dados?.montadores ?? []} erro={erros.ambientes} />,
    // 5 Primeira visita
    <div className={cssForm.grupo} key="visita">
      <Interruptor rotulo="Agendar a primeira visita" detalhe="Opcional" ligado={agendar} onMudar={setAgendar} />
      {agendar && dados && (
        <>
          <CamposAgendamento
            valor={visita}
            onMudar={(v) => {
              setVisita(v);
              setErros({});
            }}
            visitas={dados.visitas}
            montadores={dados.montadores}
            sugerido="vistoria_pre"
            erros={{ data: erros.data, hora: erros.hora }}
          />
          <Campo rotulo="Observação da visita" multilinha valor={obsVisita} onMudar={setObsVisita} />
        </>
      )}
    </div>,
  ];

  const erroGeral = erro && (
    <p role="alert" className={cssForm.erroGeral}>
      <Icone nome="alerta" tamanho={18} /> {erro}
    </p>
  );
  const calendarioJanela = calendario && (
    <Calendario
      titulo={calendario === 'contrato' ? 'Fechamento do contrato' : 'Data da montagem'}
      valor={calendario === 'contrato' ? contrato : montagem}
      onEscolher={(d) => (calendario === 'contrato' ? setContrato(d) : setMontagem(d))}
      onFechar={() => setCalendario(null)}
    />
  );

  if (computador) {
    return (
      <Pagina titulo="Nova obra" voltar="/obras" largura="ampla">
        <div className={css.computador}>
          {secoes.map((s, i) => (
            <section key={i} id={`passo-${i}`} className={css.secao} aria-labelledby={`passo-${i}-t`}>
              <h2 id={`passo-${i}-t`} className={css.titulo}>
                <span className={css.numero}>{i + 1}</span> {PASSOS[i]}
              </h2>
              {s}
            </section>
          ))}
          {erros.conflito && <p className={cssForm.erroGeral}>{erros.conflito}</p>}
          {erroGeral}
          <div className={css.criar}>
            <Botao variante="secundario" onClick={() => navigate('/obras')}>
              Cancelar
            </Botao>
            <Botao variante="principal" onClick={criar} salvando={salvando}>
              Criar obra
            </Botao>
          </div>
        </div>
        {calendarioJanela}
      </Pagina>
    );
  }

  return (
    <Pagina titulo="Nova obra" voltar={passo > 0 ? () => setPasso(passo - 1) : '/obras'} semBusca>
      <p className={css.indicador}>
        Passo {passo + 1} de {PASSOS.length}
      </p>
      <h2 className={css.titulo}>{PASSOS[passo]}</h2>
      <div className={css.barraPassos} aria-hidden="true">
        {PASSOS.map((p, i) => (
          <span key={p} data-feito={i <= passo || undefined} />
        ))}
      </div>
      {secoes[passo]}
      {passo === 4 && erros.conflito && <p className={cssForm.erroGeral}>{erros.conflito}</p>}
      {erroGeral}
      <div className={css.espacoRodape} />
      <div className={css.rodape}>
        {passo > 0 ? (
          <Botao
            variante="secundario"
            onClick={() => {
              setErro(null);
              setPasso(passo - 1);
            }}
          >
            Voltar
          </Botao>
        ) : (
          <Botao variante="secundario" onClick={() => navigate('/obras')}>
            Cancelar
          </Botao>
        )}
        {passo < PASSOS.length - 1 ? (
          <Botao variante="principal" onClick={avancar}>
            Continuar
          </Botao>
        ) : (
          <Botao variante="principal" onClick={criar} salvando={salvando}>
            Criar obra
          </Botao>
        )}
      </div>
      {calendarioJanela}
    </Pagina>
  );
}
