import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monitorarSaude } from '../src/lib/saude.js';

test('informa o estado e só registra no log quando muda', async () => {
  const linhas = [];
  const log = { log: (l) => linhas.push(l), error: (l) => linhas.push(l) };
  let quebrado = false;
  const saude = monitorarSaude({
    banco: async () => { if (quebrado) throw new Error('caiu'); },
    storage: () => new Promise(() => {}), // nunca responde
  }, { log, prazo: 10, validade: -1 });

  assert.deepEqual(await saude(), { banco: 'ok', storage: 'falha' });
  await saude();
  assert.equal(linhas.length, 2);
  quebrado = true;
  assert.equal((await saude()).banco, 'falha');
  assert.match(linhas[2], /banco: FALHA - caiu/);
});

test('reaproveita o resultado dentro da validade', async () => {
  let vezes = 0;
  const saude = monitorarSaude({ banco: async () => { vezes++; } }, { log: { log() {} } });
  await Promise.all([saude(), saude()]);
  await saude();
  assert.equal(vezes, 1);
});
