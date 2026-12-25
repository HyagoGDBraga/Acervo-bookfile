import { and, desc, eq, ilike, inArray, sum } from 'drizzle-orm';
import { executar } from '../../db/executar.js';
import { arquivos } from '../../db/schema.js';

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&');

// Toda consulta filtra pelo dono: ninguém alcança o arquivo de outra pessoa.
export function repoArquivos(db) {
  const doUsuario = (usuarioId, ...filtros) => and(eq(arquivos.usuario_id, usuarioId), ...filtros);
  const buscarUm = async (filtro) => {
    const [item] = await executar(db.select().from(arquivos).where(filtro));
    return item ?? null;
  };

  return {
    listar: (usuarioId, { categoria, serie, disciplina, busca }) => executar(
      db.select().from(arquivos)
        .where(doUsuario(
          usuarioId,
          categoria && eq(arquivos.categoria, categoria),
          serie && eq(arquivos.serie, serie),
          disciplina && eq(arquivos.disciplina, disciplina),
          busca && ilike(arquivos.nome_busca, `%${escaparLike(busca)}%`),
        ))
        .orderBy(desc(arquivos.criado_em)),
    ),
    porId: (usuarioId, id) => buscarUm(doUsuario(usuarioId, eq(arquivos.id, id))),
    porHash: (usuarioId, hash) => buscarUm(doUsuario(usuarioId, eq(arquivos.hash, hash))),
    // A exceção: soma o acervo de todos, porque o espaço do Supabase é um só.
    async bytesDeTodos() {
      const [{ total }] = await executar(db.select({ total: sum(arquivos.tamanho).mapWith(Number) }).from(arquivos));
      return total ?? 0;
    },
    async criar(dados) {
      const [item] = await executar(db.insert(arquivos).values(dados).returning());
      return item;
    },
    async atualizar(usuarioId, id, mudancas) {
      const [item] = await executar(
        db.update(arquivos).set(mudancas).where(doUsuario(usuarioId, eq(arquivos.id, id))).returning(),
      );
      return item;
    },
    atualizarVarios: (usuarioId, ids, mudancas) => executar(
      db.update(arquivos).set(mudancas).where(doUsuario(usuarioId, inArray(arquivos.id, ids))).returning(),
    ),
    async apagar(usuarioId, id) {
      await executar(db.delete(arquivos).where(doUsuario(usuarioId, eq(arquivos.id, id))));
    },
  };
}
