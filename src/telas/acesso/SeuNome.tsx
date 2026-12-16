import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { repo } from '../../app/repositorio';
import { useSessao } from '../../app/sessao';
import { PEDIU_NOME_ADIADO } from '../../app/App';
import { mensagemDeErro } from '../../dados/erros';
import { Campo } from '../../interface/Campo';
import { Botao } from '../../interface/Botao';
import { MarcaEsquadro } from './MarcaEsquadro';
import css from './acesso.module.css';

/** Depois do 1º login sem nome. "Agora não" pergunta de novo no próximo acesso. */
export default function SeuNome() {
  const { sessao, atualizar } = useSessao();
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  if (!sessao) return <Navigate to="/entrar" replace />;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!nome.trim()) {
      setErro('Digite seu nome.');
      return;
    }
    setSalvando(true);
    try {
      await repo.alterarNome(nome);
      await atualizar();
      navigate('/', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
      setSalvando(false);
    }
  }
  function agoraNao() {
    sessionStorage.setItem(PEDIU_NOME_ADIADO, '1');
    navigate('/', { replace: true });
  }

  return (
    <main className={css.pagina}>
      <div className={css.cartao}>
        <MarcaEsquadro />
        <h1 className={css.titulo}>Qual é o seu nome?</h1>
        <p className={css.nota}>Ele aparece nas fotos que você enviar.</p>
        <form onSubmit={salvar} className={css.formulario} noValidate>
          <Campo rotulo="Nome" autoComplete="name" valor={nome} onMudar={setNome} erro={erro} />
          <Botao type="submit" variante="principal" largo salvando={salvando}>
            Salvar
          </Botao>
          <Botao variante="fantasma" largo onClick={agoraNao}>
            Agora não
          </Botao>
        </form>
      </div>
    </main>
  );
}
