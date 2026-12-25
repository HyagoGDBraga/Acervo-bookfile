import { test } from 'node:test';
import assert from 'node:assert/strict';
import { carregarConfig } from '../src/config.js';

const env = {
  SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SECRET_KEY: 'k', DATABASE_URL: 'postgresql://u:s@h:5432/postgres', JWT_SECRET: 'x'.repeat(32), CODIGO_CONVITE: 'c',
};

test('usa os valores padrão', () => {
  const config = carregarConfig(env);
  assert.deepEqual([config.porta, config.maxMb, config.proxies, config.bucket, config.espacoGb], [3000, 50, 0, 'acervo-files', 1]);
});

test('recusa configuração incompleta ou inválida', () => {
  assert.throws(() => carregarConfig({ ...env, SUPABASE_URL: '' }), /SUPABASE_URL/);
  assert.throws(() => carregarConfig({ ...env, JWT_SECRET: 'curto' }), /JWT_SECRET/);
  assert.throws(() => carregarConfig({ ...env, DATABASE_URL: 'postgresql://u:a#b@h/x' }), /DATABASE_URL/);
  assert.throws(() => carregarConfig({ ...env, MAX_MB: 'muito' }), /MAX_MB/);
  assert.throws(() => carregarConfig({ ...env, TRUST_PROXY: '-1' }), /TRUST_PROXY/);
});
