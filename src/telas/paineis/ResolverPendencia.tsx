import { useState } from 'react';
import type { Id } from '../../dominio/tipos';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { Janela } from '../../interface/Janela';
import { Botao } from '../../interface/Botao';
import { Campo } from '../../interface/Campo';
import { Icone } from '../../interface/Icone';
import { useSalvar } from '../salvar';
import { SeletorFotos } from './SeletorFotos';
import css from './paineis.module.css';

/** Resolver pendência: observação e fotos opcionais. */
export default function ResolverPendencia({ pendenciaId, onFechar }: { pendenciaId: Id; onFechar: () => void }) {
  const dados = useDadosLoja()!;
  const avisar = useAvisos();
  const { salvando, erro, salvar } = useSalvar();
  const [observacao, setObservacao] = useState('');
  const [arquivos, setArquivos] = useState<File[]>([]);
  const p = dados.pendencias.find((x) => x.id === pendenciaId);
  if (!p) return null;

  async function confirmar() {
    const ok = await salvar(async () => {
      if (arquivos.length) {
        await repo.adicionarFotos(p!.obra_id, p!.ambiente_id, '', arquivos.map((a) => ({ arquivo: a, nome: a.name })), { pendencia_id: p!.id, etapa: 'resolucao' });
      }
      await repo.resolverPendencia(p!.id, observacao.trim());
    });
    if (ok) {
      avisar('Pendência resolvida.', { desfazer: () => void repo.reabrirPendencia(p!.id) });
      onFechar();
    }
  }

  return (
    <Janela
      titulo="Resolver pendência"
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={confirmar} salvando={salvando}>
            Resolver
          </Botao>
        </>
      }
    >
      <div className={css.campos}>
        <Campo rotulo="Observações (opcional)" multilinha valor={observacao} onMudar={setObservacao} />
        <SeletorFotos rotulo="Fotos da solução (opcional)" onMudar={setArquivos} />
        {erro && (
          <p role="alert" className={css.erroGeral}>
            <Icone nome="alerta" tamanho={18} /> {erro}
          </p>
        )}
      </div>
    </Janela>
  );
}
