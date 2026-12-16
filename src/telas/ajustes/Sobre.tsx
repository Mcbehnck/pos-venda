import { repo } from '../../app/repositorio';
import { useSessaoAtiva } from '../../app/sessao';
import { useComputador } from '../../app/tela';
import { Pagina, Secao } from '../Pagina';
import css from './ajustes.module.css';

export default function Sobre() {
  const { loja } = useSessaoAtiva();
  const computador = useComputador();
  return (
    <Pagina titulo="Sobre o app" voltar={computador ? undefined : '/ajustes'}>
      <Secao titulo="Esquadro">
        <div className={css.sobre}>
          <p>Pós-venda e montagem de móveis planejados.</p>
          <p>Loja: {loja.nome}</p>
          <p>Versão {__VERSAO__}</p>
          {repo.modo === 'demonstracao' && <p>Modo de demonstração: os dados ficam só neste aparelho e nada é enviado.</p>}
        </div>
      </Secao>
    </Pagina>
  );
}
