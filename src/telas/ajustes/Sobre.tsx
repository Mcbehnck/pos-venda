import { aplicarAtualizacao, useAtualizacao, verificarAtualizacoes } from '../../app/pwa';
import { Botao } from '../../interface/Botao';
import { repo } from '../../app/repositorio';
import { useSessaoAtiva } from '../../app/sessao';
import { useComputador } from '../../app/tela';
import { Pagina, Secao } from '../Pagina';
import css from './ajustes.module.css';

export default function Sobre() {
  const { loja } = useSessaoAtiva();
  const estado = useAtualizacao();
  const pronta = estado === 'pronta' || estado === 'abas';
  const mensagem = {
    inicial: '',
    verificando: 'Verificando atualizações…',
    atual: 'O app está atualizado.',
    pronta: 'Nova versão disponível. Salve suas alterações antes de recarregar.',
    ativando: 'Atualizando…',
    abas: 'Feche as outras abas do Topus e tente novamente.',
    erro: 'Não foi possível atualizar. Confira a conexão e tente novamente.',
    indisponivel: 'Este navegador não permite verificar atualizações do app.',
  }[estado];
  const computador = useComputador();
  return (
    <Pagina semBusca titulo="Sobre o app" voltar={computador ? undefined : '/ajustes'}>
      <Secao titulo="Topus">
        <div className={css.sobre}>
          <p>Pós-venda e montagem de móveis planejados.</p>
          <p>Loja: {loja.nome}</p>
          <p>Versão {__VERSAO__}</p>
          {repo.modo === 'demonstracao' && <p>Modo de demonstração: os dados ficam só neste aparelho e nada é enviado.</p>}
        </div>
      </Secao>
      <Secao titulo="Atualizações">
        <div className={css.sobre}>
          <Botao
            largo
            disabled={estado === 'verificando' || estado === 'ativando'}
            onClick={() => pronta ? aplicarAtualizacao() : void verificarAtualizacoes()}
          >
            {pronta ? 'Atualizar e recarregar' : 'Verificar atualizações'}
          </Botao>
          <p role="status">{mensagem}</p>
        </div>
      </Secao>
    </Pagina>
  );
}
