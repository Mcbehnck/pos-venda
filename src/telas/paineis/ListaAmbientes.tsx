import { useRef, useState } from 'react';
import type { Id, Montador } from '../../dominio/tipos';
import type { NovoAmbiente } from '../../dados/repositorio';
import { adicionarAmbiente, moverAmbiente, removerAmbiente, renomearAmbiente, renumerar, TIPOS_AMBIENTE } from '../../dominio/ambientes';
import { formatarData } from '../../dominio/datas';
import { novoId } from '../../dominio/ids';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Ficha, Fichas } from '../../interface/Escolhas';
import { Escolha } from '../../interface/Escolha';
import { Calendario } from '../../interface/Calendario';
import { Icone } from '../../interface/Icone';
import css from './ambientes.module.css';

interface Props {
  lista: NovoAmbiente[];
  onMudar: (l: NovoAmbiente[]) => void;
  montadores: readonly Montador[];
  /** permite interceptar a remoção (ex.: ambiente com fotos) */
  aoRemover?: (id: Id) => void;
  erro?: string | null;
}

export function novoAmbiente(nome: string, automatico: boolean): NovoAmbiente {
  return { id: novoId(), nome, ordem: 0, nome_automatico: automatico, montador_id: null, data_implantacao: null };
}

function NomeAmbiente({ a, onRenomear }: { a: NovoAmbiente; onRenomear: (nome: string) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <Campo
      rotulo="Nome do ambiente"
      rotuloOculto
      valor={texto ?? a.nome}
      onMudar={setTexto}
      onBlur={() => {
        if (texto !== null && texto.trim() !== a.nome) onRenomear(texto);
        setTexto(null);
      }}
    />
  );
}

/** Ambientes: tipos sugeridos ou nome livre, numeração automática, montador e implantação, reordenar arrastando ou com Subir/Descer. */
export function ListaAmbientes({ lista, onMudar, montadores, aoRemover, erro }: Props) {
  const [outro, setOutro] = useState('');
  const [escolher, setEscolher] = useState<{ id: Id; campo: 'montador' | 'implantacao' } | null>(null);
  const [arrastando, setArrastando] = useState<Id | null>(null);
  const itens = useRef(new Map<Id, HTMLLIElement>());
  const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem);
  const atual = escolher ? lista.find((a) => a.id === escolher.id) : undefined;
  const mudarUm = (id: Id, p: Partial<NovoAmbiente>) => onMudar(lista.map((a) => (a.id === id ? { ...a, ...p } : a)));

  function adicionarOutro() {
    if (!outro.trim()) return;
    onMudar(adicionarAmbiente(lista, novoAmbiente(outro.trim(), false)));
    setOutro('');
  }

  function moverArrastando(e: React.PointerEvent) {
    if (!arrastando) return;
    const alvo = ordenada.find((a) => {
      const r = itens.current.get(a.id)?.getBoundingClientRect();
      return r && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    if (!alvo || alvo.id === arrastando) return;
    const de = ordenada.findIndex((a) => a.id === arrastando);
    const para = ordenada.findIndex((a) => a.id === alvo.id);
    const nova = [...ordenada];
    const [item] = nova.splice(de, 1);
    nova.splice(para, 0, item!);
    onMudar(renumerar(nova.map((a, k) => ({ ...a, ordem: k }))));
  }

  return (
    <div className={css.ambientes}>
      <div>
        <p className={css.rotulo}>Adicionar ambiente</p>
        <Fichas rotulo="Tipos de ambiente">
          {TIPOS_AMBIENTE.map((t) => (
            <Ficha key={t} onClick={() => onMudar(adicionarAmbiente(lista, novoAmbiente(t, true)))}>
              + {t}
            </Ficha>
          ))}
        </Fichas>
        <div className={css.outro}>
          <Campo
            rotulo="Outro nome"
            valor={outro}
            onMudar={setOutro}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                adicionarOutro();
              }
            }}
          />
          <Botao variante="secundario" onClick={adicionarOutro} disabled={!outro.trim()}>
            Adicionar
          </Botao>
        </div>
      </div>

      {erro && (
        <p role="alert" className={css.erro}>
          <Icone nome="alerta" tamanho={18} /> {erro}
        </p>
      )}
      {ordenada.length === 0 ? (
        <p className={css.vazio}>Nenhum ambiente ainda. A obra precisa de pelo menos 1.</p>
      ) : (
        <ol className={css.lista} onPointerMove={moverArrastando} onPointerUp={() => setArrastando(null)} onPointerCancel={() => setArrastando(null)}>
          {ordenada.map((a, i) => (
            <li
              key={a.id}
              ref={(el) => {
                if (el) itens.current.set(a.id, el);
                else itens.current.delete(a.id);
              }}
              className={css.item}
              data-arrastando={arrastando === a.id || undefined}
            >
              <div className={css.linhaNome}>
                <span
                  className={css.alca}
                  aria-hidden="true"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    (e.currentTarget.parentElement?.parentElement?.parentElement as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
                    setArrastando(a.id);
                  }}
                >
                  <Icone nome="arrastar" tamanho={20} />
                </span>
                <NomeAmbiente a={a} onRenomear={(n) => onMudar(renomearAmbiente(lista, a.id, n))} />
                <BotaoIcone icone="acima" rotulo={`Subir ${a.nome}`} disabled={i === 0} onClick={() => onMudar(moverAmbiente(lista, a.id, -1))} />
                <BotaoIcone icone="abaixo" rotulo={`Descer ${a.nome}`} disabled={i === ordenada.length - 1} onClick={() => onMudar(moverAmbiente(lista, a.id, 1))} />
                <BotaoIcone icone="lixeira" rotulo={`Remover ${a.nome}`} onClick={() => (aoRemover ? aoRemover(a.id) : onMudar(removerAmbiente(lista, a.id)))} />
              </div>
              <div className={css.linhaCampos}>
                <CampoBotao
                  rotulo="Montador"
                  texto={montadores.find((m) => m.id === a.montador_id)?.nome ?? ''}
                  marcador="Sem montador"
                  onAbrir={() => setEscolher({ id: a.id, campo: 'montador' })}
                />
                <CampoBotao
                  rotulo="Implantação"
                  texto={formatarData(a.data_implantacao)}
                  marcador="Sem data"
                  icone="calendario"
                  onAbrir={() => setEscolher({ id: a.id, campo: 'implantacao' })}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      {escolher?.campo === 'montador' && atual && (
        <Escolha
          titulo={`Montador de ${atual.nome}`}
          opcoes={montadores.map((m) => ({ valor: m.id, rotulo: m.nome }))}
          valor={atual.montador_id}
          opcaoVazia="Sem montador"
          vazio="Nenhum montador cadastrado."
          busca
          onEscolher={(id) => mudarUm(atual.id, { montador_id: id })}
          onFechar={() => setEscolher(null)}
        />
      )}
      {escolher?.campo === 'implantacao' && atual && (
        <Calendario titulo={`Implantação de ${atual.nome}`} valor={atual.data_implantacao} onEscolher={(d) => mudarUm(atual.id, { data_implantacao: d })} onFechar={() => setEscolher(null)} />
      )}
    </div>
  );
}
