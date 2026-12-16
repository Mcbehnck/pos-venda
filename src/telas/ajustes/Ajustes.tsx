import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { repo } from '../../app/repositorio';
import { useSessao } from '../../app/sessao';
import { useAvisos } from '../../app/avisos';
import { definirTema, useTema, type PreferenciaTema } from '../../app/tema';
import { useComputador } from '../../app/tela';
import { useContagensGerais } from '../../dados/consultas/dadosLoja';
import { Segmentado } from '../../interface/Escolhas';
import { Icone, type NomeIcone } from '../../interface/Icone';
import { Botao } from '../../interface/Botao';
import { Confirmacao } from '../../interface/Confirmacao';
import { Pagina, Secao } from '../Pagina';
import css from './ajustes.module.css';

function Item({ para, icone, nome }: { para: string; icone: NomeIcone; nome: string }) {
  return (
    <li>
      <Link to={para} className={css.item}>
        <Icone nome={icone} />
        <span>{nome}</span>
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
  const { preferencia } = useTema();
  const sair = useSair();
  const avisar = useAvisos();
  const computador = useComputador();
  const contagens = useContagensGerais();
  const [confirmar, setConfirmar] = useState<'restaurar' | 'apagar' | null>(null);
  const demo = repo.modo === 'demonstracao';
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

  const tema = (
    <>
      <Secao titulo="Aparência">
        <Segmentado<PreferenciaTema>
          rotulo="Tema"
          opcoes={[
            { valor: 'claro', rotulo: 'Claro' },
            { valor: 'escuro', rotulo: 'Escuro' },
            { valor: 'sistema', rotulo: 'Sistema' },
          ]}
          valor={preferencia}
          onMudar={definirTema}
        />
      </Secao>
    </>
  );
  const dados = (
    <>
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

  return (
    <Pagina titulo={computador ? 'Aparência e dados' : 'Ajustes'} largura={computador ? 'ampla' : 'normal'}>
      {computador ? (
        <div className={css.duasColunas}>
          <div>{tema}</div>
          <div>{dados}</div>
        </div>
      ) : (
        <>
          {tema}
          <Secao titulo="Cadastros e conta">
            <ul className={css.lista}>
              <Item para="/ajustes/clientes" icone="obras" nome="Clientes" />
              <Item para="/ajustes/montadores" icone="montador" nome="Montadores" />
              <Item para="/ajustes/conta" icone="cadeado" nome="Conta" />
              <Item para="/ajustes/sobre" icone="marca" nome="Sobre o app" />
              <li>
                <button type="button" className={css.item} onClick={() => void sair()}>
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
