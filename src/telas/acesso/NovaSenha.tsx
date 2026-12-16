import { useState } from 'react';
import { useNavigate } from 'react-router';
import { repo } from '../../app/repositorio';
import { mensagemDeErro } from '../../dados/erros';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { MarcaEsquadro } from './MarcaEsquadro';
import css from './acesso.module.css';

/** Aberta pelo link recebido por e-mail. */
export default function NovaSenha() {
  const navigate = useNavigate();
  const [senha, setSenha] = useState('');
  const [repetir, setRepetir] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [erroRepetir, setErroRepetir] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [pronto, setPronto] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha !== repetir) {
      setErroRepetir('As senhas não são iguais.');
      return;
    }
    setErroRepetir(null);
    setSalvando(true);
    try {
      await repo.definirNovaSenha(senha);
      setPronto(true);
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <main className={css.pagina}>
      <div className={css.cartao}>
        <MarcaEsquadro />
        <h1 className={css.titulo}>Nova senha</h1>
        {pronto ? (
          <>
            <p role="status" className={css.sucesso}>
              Senha alterada. Entre com a nova senha.
            </p>
            <Botao variante="principal" largo onClick={() => navigate('/entrar', { replace: true })}>
              Entrar
            </Botao>
          </>
        ) : (
          <form onSubmit={salvar} className={css.formulario} noValidate>
            <Campo rotulo="Nova senha" senha autoComplete="new-password" valor={senha} onMudar={setSenha} />
            <Campo rotulo="Repita a nova senha" senha autoComplete="new-password" valor={repetir} onMudar={setRepetir} erro={erroRepetir} />
            {erro && (
              <p role="alert" className={css.erro}>
                {erro}
              </p>
            )}
            <Botao type="submit" variante="principal" largo salvando={salvando}>
              Salvar nova senha
            </Botao>
          </form>
        )}
      </div>
    </main>
  );
}
