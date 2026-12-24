import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferir } from '../src/lib/supabase.js';
import { ErroDuplicado } from '../src/lib/erros.js';
import { repoArquivos } from '../src/modules/files/files.repo.js';

test('lista além das 1000 linhas que o Supabase devolve por vez', async () => {
  const linhas = Array.from({ length: 2500 }, (_, id) => ({ id }));
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => consulta,
    range: async (de, ate) => ({ data: linhas.slice(de, ate + 1), error: null }),
  };
  const itens = await repoArquivos({ from: () => consulta }).listar('u', {});
  assert.deepEqual(itens, linhas);
});

test('traduz registro repetido do banco', () => {
  assert.throws(() => conferir({ data: null, error: { code: '23505', message: 'x' } }), ErroDuplicado);
});
