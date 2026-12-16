/** Lê DateTimeOriginal (ou DateTime) do EXIF de um JPEG. Devolve carimbo ISO sem fuso (hora local) ou null. */
export function lerDataExif(buf: ArrayBuffer): string | null {
  const v = new DataView(buf);
  if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return null;
  let pos = 2;
  while (pos + 4 < v.byteLength) {
    const marcador = v.getUint16(pos);
    const tamanho = v.getUint16(pos + 2);
    if (marcador === 0xffe1 && v.getUint32(pos + 4) === 0x45786966) return lerTiff(v, pos + 10);
    if ((marcador & 0xff00) !== 0xff00) return null;
    pos += 2 + tamanho;
  }
  return null;
}

function lerTiff(v: DataView, ini: number): string | null {
  if (ini + 8 > v.byteLength) return null;
  const le = v.getUint16(ini) === 0x4949;
  const u16 = (o: number) => v.getUint16(o, le);
  const u32 = (o: number) => v.getUint32(o, le);
  const lerIfd = (off: number): Map<number, number> => {
    const tags = new Map<number, number>();
    const base = ini + off;
    if (base + 2 > v.byteLength) return tags;
    const n = u16(base);
    for (let i = 0; i < n; i++) {
      const e = base + 2 + i * 12;
      if (e + 12 > v.byteLength) break;
      tags.set(u16(e), e);
    }
    return tags;
  };
  const texto = (entrada: number | undefined): string | null => {
    if (entrada === undefined) return null;
    const qtd = u32(entrada + 4);
    const off = qtd > 4 ? ini + u32(entrada + 8) : entrada + 8;
    if (off + qtd > v.byteLength) return null;
    let s = '';
    for (let i = 0; i < qtd - 1; i++) s += String.fromCharCode(v.getUint8(off + i));
    return s;
  };
  const ifd0 = lerIfd(u32(ini + 4));
  const exifPtr = ifd0.get(0x8769);
  let bruto: string | null = null;
  if (exifPtr !== undefined) bruto = texto(lerIfd(u32(exifPtr + 8)).get(0x9003));
  bruto ??= texto(ifd0.get(0x0132));
  const m = bruto?.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m || m[1] === '0000') return null;
  return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
}
