import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { repo } from '../../app/repositorio';
import { useSessao } from '../../app/sessao';
import { useAvisos } from '../../app/avisos';
import { useComputador } from '../../app/tela';
import { useContagensGerais } from '../../dados/consultas/dadosLoja';
import { SeletorTema } from '../../interface/SeletorTema';
import { SeletorFonte } from '../../interface/SeletorFonte';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { Botao } from '../../interface/Botao';
import { Confirmacao } from '../../interface/Confirmacao';
import { Pagina, Secao } from '../Pagina';
import css from './ajustes.module.css';

function Item({ para, icone, nome, contagem }: { para: string; icone: NomeIcone; nome: string; contagem?: number }) {
  return (
    <li>
      <Link to={para} className={css.item}>
        <Icone nome={icone} />
        <span>{nome}</span>
        {contagem !== undefined && <span className={css.itemMenuContagem}>{contagem}</span>}
        <Icone nome="avancar" tamanho={20} className={css.seta} />
      </Link>
    </li>
  );
}

export function useSair() {
  const { definir } = useSessao();
  const navigate = useNavigate();
  return async () => {
    await repo.sair();
    definir(null);
    navigate('/entrar', { replace: true });
  };
}

export default function Ajustes() {
  const sair = useSair();
  const avisar = useAvisos();
  const computador = useComputador();
  const contagens = useContagensGerais();
  const [confirmar, setConfirmar] = useState<'restaurar' | 'apagar' | null>(null);
  const demo = repo.modo === 'demonstracao';
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

  const dados = (
    <>
      {demo && (
        <Secao titulo="Teste de fontes">
          <p className={css.nota}>Alterne temporariamente entre opções para comparar a leitura.</p>
          <SeletorFonte />
        </Secao>
      )}
      {demo && (
        <Secao titulo="Modo de demonstração">
          <p className={css.nota}>Os dados ficam só neste aparelho.</p>
          {computador && contagens && (
            <p className={css.nota}>
              Hoje: {plural(contagens.obras, 'obra', 'obras')}, {plural(contagens.clientes, 'cliente', 'clientes')}, {plural(contagens.montadores, 'montador', 'montadores')} e {plural(contagens.fotos, 'foto', 'fotos')}.
            </p>
          )}
          <div className={css.botoes}>
            <Botao variante="secundario" onClick={() => setConfirmar('restaurar')}>
              Restaurar dados de exemplo
            </Botao>
            <Botao variante="perigo" onClick={() => setConfirmar('apagar')}>
              Apagar todos os dados
            </Botao>
          </div>
        </Secao>
      )}
    </>
  );

  if (computador && !demo) return <Navigate to="/ajustes/clientes" replace />;

  return (
    <Pagina titulo={computador ? 'Dados de demonstração' : 'Ajustes'} largura={computador ? 'ampla' : 'normal'}>
      {computador ? (
        <div className={css.duasColunas}>
          <div>{dados}</div>
        </div>
      ) : (
        <>
          <div className={css.temaCelular}>
            <span className={css.temaRotulo} aria-hidden="true">
              Tema
            </span>
            <SeletorTema />
          </div>
          <Secao titulo="Cadastros">
            <ul className={css.lista}>
              <Item para="/ajustes/clientes" icone="obras" nome="Clientes" contagem={contagens?.clientes} />
              <Item para="/ajustes/montadores" icone="montador" nome="Montadores" contagem={contagens?.montadores} />
            </ul>
          </Secao>
          <Secao titulo="Você">
            <ul className={css.lista}>
              <Item para="/ajustes/conta" icone="cadeado" nome="Conta" />
              <Item para="/ajustes/sobre" icone="marca" nome="Sobre o app" />
              <li>
                <button type="button" className={[css.item, css.sairMenu].join(' ')} onClick={() => void sair()}>
                  <Icone nome="sair" />
                  <span>Sair</span>
                </button>
              </li>
            </ul>
          </Secao>
          {dados}
        </>
      )}
      {confirmar === 'restaurar' && (
        <Confirmacao
          titulo="Restaurar dados de exemplo?"
          confirmar="Restaurar"
          perigo
          onFechar={() => setConfirmar(null)}
          onConfirmar={async () => {
            await repo.restaurarExemplo?.();
            avisar('Dados de exemplo restaurados.');
          }}
        >
          <p>Tudo o que foi cadastrado neste aparelho será trocado pelos dados de exemplo. Não dá para desfazer.</p>
        </Confirmacao>
      )}
      {confirmar === 'apagar' && (
        <Confirmacao
          titulo="Apagar todos os dados?"
          confirmar="Apagar tudo"
          perigo
          onFechar={() => setConfirmar(null)}
          onConfirmar={async () => {
            await repo.apagarTudo?.();
            avisar('Todos os dados foram apagados.');
          }}
        >
          {contagens && (
            <p>
              Serão apagados {plural(contagens.obras, 'obra', 'obras')}, {plural(contagens.clientes, 'cliente', 'clientes')}, {plural(contagens.montadores, 'montador', 'montadores')} e{' '}
              {plural(contagens.fotos, 'foto', 'fotos')}.
            </p>
          )}
          <p>Não dá para desfazer.</p>
        </Confirmacao>
      )}
    </Pagina>
  );
}
