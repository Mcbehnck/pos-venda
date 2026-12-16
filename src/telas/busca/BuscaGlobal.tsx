import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { combina } from '../../dominio/texto';
import { enderecoEmLinha } from '../../dominio/mascaras';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { useComputador } from '../../app/tela';
import { Janela } from '../../interface/Janela';
import { Campo } from '../../interface/Campo';
import { SeloStatus } from '../../interface/Status';
import css from './busca.module.css';

/** Busca global (Ctrl K): cliente, telefone, CPF, endereço, montador, ambiente. */
export default function BuscaGlobal({ onFechar }: { onFechar: () => void }) {
  const dados = useDadosLoja();
  const navigate = useNavigate();
  const [termo, setTermo] = useState('');
  const [ativo, setAtivo] = useState(0);
  const computador = useComputador();

  const resultados = useMemo(() => {
    if (!dados || !termo.trim()) return [];
    const lista: { id: string; cliente: string; endereco: string; bateu: string | null; status: ReturnType<typeof dados.status.get> }[] = [];
    for (const o of dados.obras) {
      const c = dados.cliente.get(o.cliente_id);
      const ambs = dados.ambientesDaObra.get(o.id) ?? [];
      const montadores = [...new Set(ambs.map((a) => a.montador_id).filter(Boolean))].map((id) => dados.montador.get(id!)?.nome ?? '');
      const endereco = enderecoEmLinha(o);
      let bateu: string | null = null;
      if (combina(termo, [c?.nome, endereco])) bateu = null;
      else if (c && combina(termo, [c.telefone])) bateu = `Telefone: ${c.telefone}`;
      else if (c && combina(termo, [c.cpf])) bateu = `CPF: ${c.cpf}`;
      else if (montadores.some((m) => combina(termo, [m]))) bateu = `Montador: ${montadores.find((m) => combina(termo, [m]))}`;
      else if (ambs.some((a) => combina(termo, [a.nome]))) bateu = `Ambiente: ${ambs.find((a) => combina(termo, [a.nome]))!.nome}`;
      else if (!combina(termo, [c?.nome, c?.telefone, c?.cpf, endereco, ...montadores, ...ambs.map((a) => a.nome)])) continue;
      lista.push({ id: o.id, cliente: c?.nome ?? '', endereco, bateu, status: dados.status.get(o.id) });
    }
    return lista.sort((a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR')).slice(0, 50);
  }, [dados, termo]);

  const abrir = (id: string) => {
    onFechar();
    navigate(`/obras/${id}`);
  };

  return (
    <Janela titulo="Buscar obra" formato="central" onFechar={onFechar}>
      <div
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setAtivo((a) => Math.min(resultados.length - 1, a + 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setAtivo((a) => Math.max(0, a - 1));
          } else if (e.key === 'Enter' && resultados[ativo]) {
            e.preventDefault();
            abrir(resultados[ativo].id);
          }
        }}
      >
        <Campo
          rotulo="Buscar"
          rotuloOculto
          icone="buscar"
          type="search"
          placeholder="Cliente, telefone, CPF, endereço, montador ou ambiente"
          valor={termo}
          onMudar={(v) => {
            setTermo(v);
            setAtivo(0);
          }}
          role="combobox"
          aria-expanded={resultados.length > 0}
          aria-controls="resultados-busca"
          aria-activedescendant={resultados[ativo] ? `resultado-${resultados[ativo].id}` : undefined}
          aria-autocomplete="list"
          {...(computador ? { 'data-foco-inicial': true } : {})}
        />
        <p className="so-leitor" aria-live="polite">
          {termo.trim() ? `${resultados.length} ${resultados.length === 1 ? 'resultado' : 'resultados'}` : ''}
        </p>
        {termo.trim() && resultados.length === 0 && <p className={css.vazio}>Nada encontrado para "{termo}".</p>}
        <ul id="resultados-busca" role="listbox" aria-label="Resultados" className={css.lista}>
          {resultados.map((r, i) => (
            <li key={r.id} id={`resultado-${r.id}`} role="option" aria-selected={i === ativo} className={css.resultado} onClick={() => abrir(r.id)} onMouseEnter={() => setAtivo(i)}>
              <span className={css.linha1}>
                <span className={css.cliente}>{r.cliente}</span>
                {r.status && <SeloStatus status={r.status} compacto />}
              </span>
              <span className={css.detalhe}>{r.endereco}</span>
              {r.bateu && <span className={css.bateu}>{r.bateu}</span>}
            </li>
          ))}
        </ul>
      </div>
    </Janela>
  );
}
