import { useEffect, useMemo, useRef, useState } from 'react';
import type { Id } from '../../dominio/tipos';
import { adicionarAmbiente, mesmoNome } from '../../dominio/ambientes';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useTela } from '../../app/tela';
import { Janela } from '../../interface/Janela';
import { Botao, BotaoIcone } from '../../interface/Botao';
import { Campo, CampoBotao } from '../../interface/Campo';
import { Escolha } from '../../interface/Escolha';
import { Ficha, Fichas } from '../../interface/Escolhas';
import { Icone } from '../../interface/Icone';
import { useSalvar } from '../salvar';
import { novoAmbiente } from './ListaAmbientes';
import css from './enviarFotos.module.css';

interface Escolhida {
  chave: string;
  arquivo: File;
  ambienteId: Id;
  legenda: string;
  url: string;
}

interface Props {
  obraId?: Id;
  ambienteId?: Id;
  arquivosIniciais?: File[];
  onFechar: () => void;
}

/** Enviar fotos: ambiente obrigatório, legenda opcional; as fotos entram na fila e são enviadas em segundo plano. */
export default function EnviarFotos({ obraId: obraInicial, ambienteId, arquivosIniciais, onFechar }: Props) {
  const dados = useDadosLoja();
  const tela = useTela();
  const avisar = useAvisos();
  const { salvando, erro, setErro, salvar } = useSalvar();
  const [obraId, setObraId] = useState<Id | null>(obraInicial ?? null);
  const [escolherObra, setEscolherObra] = useState(!obraInicial);
  const [ambiente, setAmbiente] = useState<Id | null>(ambienteId ?? null);
  const [legenda, setLegenda] = useState('');
  const [fotos, setFotos] = useState<Escolhida[]>([]);
  const [pendentes, setPendentes] = useState<File[]>(arquivosIniciais ?? []);
  const [novoNome, setNovoNome] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const galeria = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const ambientes = obraId ? dados?.ambientesDaObra.get(obraId) ?? [] : [];

  useEffect(() => {
    if (!ambiente && ambientes.length === 1) setAmbiente(ambientes[0]!.id);
  }, [ambiente, ambientes]);
  const urls = useRef(new Set<string>());
  useEffect(() => {
    const ativas = urls.current;
    return () => ativas.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function adicionar(arquivos: File[]) {
    const imagens = arquivos.filter((a) => a.type.startsWith('image/') || /\.(jpe?g|png|heic|webp)$/i.test(a.name));
    if (!imagens.length) return;
    if (!ambiente) {
      setPendentes((p) => [...p, ...imagens]);
      setErro('Escolha o ambiente das fotos.');
      return;
    }
    setErro(null);
    const novas = imagens.map((arquivo) => {
      const url = URL.createObjectURL(arquivo);
      urls.current.add(url);
      return { chave: crypto.randomUUID(), arquivo, ambienteId: ambiente, legenda: celular ? '' : legenda.trim(), url };
    });
    setFotos((lista) => [...lista, ...novas]);
  }
  // fotos escolhidas antes do ambiente entram assim que ele é escolhido
  useEffect(() => {
    if (ambiente && pendentes.length) {
      const p = pendentes;
      setPendentes([]);
      adicionar(p);
    }
  }, [ambiente]);

  async function criarAmbiente() {
    if (!obraId || !novoNome?.trim()) return;
    const existente = ambientes.find((a) => mesmoNome(a.nome, novoNome));
    if (existente) {
      setAmbiente(existente.id);
      setNovoNome(null);
      return;
    }
    setCriando(true);
    try {
      const atual = ambientes.map((a) => ({ id: a.id, nome: a.nome, ordem: a.ordem, nome_automatico: a.nome_automatico, montador_id: a.montador_id, data_implantacao: a.data_implantacao }));
      const novo = novoAmbiente(novoNome.trim(), false);
      await repo.salvarAmbientes(obraId, adicionarAmbiente(atual, novo), {});
      setAmbiente(novo.id);
      setNovoNome(null);
    } catch {
      setErro('Não foi possível criar o ambiente. Tente de novo.');
    } finally {
      setCriando(false);
    }
  }

  const porAmbiente = useMemo(() => {
    const m = new Map<Id, number>();
    for (const f of fotos) m.set(f.ambienteId, (m.get(f.ambienteId) ?? 0) + 1);
    return m;
  }, [fotos]);

  async function enviar() {
    if (!obraId || fotos.length === 0) return;
    const grupos = new Map<string, Escolhida[]>();
    for (const f of fotos) {
      const k = `${f.ambienteId}|${f.legenda.trim()}`;
      grupos.set(k, [...(grupos.get(k) ?? []), f]);
    }
    const ok = await salvar(async () => {
      for (const g of grupos.values()) {
        await repo.adicionarFotos(obraId, g[0]!.ambienteId, g[0]!.legenda.trim(), g.map((f) => ({ arquivo: f.arquivo, nome: f.arquivo.name })));
      }
    });
    if (ok) {
      const partes = [...porAmbiente].map(([id, n]) => `${ambientes.find((a) => a.id === id)?.nome ?? ''} ${n}`);
      avisar(`${fotos.length} ${fotos.length === 1 ? 'foto adicionada' : 'fotos adicionadas'}: ${partes.join(', ')}.`);
      onFechar();
    }
  }

  const obra = obraId ? dados?.obra.get(obraId) : undefined;
  const cliente = obra ? dados?.cliente.get(obra.cliente_id)?.nome ?? '' : '';
  const celular = tela === 'celular';

  return (
    <Janela
      titulo="Enviar fotos"
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={enviar} salvando={salvando} textoSalvando="Enviando…" disabled={fotos.length === 0}>
            {fotos.length === 0 ? 'Enviar' : fotos.length === 1 ? 'Enviar 1 foto' : `Enviar ${fotos.length} fotos`}
          </Botao>
        </>
      }
    >
      <div className={css.envio}>
        <CampoBotao rotulo="Obra" texto={cliente} marcador="Escolher obra" onAbrir={() => setEscolherObra(true)} />
        {obraId && (
          <div>
            <p className={css.rotulo} id="rotulo-ambiente">
              Ambiente
            </p>
            <Fichas rotulo="Ambiente das fotos">
              {ambientes.map((a) => (
                <Ficha key={a.id} ativa={ambiente === a.id} onClick={() => setAmbiente(a.id)} contagem={porAmbiente.get(a.id)}>
                  {a.nome}
                </Ficha>
              ))}
              <Ficha onClick={() => setNovoNome('')}>+ Novo ambiente</Ficha>
            </Fichas>
            {novoNome !== null && (
              <div className={css.novo}>
                <Campo rotulo="Nome do novo ambiente" valor={novoNome} onMudar={setNovoNome} />
                <Botao variante="secundario" onClick={criarAmbiente} salvando={criando} disabled={!novoNome.trim()}>
                  Criar
                </Botao>
              </div>
            )}
          </div>
        )}
        {!celular && <Campo rotulo="Legenda (opcional)" valor={legenda} onMudar={setLegenda} dica="Vale para as próximas fotos que você escolher." />}

        <input ref={galeria} type="file" accept="image/*" multiple hidden onChange={(e) => (adicionar([...(e.target.files ?? [])]), (e.target.value = ''))} />
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (adicionar([...(e.target.files ?? [])]), (e.target.value = ''))} />

        {celular ? (
          <div className={css.botoes}>
            {!ambiente && <p className={css.instrucao}>Escolha o ambiente para tirar a foto.</p>}
            <Botao variante="secundario" icone="galeria" onClick={() => galeria.current?.click()} disabled={!obraId}>
              Galeria
            </Botao>
            <Botao variante="principal" icone="camera" onClick={() => camera.current?.click()} disabled={!obraId || !ambiente || criando}>
              {fotos.length > 0 ? 'Tirar outra' : 'Tirar foto'}
            </Botao>
          </div>
        ) : (
          <div
            className={css.soltar}
            data-arrastando={arrastando || undefined}
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastando(false);
              adicionar([...e.dataTransfer.files]);
            }}
          >
            <Icone nome="galeria" tamanho={32} />
            <p>Arraste as fotos para cá</p>
            <Botao variante="secundario" onClick={() => galeria.current?.click()} disabled={!obraId}>
              Escolher arquivos
            </Botao>
          </div>
        )}

        {erro && (
          <p role="alert" className={css.erro}>
            <Icone nome="alerta" tamanho={18} /> {erro}
          </p>
        )}
        {pendentes.length > 0 && <p className={css.nota}>{pendentes.length === 1 ? '1 foto espera' : `${pendentes.length} fotos esperam`} a escolha do ambiente.</p>}

        {fotos.length > 0 && (
          <ul className={celular ? css.lista : css.grade} aria-label="Fotos escolhidas">
            {(celular ? [...fotos].reverse() : fotos).map((f, indice) => (
              <li key={f.chave}>
                <div className={css.miniatura}>
                  <img src={f.url} alt={`${f.arquivo.name}, ${ambientes.find((a) => a.id === f.ambienteId)?.nome ?? ''}`} />
                  <BotaoIcone
                    icone="fechar"
                    rotulo={`Tirar ${f.arquivo.name}`}
                    variante="secundario"
                    className={css.tirar}
                    onClick={() => {
                      URL.revokeObjectURL(f.url);
                      urls.current.delete(f.url);
                      setFotos((l) => l.filter((x) => x.chave !== f.chave));
                    }}
                  />
                </div>
                {celular && (
                  <Campo
                    rotulo="Legenda (opcional)"
                    dica={`Foto ${fotos.length - indice} · ${ambientes.find((a) => a.id === f.ambienteId)?.nome ?? ''}`}
                    valor={f.legenda}
                    onMudar={(texto) => setFotos((lista) => lista.map((item) => item === f ? { ...item, legenda: texto } : item))}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {escolherObra && dados && (
        <Escolha
          titulo="Escolha a obra"
          busca
          opcoes={dados.resumos
            .slice()
            .sort((a, b) => a.cliente.localeCompare(b.cliente, 'pt-BR'))
            .map((o) => ({ valor: o.id, rotulo: o.cliente, detalhe: [o.rua && `${o.rua}${o.numero ? `, ${o.numero}` : ''}`, o.bairro].filter(Boolean).join(' · ') }))}
          valor={obraId}
          vazio="Nenhuma obra cadastrada."
          onEscolher={(id) => {
            if (id && id !== obraId) {
              setObraId(id);
              setAmbiente(null);
              urls.current.forEach((url) => URL.revokeObjectURL(url));
              urls.current.clear();
              setFotos([]);
            }
          }}
          onFechar={() => setEscolherObra(false)}
        />
      )}
    </Janela>
  );
}
