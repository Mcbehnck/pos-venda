/// <reference lib="webworker" />
import { comprimir } from './comprimir';

self.onmessage = async (e: MessageEvent<{ id: string; original: Blob }>) => {
  try {
    const r = await comprimir(e.data.original);
    self.postMessage({ id: e.data.id, ...r });
  } catch (erro) {
    self.postMessage({ id: e.data.id, erro: erro instanceof Error ? erro.message : String(erro) });
  }
};
