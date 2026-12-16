export interface Bloqueio {
  permitido: false;
  mensagem: string;
}
export interface Liberado {
  permitido: true;
  mensagem: string;
}

/** Cliente com obras não pode ser excluído (avisar quantas). */
export function podeExcluirCliente(nome: string, qtdObras: number): Bloqueio | Liberado {
  if (qtdObras > 0) {
    return { permitido: false, mensagem: `Não dá para excluir ${nome}: há ${qtdObras} ${qtdObras === 1 ? 'obra' : 'obras'} deste cliente.` };
  }
  return { permitido: true, mensagem: `Excluir ${nome}? Não dá para desfazer.` };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Excluir montador deixa ambientes e visitas dele sem montador (a confirmação diz quantos). */
export function confirmacaoExcluirMontador(nome: string, qtdAmbientes: number, qtdVisitas: number): string {
  if (qtdAmbientes === 0 && qtdVisitas === 0) return `Excluir ${nome}? Não dá para desfazer.`;
  return `Excluir ${nome}? ${plural(qtdAmbientes, 'ambiente', 'ambientes')} e ${plural(qtdVisitas, 'visita', 'visitas')} ficarão sem montador.`;
}

/** Excluir obra apaga tudo; a confirmação lista as quantidades e avisa que não dá para desfazer. */
export function confirmacaoExcluirObra(cliente: string, visitas: number, pendencias: number, fotos: number): string {
  return `Excluir a obra de ${cliente}? Serão apagadas ${plural(visitas, 'visita', 'visitas')}, ${plural(pendencias, 'pendência', 'pendências')} e ${plural(fotos, 'foto', 'fotos')}. Não dá para desfazer.`;
}
