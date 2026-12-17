import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { repo } from '../../app/repositorio';
import { useSessao } from '../../app/sessao';
import { mensagemDeErro, ErroDeRegra } from '../../dados/erros';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { MarcaProduto } from './MarcaProduto';
import css from './acesso.module.css';

export default function Entrar() {
  const { definir } = useSessao();
  const navigate = useNavigate();
  const local = useLocation();
  const [email, setEmail] = useState(repo.modo === 'demonstracao' ? 'demo@example.com' : '');
  const [senha, setSenha] = useState(repo.modo === 'demonstracao' ? 'demonstracao' : '');
  const [erro, setErro] = useState<string | null>(null);
  const [erroEmail, setErroEmail] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviado(null);
    if (!email.trim() || !senha) {
      setErro('E-mail ou senha incorretos. Confira e tente de novo.');
      return;
    }
    setEntrando(true);
    try {
      const s = await repo.entrar(email.trim(), senha);
      definir(s);
      const de = (local.state as { de?: string } | null)?.de;
      navigate(de && de !== '/entrar' ? de : '/', { replace: true });
    } catch (err) {
      setErro(err instanceof ErroDeRegra ? err.message : 'E-mail ou senha incorretos. Confira e tente de novo.');
      setEntrando(false);
    }
  }

  async function esqueci() {
    setErro(null);
    setEnviado(null);
    if (!email.trim()) {
      setErroEmail('Digite seu e-mail para receber o link.');
      return;
    }
    setErroEmail(null);
    setEnviando(true);
    try {
      await repo.enviarLinkNovaSenha(email.trim());
      setEnviado(email.trim());
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={css.pagina}>
      <div className={css.cartao}>
        <MarcaProduto />
        <h1 className={css.titulo}>Entrar</h1>
        {repo.modo === 'demonstracao' && <p className={css.nota}>Loja de demonstração. Clique em Entrar para testar com dados fictícios. As alterações ficam neste navegador.</p>}
        <form onSubmit={entrar} className={css.formulario} noValidate>
          <Campo
            rotulo="E-mail"
            type="email"
            autoComplete="username"
            inputMode="email"
            valor={email}
            onMudar={(v) => {
              setEmail(v);
              setErroEmail(null);
            }}
            erro={erroEmail}
          />
          <Campo rotulo="Senha" senha autoComplete="current-password" valor={senha} onMudar={setSenha} />
          {erro && (
            <p role="alert" className={css.erro}>
              {erro}
            </p>
          )}
          {enviado && (
            <p role="status" className={css.sucesso}>
              Enviamos um link para criar uma nova senha para {enviado}. Veja sua caixa de entrada.
            </p>
          )}
          <Botao type="submit" variante="principal" largo salvando={entrando} textoSalvando="Entrando…">
            Entrar
          </Botao>
          <Botao variante="fantasma" largo onClick={esqueci} salvando={enviando} textoSalvando="Enviando…">
            Esqueci minha senha
          </Botao>
        </form>
      </div>
    </main>
  );
}
