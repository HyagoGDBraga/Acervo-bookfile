import { conferir } from '../../lib/supabase.js';

// O Supabase devolve no máximo 1000 linhas por consulta, sem avisar que cortou.
const PAGINA = 1000;

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&');

export function repoArquivos(db) {
  const tabela = () => db.from('arquivos');

  const consulta = (usuarioId, { categoria, serie, busca }) => {
    let q = tabela().select('*').eq('usuario_id', usuarioId);
    if (categoria) q = q.eq('categoria', categoria);
    if (serie) q = q.eq('serie', serie);
    if (busca) q = q.ilike('nome_busca', `%${escaparLike(busca)}%`);
    // O id desempata datas iguais; sem ele, as páginas poderiam repetir itens.
    return q.order('criado_em', { ascending: false }).order('id');
  };

  return {
    async listar(usuarioId, filtros) {
      const itens = [];
      for (;;) {
        const inicio = itens.length;
        const pagina = conferir(await consulta(usuarioId, filtros).range(inicio, inicio + PAGINA - 1));
        itens.push(...pagina);
        if (pagina.length < PAGINA) return itens;
      }
    },
    porId: async (usuarioId, id) =>
      conferir(await tabela().select('*').eq('usuario_id', usuarioId).eq('id', id).maybeSingle()),
    porHash: async (usuarioId, hash) =>
      conferir(await tabela().select('*').eq('usuario_id', usuarioId).eq('hash', hash).maybeSingle()),
    criar: async (item) => conferir(await tabela().insert(item).select().single()),
    atualizar: async (usuarioId, id, mudancas) =>
      conferir(await tabela().update(mudancas).eq('usuario_id', usuarioId).eq('id', id).select().single()),
    apagar: async (usuarioId, id) =>
      conferir(await tabela().delete().eq('usuario_id', usuarioId).eq('id', id)),
  };
}
