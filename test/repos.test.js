// Repositórios e migrações num Postgres de verdade, em memória.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { PASTA_MIGRACOES } from '../src/db/conexao.js';
import { ErroDuplicado } from '../src/lib/erros.js';
import { repoUsuarios } from '../src/modules/auth/auth.repo.js';
import { repoArquivos } from '../src/modules/files/files.repo.js';

const cliente = new PGlite();
const db = drizzle(cliente);
const usuarios = repoUsuarios(db);
const arquivos = repoArquivos(db);
let ana, bia;

const novo = (usuario, nome, extra = {}) => arquivos.criar({
  usuario_id: usuario.id, nome, nome_busca: nome, categoria: 'Outros', serie: 'Geral',
  tamanho: 10, hash: nome, caminho: `${usuario.id}/${nome}`, ...extra,
});
const nomes = async (usuario, filtros = {}) => (await arquivos.listar(usuario.id, filtros)).map((i) => i.nome);

before(async () => {
  await migrate(db, { migrationsFolder: PASTA_MIGRACOES });
  await migrate(db, { migrationsFolder: PASTA_MIGRACOES }); // rodar de novo não pode falhar
  ana = await usuarios.criar({ nome: 'Ana', email: 'ana@e.com', senha_hash: 'h' });
  bia = await usuarios.criar({ nome: 'Bia', email: 'bia@e.com', senha_hash: 'h' });
});
after(() => cliente.close());

test('usuário por e-mail, inexistente e repetido', async () => {
  assert.equal((await usuarios.porEmail('ana@e.com')).id, ana.id);
  assert.equal(await usuarios.porEmail('x@e.com'), null);
  await assert.rejects(usuarios.criar({ nome: 'A', email: 'ana@e.com', senha_hash: 'h' }), ErroDuplicado);
});

test('perfil do usuário e soma do espaço', async () => {
  assert.equal(await arquivos.bytesDeTodos(), 0);
  assert.equal((await usuarios.porId(ana.id)).series, null);
  await usuarios.atualizar(ana.id, { series: ['1º ano', 'Geral'], foto: 'f' });
  const { series, foto } = await usuarios.porId(ana.id);
  assert.deepEqual([series, foto], [['1º ano', 'Geral'], 'f']);
  assert.equal((await usuarios.porId(bia.id)).foto, null);
});

test('lista com filtros, do mais novo ao mais antigo, e % na busca é literal', async () => {
  await novo(ana, 'prova', { serie: '7º ano', criado_em: new Date('2026-01-01') });
  await novo(ana, 'nota 100%', { categoria: 'Livros', criado_em: new Date('2026-01-02') });
  assert.deepEqual(await nomes(ana), ['nota 100%', 'prova']);
  assert.deepEqual(await nomes(ana, { serie: '7º ano' }), ['prova']);
  assert.deepEqual(await nomes(ana, { categoria: 'Livros' }), ['nota 100%']);
  await arquivos.atualizar(ana.id, (await arquivos.porHash(ana.id, 'prova')).id, { disciplina: 'História' });
  assert.deepEqual(await nomes(ana, { disciplina: 'História' }), ['prova']);
  assert.deepEqual(await nomes(ana, { disciplina: 'Sem disciplina' }), ['nota 100%']);
  assert.deepEqual(await nomes(ana, { busca: '%' }), ['nota 100%']);
  assert.deepEqual(await nomes(ana, { busca: 'rov' }), ['prova']);
});

test('hash repetido só é barrado para o mesmo usuário', async () => {
  await assert.rejects(novo(ana, 'prova', { caminho: 'outro' }), ErroDuplicado);
  await novo(bia, 'prova');
  assert.equal(await arquivos.bytesDeTodos(), 30);
});

test('um usuário não alcança o arquivo do outro', async () => {
  const item = await arquivos.porHash(bia.id, 'prova');
  assert.equal(typeof item.tamanho, 'number');
  assert.equal(await arquivos.porId(ana.id, item.id), null);
  await arquivos.apagar(ana.id, item.id);
  assert.equal(await arquivos.atualizar(ana.id, item.id, { serie: 'Geral' }), undefined);
  assert.equal((await arquivos.atualizar(bia.id, item.id, { serie: '9º ano' })).serie, '9º ano');
  assert.deepEqual(await arquivos.atualizarVarios(ana.id, [item.id], { serie: 'Geral' }), []);
  assert.deepEqual((await arquivos.atualizarVarios(bia.id, [item.id], { disciplina: 'Artes' })).map((i) => i.disciplina), ['Artes']);
  await arquivos.apagar(bia.id, item.id);
  assert.deepEqual(await nomes(bia), []);
});

test('erro do banco não carrega os dados da consulta', async () => {
  await assert.rejects(
    usuarios.criar({ nome: null, email: 'c@e.com', senha_hash: 'segredo' }),
    (erro) => /^Banco: /.test(erro.message) && !JSON.stringify([erro.message, erro.cause]).includes('segredo'),
  );
});

test('RLS ligado em todas as tabelas', async () => {
  const { rows } = await db.execute(sql`select relname from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(rows, []);
});
