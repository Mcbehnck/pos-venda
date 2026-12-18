import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import type { UsuarioDaLoja } from '../../dados/repositorio';
import { combina } from '../../dominio/texto';
import { mensagemDeErro } from '../../dados/erros';
import { repo } from '../../app/repositorio';
import { useAvisos } from '../../app/avisos';
import { useSessaoAtiva } from '../../app/sessao';
import { useComputador } from '../../app/tela';
import { Botao } from '../../interface/Botao';
import { Campo } from '../../interface/Campo';
import { Janela } from '../../interface/Janela';
import { Confirmacao } from '../../interface/Confirmacao';
import { Icone } from '../../interface/Icone';
import { Esqueleto, Vazio } from '../../interface/EstadoLista';
import { Pagina } from '../Pagina';
import { useSalvar } from '../salvar';
import css from './ajustes.module.css';
import cssForm from '../formulario.module.css';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Convidar({ onFechar, onConvidado }: { onFechar: () => void; onConvidado: () => void }) {
  const avisar = useAvisos();
  const { salvando, erro, salvar } = useSalvar();
  const [email, setEmail] = useState('');
  const [erroEmail, setErroEmail] = useState<string | null>(null);

  async function enviar() {
    if (!EMAIL.test(email.trim())) {
      setErroEmail('Digite um e-mail válido.');
      return;
    }
    const ok = await salvar(() => repo.convidarUsuario!(email.trim()));
    if (ok) {
      avisar('Convite enviado.');
      onConvidado();
      onFechar();
    }
  }

  return (
    <Janela
      titulo="Convidar pessoa"
      onFechar={onFechar}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="principal" onClick={enviar} salvando={salvando}>
            Enviar convite
          </Botao>
        </>
      }
    >
      <div className={css.formulario}>
        <Campo rotulo="E-mail" type="email" autoComplete="off" valor={email} onMudar={(v) => (setEmail(v), setErroEmail(null))} erro={erroEmail} dica="A pessoa recebe um link para criar a senha e entrar." />
        {erro && (
          <p role="alert" className={cssForm.erroGeral}>
            {erro}
          </p>
        )}
      </div>
    </Janela>
  );
}

/** Usuários da loja: só o responsável vê e usa. */
export default function Usuarios() {
  const { usuario } = useSessaoAtiva();
  const computador = useComputador();
  const avisar = useAvisos();
  const [lista, setLista] = useState<UsuarioDaLoja[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [convidando, setConvidando] = useState(false);
  const [alterando, setAlterando] = useState<UsuarioDaLoja | null>(null);
  const [cancelando, setCancelando] = useState<UsuarioDaLoja | null>(null);

  const carregar = useCallback(async () => {
    try {
      setLista(await repo.usuariosDaLoja!());
      setErro(null);
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  }, []);
  useEffect(() => {
    if (usuario.responsavel && repo.usuariosDaLoja) void carregar();
  }, [carregar, usuario.responsavel]);

  if (!usuario.responsavel || !repo.usuariosDaLoja) return <Navigate to="/ajustes" replace />;

  const filtrada = (lista ?? []).filter((u) => combina(busca, [u.nome, u.email]));

  async function reenviar(u: UsuarioDaLoja) {
    try {
      await repo.enviarLinkNovaSenha(u.email);
      avisar('Link enviado de novo.');
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    }
  }

  return (
    <Pagina
      titulo="Usuários"
      buscaLocal={{ valor: busca, onMudar: setBusca, placeholder: 'Nome ou e-mail', rotulo: 'Buscar usuário' }}
      voltar={computador ? undefined : '/ajustes'}
      largura={computador ? 'ampla' : 'normal'}
      adicionar={{ rotulo: 'Convidar pessoa', onClick: () => setConvidando(true) }}
    >
      <p className={css.nota}>Só quem você convida consegue entrar. Desative o acesso de quem saiu da equipe.</p>
      {erro ? (
        <p role="alert" className={cssForm.erroGeral}>
          <Icone nome="alerta" tamanho={18} /> {erro}
        </p>
      ) : !lista ? (
        <Esqueleto linhas={4} altura={64} />
      ) : lista.length === 0 ? (
        <Vazio texto="Nenhum usuário." />
      ) : filtrada.length === 0 ? (
        <Vazio texto={`Nada encontrado para "${busca}".`} />
      ) : (
        <ul className={css.lista}>
          {filtrada.map((u) => (
            <li key={u.id} className={css.linhaCadastro} style={{ opacity: u.ativo ? 1 : 0.6 }}>
              <span className={css.textos}>
                <span className={css.nome}>{u.nome || u.email}</span>
                <span className={css.detalhe}>
                  {u.nome && `${u.email} · `}
                  {u.responsavel ? 'Responsável' : !u.ativo ? 'Acesso desativado' : u.nome ? 'Equipe' : 'Convite pendente'}
                </span>
              </span>
              {!u.responsavel && u.id !== usuario.id && (
                <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {u.ativo && !u.nome && (
                    <Botao variante="secundario" compacto onClick={() => void reenviar(u)}>
                      Reenviar convite
                    </Botao>
                  )}
                  {u.ativo && !u.nome ? (
                    <Botao variante="secundario" compacto onClick={() => setCancelando(u)}>
                      Cancelar convite
                    </Botao>
                  ) : (
                    <Botao variante="secundario" compacto onClick={() => setAlterando(u)}>
                      {u.ativo ? 'Desativar' : 'Reativar'}
                    </Botao>
                  )}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {convidando && <Convidar onFechar={() => setConvidando(false)} onConvidado={() => void carregar()} />}
      {cancelando && (
        <Confirmacao
          titulo="Cancelar convite?"
          confirmar="Cancelar convite"
          perigo
          onFechar={() => setCancelando(null)}
          onConfirmar={async () => {
            await repo.cancelarConvite!(cancelando.id);
            avisar('Convite cancelado.');
            await carregar();
          }}
        >
          <p>O link enviado para {cancelando.email} deixa de funcionar. Você pode convidar de novo depois.</p>
        </Confirmacao>
      )}
      {alterando && (
        <Confirmacao
          titulo={alterando.ativo ? 'Desativar acesso?' : 'Reativar acesso?'}
          confirmar={alterando.ativo ? 'Desativar' : 'Reativar'}
          perigo={alterando.ativo}
          onFechar={() => setAlterando(null)}
          onConfirmar={async () => {
            await repo.alterarAcessoUsuario!(alterando.id, !alterando.ativo);
            avisar(alterando.ativo ? 'Acesso desativado.' : 'Acesso reativado.');
            await carregar();
          }}
        >
          <p>{alterando.ativo ? `${alterando.nome || alterando.email} não vai mais conseguir entrar. Os dados que a pessoa lançou continuam na loja.` : `${alterando.nome || alterando.email} volta a conseguir entrar.`}</p>
        </Confirmacao>
      )}
    </Pagina>
  );
}
