import { useState } from 'react';
import type { Id } from '../../dominio/tipos';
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
import css from './paineis.module.css';

/** Nova pendência: a categoria segue o momento (depois da entrega técnica, assistência). */
export default function NovaPendencia({ obraId, onFechar }: { obraId: Id; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const { salvando, erro, salvar } = useSalvar();
  const ambientes = dados.ambientesDaObra.get(obraId) ?? [];
  const entregaEm = entregaTecnicaFeitaEm(dados.visitasDaObra.get(obraId) ?? []);
  const tipos = entregaEm ? TIPOS_MONTAGEM : [...TIPOS_CLIENTE, ...TIPOS_MONTAGEM];
  const [ambiente, setAmbiente] = useState<Id | null>(ambientes.length === 1 ? ambientes[0]!.id : null);
  const [tipo, setTipo] = useState<string | null>(null);
  const [descricao, setDescricao] = useState('');
  const [aberto, setAberto] = useState<'ambiente' | 'tipo' | null>(null);
  const [erros, setErros] = useState<{ ambiente?: string; tipo?: string }>({});
  const cat = tipo ? categoria({ tipo, aberta_em: new Date().toISOString() }, entregaEm) : null;
  const nomeTipo = tipos.find((t) => t.codigo === tipo);

  async function confirmar() {
    const e = { ambiente: ambiente ? undefined : 'Escolha o ambiente.', tipo: tipo ? undefined : 'Escolha o tipo.' };
    setErros(e);
    if (e.ambiente || e.tipo) return;
    const ok = await salvar(() => repo.novaPendencia(obraId, { tipo: tipo!, ambiente_id: ambiente!, descricao: descricao.trim() }));
    if (ok) {
      avisar('Pendência registrada.');
      onFechar();
    }
  }

  return (
    <Janela
      titulo="Nova pendência"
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
        <Campo rotulo="Descrição (opcional)" multilinha valor={descricao} onMudar={setDescricao} />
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
