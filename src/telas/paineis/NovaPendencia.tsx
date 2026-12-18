import { useState } from 'react';
import type { Id, Pendencia } from '../../dominio/tipos';
import { categoria, entregaTecnicaFeitaEm, NOME_CATEGORIA, TIPOS_CLIENTE, TIPOS_MONTAGEM } from '../../dominio/pendencias';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Escolha } from '../../interface/Escolha';
import { Icone } from '../../interface/Icone';
import { useSalvar } from '../salvar';
import { SeletorFotos } from './SeletorFotos';
import css from './paineis.module.css';

/** Nova pendência: a categoria segue o momento (depois da entrega técnica, assistência). */
export default function NovaPendencia({ obraId, pendencia, onFechar }: { obraId: Id; pendencia?: Pendencia; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const { salvando, erro, salvar } = useSalvar();
  const ambientes = dados.ambientesDaObra.get(obraId) ?? [];
  const entregaEm = entregaTecnicaFeitaEm(dados.visitasDaObra.get(obraId) ?? []);
  const base = entregaEm ? TIPOS_MONTAGEM : [...TIPOS_CLIENTE, ...TIPOS_MONTAGEM];
  const tipos = pendencia && !base.some((t) => t.codigo === pendencia.tipo) ? [...base, ...[...TIPOS_CLIENTE, ...TIPOS_MONTAGEM].filter((t) => t.codigo === pendencia.tipo)] : base;
  const [ambiente, setAmbiente] = useState<Id | null>(pendencia?.ambiente_id ?? (ambientes.length === 1 ? ambientes[0]!.id : null));
  const [tipo, setTipo] = useState<string | null>(pendencia?.tipo ?? null);
  const [descricao, setDescricao] = useState(pendencia?.descricao ?? '');
  const [resolucao, setResolucao] = useState(pendencia?.resolucao ?? '');
  const [tipoTexto, setTipoTexto] = useState(pendencia?.tipo_texto ?? '');
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [aberto, setAberto] = useState<'ambiente' | 'tipo' | null>(null);
  const [erros, setErros] = useState<{ ambiente?: string; tipo?: string; tipoTexto?: string }>({});
  const cat = tipo ? categoria({ tipo, aberta_em: pendencia?.aberta_em ?? new Date().toISOString() }, entregaEm) : null;
  const ehOutro = !!tipo && tipo.endsWith('.outro');
  const nomeTipo = tipos.find((t) => t.codigo === tipo);

  async function confirmar() {
    const e = {
      ambiente: ambiente ? undefined : 'Escolha o ambiente.',
      tipo: tipo ? undefined : 'Escolha o tipo.',
      tipoTexto: ehOutro && !tipoTexto.trim() ? 'Digite o tipo da pendência.' : undefined,
    };
    setErros(e);
    if (e.ambiente || e.tipo || e.tipoTexto) return;
    const id = pendencia?.id ?? crypto.randomUUID();
    const ok = await salvar(async () => {
      if (pendencia) {
        await repo.alterarPendencia(id, { tipo: tipo!, ambiente_id: ambiente!, descricao: descricao.trim(), tipo_texto: ehOutro ? tipoTexto.trim() : '', resolucao: resolucao.trim() });
      } else await repo.novaPendencia(obraId, { id, tipo: tipo!, ambiente_id: ambiente!, descricao: descricao.trim(), tipo_texto: ehOutro ? tipoTexto.trim() : '' });
      if (arquivos.length) {
        await repo.adicionarFotos(obraId, ambiente!, '', arquivos.map((a) => ({ arquivo: a, nome: a.name })), { pendencia_id: id, etapa: 'abertura' });
      }
    });
    if (ok) {
      avisar(pendencia ? 'Pendência atualizada.' : 'Pendência registrada.');
      onFechar();
    }
  }

  return (
    <Janela
      titulo={pendencia ? 'Editar pendência' : 'Nova pendência'}
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar} salvando={salvando}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className={css.campos}>
        <CampoBotao rotulo="Ambiente" texto={ambientes.find((a) => a.id === ambiente)?.nome ?? ''} marcador="Escolher ambiente" onAbrir={() => setAberto('ambiente')} erro={erros.ambiente} />
        <CampoBotao rotulo="Tipo" texto={nomeTipo ? nomeTipo.nome : ''} marcador="Escolher tipo" onAbrir={() => setAberto('tipo')} erro={erros.tipo} />
        {cat && (
          <p className={css.agendaDia}>
            Categoria: <strong>{NOME_CATEGORIA[cat]}</strong>
          </p>
        )}
        {ehOutro && <Campo rotulo="Qual é o tipo?" valor={tipoTexto} onMudar={setTipoTexto} erro={erros.tipoTexto} />}
        <Campo rotulo="Descrição (opcional)" multilinha valor={descricao} onMudar={setDescricao} />
        {pendencia?.resolvida_em && <Campo rotulo="Observações da resolução" multilinha valor={resolucao} onMudar={setResolucao} />}
        <SeletorFotos rotulo={pendencia ? 'Adicionar fotos (opcional)' : 'Fotos (opcional)'} onMudar={setArquivos} />
        {erro && (
          <p role="alert" className={css.erroGeral}>
            <Icone nome="alerta" tamanho={18} /> {erro}
          </p>
        )}
      </div>
      {aberto === 'ambiente' && (
        <Escolha titulo="Ambiente" opcoes={ambientes.map((a) => ({ valor: a.id, rotulo: a.nome }))} valor={ambiente} onEscolher={setAmbiente} onFechar={() => setAberto(null)} />
      )}
      {aberto === 'tipo' && (
        <Escolha
          titulo="Tipo de pendência"
          busca={false}
          opcoes={tipos.map((t) => ({ valor: t.codigo, rotulo: t.nome, detalhe: NOME_CATEGORIA[categoria({ tipo: t.codigo, aberta_em: new Date().toISOString() }, entregaEm)] }))}
          valor={tipo}
          onEscolher={setTipo}
          onFechar={() => setAberto(null)}
        />
      )}
    </Janela>
  );
}
