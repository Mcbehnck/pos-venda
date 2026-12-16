import { useEffect, useRef, useState } from 'react';
import type { Foto } from '../../dominio/tipos';
import { formatarData, dataDoCarimbo } from '../../dominio/datas';
import { useDadosLoja } from '../../dados/consultas/dadosLoja';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { mensagemDeErro } from '../../dados/erros';
import { Janela } from '../../interface/Janela';
import { Icone } from '../../interface/Icone';
import { Escolha } from '../../interface/Escolha';
import { Confirmacao } from '../../interface/Confirmacao';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import css from './visualizador.module.css';

const ESCALA_MAX = 4;

function useUrl(foto: Foto | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    setUrl(null);
    if (foto) void repo.urlDaFoto(foto, false).then((u) => vivo && setUrl(u));
    return () => {
      vivo = false;
    };
  }, [foto]);
  return url;
}

function nomeArquivo(f: Foto, cliente: string, ambiente: string) {
  const base = `${cliente} ${ambiente} ${f.id.slice(0, 6)}`.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-');
  return `${base}.jpg`;
}

/** Visualizador em tela cheia: zoom (pinça, roda, duplo toque), arrastar, passar fotos, ações no menu. */
export default function Visualizador({ fotos, inicial, onFechar }: { fotos: Foto[]; inicial: number; onFechar: () => void }) {
  const dados = useDadosLoja();
  const avisar = useAvisos();
  const [excluidas, setExcluidas] = useState<Set<string>>(new Set());
  const lista = fotos.map((f) => dados?.fotos.find((x) => x.id === f.id) ?? f).filter((f) => !excluidas.has(f.id));
  const [indice, setIndice] = useState(Math.min(inicial, lista.length - 1));
  const i = Math.min(indice, lista.length - 1);
  const foto = lista[i];
  const url = useUrl(foto);
  useUrl(lista[i - 1]);
  useUrl(lista[i + 1]);
  const [zoom, setZoom] = useState({ s: 1, x: 0, y: 0 });
  const [menu, setMenu] = useState(false);
  const [acao, setAcao] = useState<'ambiente' | 'legenda' | 'excluir' | null>(null);
  const [legenda, setLegenda] = useState('');
  const [salvandoLegenda, setSalvandoLegenda] = useState(false);
  const teclasRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  const ponteiros = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<{ dist?: number; s0?: number; inicio?: { x: number; y: number }; z0?: typeof zoom; ultimoToque?: number }>({});

  useEffect(() => setZoom({ s: 1, x: 0, y: 0 }), [i]);
  useEffect(() => {
    if (lista.length === 0) onFechar();
  }, [lista.length, onFechar]);
  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => teclasRef.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, []);

  if (!foto) return null;
  const obra = dados?.obra.get(foto.obra_id);
  const cliente = dados?.cliente.get(obra?.cliente_id ?? '')?.nome ?? '';
  const ambiente = dados?.ambiente.get(foto.ambiente_id)?.nome ?? '';
  const ambientesObra = dados?.ambientesDaObra.get(foto.obra_id) ?? [];
  const ir = (d: number) => setIndice((x) => Math.max(0, Math.min(lista.length - 1, Math.min(x, lista.length - 1) + d)));
  const escalar = (s: number) => setZoom((z) => (s <= 1 ? { s: 1, x: 0, y: 0 } : { ...z, s: Math.min(ESCALA_MAX, s) }));

  teclasRef.current = teclas;
  function teclas(e: KeyboardEvent) {
    if (acao || menu) return;
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) return;
    if (e.key === 'ArrowLeft') ir(-1);
    else if (e.key === 'ArrowRight') ir(1);
    else if (e.key === '+' || e.key === '=') escalar(zoom.s * 1.5);
    else if (e.key === '-') escalar(zoom.s / 1.5);
  }

  function baixo(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...ponteiros.current.values()];
    if (ps.length === 2) gesto.current = { dist: Math.hypot(ps[0]!.x - ps[1]!.x, ps[0]!.y - ps[1]!.y), s0: zoom.s };
    else gesto.current = { ...gesto.current, inicio: { x: e.clientX, y: e.clientY }, z0: zoom };
  }
  function mover(e: React.PointerEvent) {
    if (!ponteiros.current.has(e.pointerId)) return;
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const ps = [...ponteiros.current.values()];
    const g = gesto.current;
    if (ps.length === 2 && g.dist && g.s0) {
      escalar((g.s0 * Math.hypot(ps[0]!.x - ps[1]!.x, ps[0]!.y - ps[1]!.y)) / g.dist);
    } else if (ps.length === 1 && g.inicio && g.z0 && g.z0.s > 1) {
      setZoom({ ...g.z0, x: g.z0.x + e.clientX - g.inicio.x, y: g.z0.y + e.clientY - g.inicio.y });
    }
  }
  function cima(e: React.PointerEvent) {
    const g = gesto.current;
    const eraUm = ponteiros.current.size === 1;
    ponteiros.current.delete(e.pointerId);
    if (!eraUm || !g.inicio) return;
    const dx = e.clientX - g.inicio.x;
    const dy = e.clientY - g.inicio.y;
    if (zoom.s === 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
      ir(dx < 0 ? 1 : -1);
      return;
    }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const agora = Date.now();
      if (g.ultimoToque && agora - g.ultimoToque < 300) {
        escalar(zoom.s > 1 ? 1 : 2.5);
        gesto.current.ultimoToque = 0;
      } else gesto.current.ultimoToque = agora;
    }
  }

  async function blobAtual(): Promise<Blob | null> {
    if (!url) return null;
    return (await fetch(url)).blob();
  }
  async function baixar() {
    setMenu(false);
    const b = await blobAtual();
    if (!b || !foto) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = nomeArquivo(foto, cliente, ambiente);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function compartilhar() {
    setMenu(false);
    const b = await blobAtual();
    if (!b || !foto) return;
    const arquivo = new File([b], nomeArquivo(foto, cliente, ambiente), { type: 'image/jpeg' });
    try {
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], title: `${cliente} · ${ambiente}` });
      else await baixar();
    } catch {
      /* compartilhamento cancelado */
    }
  }
  async function salvarLegenda() {
    if (!foto) return;
    setSalvandoLegenda(true);
    try {
      await repo.alterarFoto({ id: foto.id, ambiente_id: foto.ambiente_id, legenda: legenda.trim() });
      avisar('Legenda salva.');
      setAcao(null);
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    } finally {
      setSalvandoLegenda(false);
    }
  }

  const itensMenu: { rotulo: string; icone: Parameters<typeof Icone>[0]['nome']; fazer: () => void; perigo?: boolean }[] = [
    ...(typeof navigator.share === 'function' ? [{ rotulo: 'Compartilhar', icone: 'compartilhar' as const, fazer: () => void compartilhar() }] : []),
    { rotulo: 'Baixar', icone: 'baixar', fazer: () => void baixar() },
    { rotulo: 'Trocar ambiente', icone: 'obras', fazer: () => (setMenu(false), setAcao('ambiente')) },
    { rotulo: 'Editar legenda', icone: 'editar', fazer: () => (setMenu(false), setLegenda(foto.legenda), setAcao('legenda')) },
    { rotulo: 'Excluir', icone: 'lixeira', fazer: () => (setMenu(false), setAcao('excluir')), perigo: true },
  ];

  return (
    <Janela titulo={`Foto ${i + 1} de ${lista.length}`} formato="tela" semCabecalho onFechar={menu ? () => setMenu(false) : onFechar} classeCorpo={css.corpo}>
      <div className={css.visor}>
        <div className={css.topo}>
          <button type="button" className={css.botao} aria-label="Fechar" onClick={onFechar}>
            <Icone nome="fechar" />
          </button>
          <p className={css.posicao} aria-live="polite">
            {i + 1} de {lista.length}
          </p>
          <div className={css.menuArea}>
            <button type="button" className={css.botao} aria-label="Mais ações" aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu((m) => !m)}>
              <Icone nome="menu" />
            </button>
            {menu && (
              <ul className={css.menu}>
                {itensMenu.map((it) => (
                  <li key={it.rotulo}>
                    <button type="button" className={css.menuItem} data-perigo={it.perigo || undefined} onClick={it.fazer}>
                      <Icone nome={it.icone} tamanho={20} /> {it.rotulo}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div
          className={css.palco}
          onPointerDown={baixo}
          onPointerMove={mover}
          onPointerUp={cima}
          onPointerCancel={cima}
          onWheel={(e) => escalar(zoom.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15))}
          onDoubleClick={() => escalar(zoom.s > 1 ? 1 : 2.5)}
        >
          {url ? (
            <img
              src={url}
              alt={[foto.legenda, ambiente, cliente].filter(Boolean).join(', ')}
              className={css.imagem}
              draggable={false}
              style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.s})` }}
            />
          ) : (
            <span className={css.carregando}>Carregando…</span>
          )}
        </div>

        <button type="button" className={[css.seta, css.anterior].join(' ')} aria-label="Foto anterior" onClick={() => ir(-1)} disabled={i === 0}>
          <Icone nome="voltar" />
        </button>
        <button type="button" className={[css.seta, css.seguinte].join(' ')} aria-label="Próxima foto" onClick={() => ir(1)} disabled={i === lista.length - 1}>
          <Icone nome="avancar" />
        </button>
        <div className={css.zoom}>
          <button type="button" className={css.botao} aria-label="Diminuir zoom" onClick={() => escalar(zoom.s / 1.5)} disabled={zoom.s === 1}>
            <Icone nome="zoomMenos" />
          </button>
          <button type="button" className={css.botao} aria-label="Aumentar zoom" onClick={() => escalar(zoom.s * 1.5)} disabled={zoom.s >= ESCALA_MAX}>
            <Icone nome="zoomMais" />
          </button>
        </div>

        <div className={css.rodape}>
          {foto.legenda && <p className={css.legenda}>{foto.legenda}</p>}
          <p>
            {cliente} · {ambiente}
          </p>
          <p className={css.meta}>
            {foto.autor_nome} · {formatarData(dataDoCarimbo(foto.tirada_em ?? foto.criada_em))}
          </p>
        </div>
      </div>

      {acao === 'ambiente' && (
        <Escolha
          titulo="Trocar ambiente"
          opcoes={ambientesObra.map((a) => ({ valor: a.id, rotulo: a.nome }))}
          valor={foto.ambiente_id}
          onEscolher={(id) => {
            if (!id || id === foto.ambiente_id) return;
            repo
              .alterarFoto({ id: foto.id, ambiente_id: id, legenda: foto.legenda })
              .then(() => avisar(`Foto movida para ${dados?.ambiente.get(id)?.nome ?? ''}.`))
              .catch((e) => avisar(mensagemDeErro(e), { tipo: 'erro' }));
          }}
          onFechar={() => setAcao(null)}
        />
      )}
      {acao === 'legenda' && (
        <Janela
          titulo="Editar legenda"
          formato="folha"
          onFechar={() => setAcao(null)}
          rodape={
            <>
              <Botao variante="secundario" onClick={() => setAcao(null)}>
                Cancelar
              </Botao>
              <Botao variante="principal" onClick={salvarLegenda} salvando={salvandoLegenda}>
                Salvar
              </Botao>
            </>
          }
        >
          <Campo rotulo="Legenda" valor={legenda} onMudar={setLegenda} />
        </Janela>
      )}
      {acao === 'excluir' && (
        <Confirmacao
          titulo="Excluir esta foto?"
          confirmar="Excluir foto"
          perigo
          onFechar={() => setAcao(null)}
          onConfirmar={async () => {
            await repo.excluirFoto(foto.id);
            setExcluidas((s) => new Set(s).add(foto.id));
            avisar('Foto excluída.');
          }}
        >
          <p>Não dá para desfazer.</p>
        </Confirmacao>
      )}
    </Janela>
  );
}
