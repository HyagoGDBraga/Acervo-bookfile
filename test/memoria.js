// Substitutos do Supabase em memória, usados só nos testes.
import { randomUUID } from 'node:crypto';
import { ErroDuplicado } from '../src/lib/erros.js';

export function emMemoria() {
  const us = [];
  let itens = [];
  const blobs = new Map();
  const meu = (u, campo, v) => itens.find((i) => i.usuario_id === u && i[campo] === v) ?? null;

  return {
    blobs,
    usuarios: {
      porEmail: async (email) => us.find((u) => u.email === email) ?? null,
      porId: async (id) => us.find((u) => u.id === id) ?? null,
      atualizar: async (id, m) => Object.assign(us.find((u) => u.id === id), m),
      criar: async (d) => {
        if (us.some((u) => u.email === d.email)) throw new ErroDuplicado();
        const u = { id: randomUUID(), ...d }; us.push(u); return u;
      },
    },
    arquivos: {
      listar: async (u, f) => itens.filter((i) => i.usuario_id === u &&
        (!f.categoria || i.categoria === f.categoria) &&
        (!f.serie || i.serie === f.serie) &&
        (!f.disciplina || i.disciplina === f.disciplina) &&
        (!f.busca || i.nome_busca.includes(f.busca))),
      bytesDeTodos: async () => itens.reduce((soma, i) => soma + i.tamanho, 0),
      porId: async (u, id) => meu(u, 'id', id),
      porHash: async (u, hash) => meu(u, 'hash', hash),
      criar: async (d) => {
        if (meu(d.usuario_id, 'hash', d.hash)) throw new ErroDuplicado();
        const i = { id: randomUUID(), criado_em: new Date().toISOString(), ...d }; itens.push(i); return i;
      },
      atualizar: async (u, id, m) => Object.assign(meu(u, 'id', id), m),
      atualizarVarios: async (u, ids, m) => itens.filter((i) => i.usuario_id === u && ids.includes(i.id)).map((i) => Object.assign(i, m)),
      apagar: async (u, id) => { itens = itens.filter((i) => !(i.usuario_id === u && i.id === id)); },
    },
    storage: {
      enviar: async (c, b) => { blobs.set(c, b); },
      linkDownload: async (c, nome) => `https://exemplo.test/${c}?download=${encodeURIComponent(nome)}`,
      linkPrevia: async (c) => `https://exemplo.test/${c}`,
      apagar: async (c) => { blobs.delete(c); },
    },
  };
}
