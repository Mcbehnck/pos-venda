import { banco, type ItemFilaFoto } from '../banco';
import { lerDataExif } from './exif';
import { comprimirFoto } from './compressor';

/** Quem efetivamente envia a foto comprimida (demonstração ou Supabase). Deve ser idempotente pelo id. */
export interface Enviador {
  enviar(item: ItemFilaFoto & { comprimida: Blob; miniatura: Blob }, progresso: (p: number) => void): Promise<void>;
}

export const MAX_ENVIOS_SIMULTANEOS = 3;

let enviador: Enviador | null = null;
const emAndamento = new Set<string>();
let agendado = false;

export function configurarEnviador(e: Enviador) {
  enviador = e;
  void retomarFila();
}

const online = () => typeof navigator === 'undefined' || navigator.onLine;

/** Retoma a fila: ao abrir o app, ao voltar o sinal e ao adicionar fotos. */
export async function retomarFila(): Promise<void> {
  if (agendado) return;
  agendado = true;
  queueMicrotask(async () => {
    agendado = false;
    // itens interrompidos (app fechado no meio) voltam para a fila
    const interrompidos = await banco.filaFotos.where('estado').anyOf('comprimindo', 'enviando').toArray();
    for (const i of interrompidos) if (!emAndamento.has(i.id)) await banco.filaFotos.update(i.id, { estado: 'na_fila', progresso: 0 });
    await processar();
  });
}

async function processar(): Promise<void> {
  if (!enviador) return;
  const vagas = MAX_ENVIOS_SIMULTANEOS - emAndamento.size;
  if (vagas <= 0) return;
  const proximos = (await banco.filaFotos.where('estado').equals('na_fila').sortBy('criada_em'))
    .filter((i) => !emAndamento.has(i.id))
    .slice(0, vagas);
  for (const item of proximos) void processarItem(item);
}

async function processarItem(item: ItemFilaFoto): Promise<void> {
  emAndamento.add(item.id);
  try {
    let { comprimida, miniatura, tirada_em } = item;
    if (!comprimida || !miniatura) {
      await banco.filaFotos.update(item.id, { estado: 'comprimindo', erro: null });
      if (tirada_em === null) {
        try {
          tirada_em = lerDataExif(await item.original.slice(0, 256 * 1024).arrayBuffer());
        } catch {
          tirada_em = null;
        }
      }
      const r = await comprimirFoto(item.id, item.original);
      comprimida = r.foto;
      miniatura = r.miniatura;
      await banco.filaFotos.update(item.id, { comprimida, miniatura, tirada_em });
    }
    if (!online()) {
      await banco.filaFotos.update(item.id, { estado: 'na_fila' });
      return;
    }
    await banco.filaFotos.update(item.id, { estado: 'enviando', progresso: 0 });
    await enviador!.enviar({ ...item, comprimida, miniatura, tirada_em }, (p) => {
      void banco.filaFotos.update(item.id, { progresso: Math.round(p * 100) });
    });
    // enviada: sai da fila (a foto já está na galeria)
    await banco.filaFotos.delete(item.id);
  } catch (erro) {
    if (!online()) await banco.filaFotos.update(item.id, { estado: 'na_fila', progresso: 0 });
    else await banco.filaFotos.update(item.id, { estado: 'falhou', erro: erro instanceof Error ? erro.message : String(erro) });
  } finally {
    emAndamento.delete(item.id);
    void processar();
  }
}

export async function reenviar(id: string) {
  await banco.filaFotos.update(id, { estado: 'na_fila', erro: null, progresso: 0 });
  void retomarFila();
}

export async function descartar(id: string) {
  await banco.filaFotos.delete(id);
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void retomarFila());
}
