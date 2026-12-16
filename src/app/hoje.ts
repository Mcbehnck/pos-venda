import { useEffect, useState } from 'react';
import { hojeData } from '../dominio/datas';

/** Data de hoje, atualizada sozinha ao virar o dia. */
export function useHoje(): string {
  const [hoje, setHoje] = useState(hojeData);
  useEffect(() => {
    const t = setInterval(() => setHoje(hojeData()), 60_000);
    return () => clearInterval(t);
  }, []);
  return hoje;
}
