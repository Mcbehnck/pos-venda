import { useState } from 'react';
import { repo } from '../../app/repositorio';
import { useSessao, useSessaoAtiva } from '../../app/sessao';
import { useAvisos } from '../../app/avisos';
import { mensagemDeErro } from '../../dados/erros';
import { iniciais } from '../../dominio/texto';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { useComputador } from '../../app/tela';
import { Pagina, Secao } from '../Pagina';
import { LogoLoja } from '../LogoLoja';
import { useSalvar } from '../salvar';
import { useSair } from './Ajustes';
import css from './ajustes.module.css';
import cssForm from '../formulario.module.css';

const NOMES_COR = ['Grafite', null, 'Roxo', 'Vermelho', 'Marrom', 'Verde', 'Verde-azulado', 'Azul'];

export default function Conta() {
  const computador = useComputador();
  const { usuario, loja } = useSessaoAtiva();
  const { atualizar } = useSessao();
  const avisar = useAvisos();
  const sair = useSair();
  const [nome, setNome] = useState(usuario.nome);
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const salvarNome = useSalvar();
  const salvarSenha = useSalvar();

  async function mudarCor(cor: number) {
    try {
      await repo.alterarCorAvatar(cor);
      await atualizar();
    } catch (e) {
      avisar(mensagemDeErro(e), { tipo: 'erro' });
    }
  }

  return (
    <Pagina semBusca titulo="Conta" voltar={computador ? undefined : '/ajustes'} largura={computador ? 'ampla' : 'normal'}>
      <div className={css.duasColunas}>
        <div>
          <Secao titulo="Perfil">
            <div className={css.formulario}>
              <Campo rotulo="Nome" autoComplete="name" valor={nome} onMudar={setNome} erro={salvarNome.erro} />
              <div>
                <Botao
                  variante="principal"
                  salvando={salvarNome.salvando}
                  disabled={!nome.trim() || nome.trim() === usuario.nome}
                  onClick={async () => {
                    if (await salvarNome.salvar(() => repo.alterarNome(nome))) {
                      await atualizar();
                      avisar('Nome salvo.');
                    }
                  }}
                >
                  Salvar nome
                </Botao>
              </div>
            </div>
            <h3 className={css.avatarTitulo}>Cor do avatar</h3>
            <div role="radiogroup" aria-label="Cor do avatar" className={css.cores}>
              {NOMES_COR.map((n, i) => n && (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={(usuario.cor_avatar === 1 ? 7 : usuario.cor_avatar) === i}
                  aria-label={n}
                  className={css.cor}
                  style={{ background: `var(--avatar-${i})` }}
                  onClick={() => void mudarCor(i)}
                >
                  {iniciais(usuario.nome || usuario.email)}
                </button>
              ))}
            </div>
          </Secao>
          <Secao titulo="Empresa vinculada">
            {(loja.logo_clara || loja.logo_escura) && <LogoLoja />}
            <p style={{ overflowWrap: 'anywhere' }}>{loja.nome}</p>
          </Secao>
        </div>
        <div>
          <Secao titulo="E-mail">
            <p className={css.emailConta}>{usuario.email}</p>
          </Secao>
          <Secao titulo="Alterar senha">
            <form
              className={css.formulario}
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                if (await salvarSenha.salvar(() => repo.alterarSenha(atual, nova))) {
                  setAtual('');
                  setNova('');
                  avisar('Senha alterada.');
                }
              }}
            >
              <Campo rotulo="Senha atual" senha autoComplete="current-password" valor={atual} onMudar={setAtual} />
              <Campo rotulo="Senha nova" senha autoComplete="new-password" valor={nova} onMudar={setNova} />
              {salvarSenha.erro && (
                <p role="alert" className={cssForm.erroGeral}>
                  {salvarSenha.erro}
                </p>
              )}
              <div>
                <Botao type="submit" variante="secundario" salvando={salvarSenha.salvando}>
                  Alterar senha
                </Botao>
              </div>
            </form>
          </Secao>
          {!computador && (
            <Secao titulo="Sair">
              <Botao variante="secundario" icone="sair" onClick={() => void sair()}>
                Sair
              </Botao>
            </Secao>
          )}
        </div>
      </div>
    </Pagina>
  );
}
