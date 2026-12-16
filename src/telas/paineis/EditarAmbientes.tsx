import { useState } from 'react';
import type { Id } from '../../dominio/tipos';
import type { NovoAmbiente } from '../../dados/repositorio';
import { removerAmbiente, validarAmbientes, mensagemErroAmbientes } from '../../dominio/ambientes';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { Escolha } from '../../interface/Escolha';
import { useSalvar } from '../salvar';
import { ListaAmbientes } from './ListaAmbientes';

export default function EditarAmbientes({ obraId, onFechar }: { obraId: Id; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const { salvando, erro, setErro, salvar } = useSalvar();
  const [lista, setLista] = useState<NovoAmbiente[]>(() =>
    (dados.ambientesDaObra.get(obraId) ?? []).map((a) => ({ id: a.id, nome: a.nome, ordem: a.ordem, nome_automatico: a.nome_automatico, montador_id: a.montador_id, data_implantacao: a.data_implantacao })),
  );
  const [destino, setDestino] = useState<Record<Id, Id>>({});
  const [removendo, setRemovendo] = useState<{ id: Id; nome: string; fotos: number } | null>(null);
  const originais = new Set((dados.ambientesDaObra.get(obraId) ?? []).map((a) => a.id));

  function aoRemover(id: Id) {
    const a = lista.find((x) => x.id === id)!;
    const fotos = originais.has(id) ? (dados.fotosDaObra.get(obraId) ?? []).filter((f) => f.ambiente_id === id).length : 0;
    const pend = originais.has(id) ? (dados.pendenciasDaObra.get(obraId) ?? []).filter((p) => p.ambiente_id === id).length : 0;
    if ((fotos > 0 || pend > 0) && lista.length > 1) setRemovendo({ id, nome: a.nome, fotos });
    else setLista(removerAmbiente(lista, id));
  }

  async function confirmar() {
    const e = validarAmbientes(lista);
    if (e) {
      setErro(mensagemErroAmbientes(e));
      return;
    }
    const ok = await salvar(() => repo.salvarAmbientes(obraId, lista, destino));
    if (ok) {
      avisar('Ambientes salvos.');
      onFechar();
    }
  }

  return (
    <Janela
      titulo="Editar ambientes"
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
      <ListaAmbientes lista={lista} onMudar={setLista} montadores={dados.montadores} aoRemover={aoRemover} erro={erro} />
      {removendo && (
        <Escolha
          titulo={removendo.fotos > 0 ? `${removendo.nome} tem ${removendo.fotos} ${removendo.fotos === 1 ? 'foto' : 'fotos'}. Para qual ambiente elas vão?` : `Para qual ambiente vão as pendências de ${removendo.nome}?`}
          opcoes={lista.filter((a) => a.id !== removendo.id).map((a) => ({ valor: a.id, rotulo: a.nome }))}
          valor={null}
          busca={false}
          onEscolher={(para) => {
            if (!para) return;
            // fotos de um ambiente que já ia receber outras seguem junto
            const novo: Record<Id, Id> = {};
            for (const [de, p] of Object.entries(destino)) novo[de] = p === removendo.id ? para : p;
            novo[removendo.id] = para;
            setDestino(novo);
            setLista(removerAmbiente(lista, removendo.id));
          }}
          onFechar={() => setRemovendo(null)}
        />
      )}
    </Janela>
  );
}
