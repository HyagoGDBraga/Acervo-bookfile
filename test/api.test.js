import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../src/app.js';
import { sugerirCategoria, sugerirSerie } from '../src/modules/files/categorias.js';
import { sugerirDisciplina } from '../src/modules/files/disciplinas.js';
import { emMemoria } from './memoria.js';

const config = { jwtSecret: 'x'.repeat(40), codigoConvite: 'convite', maxMb: 1 };
const mem = emMemoria();
let servidor, base, token, outro, id;

const chamar = (rota, { t, json, ...opts } = {}) =>
  fetch(base + rota, {
    ...opts,
    headers: {
      ...(t && { Authorization: `Bearer ${t}` }),
      ...(json && { 'Content-Type': 'application/json' }),
    },
    body: json ? JSON.stringify(json) : opts.body,
  });

const enviar = (t, nome, conteudo, extra = {}) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(extra)) body.append(k, v);
  body.append('arquivo', new Blob([conteudo]), nome);
  return chamar('/api/arquivos', { t, method: 'POST', body });
};

const cadastrar = async (email) => {
  const res = await chamar('/api/auth/cadastro', {
    method: 'POST', json: { email, senha: 'senha-segura', convite: 'convite' },
  });
  return (await res.json()).token;
};

before(async () => {
  servidor = criarApp({ config, ...mem }).listen(0);
  await new Promise((ok) => servidor.once('listening', ok));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

test('sugere categoria e série pelos nomes da foto', () => {
  assert.equal(sugerirCategoria('2 BIMESTRE - PROVA 7 ANO - IDEA.pdf'), 'Provas e simulados');
  assert.equal(sugerirCategoria('RECUPERAÇÃO 7º ANO.pdf'), 'Provas e simulados');
  assert.equal(sugerirCategoria('atividade baquaqua - 7 ano.pdf'), 'Atividades');
  assert.equal(sugerirCategoria('America espanhola.pptx'), 'Aulas e slides');
  assert.equal(sugerirCategoria('Material didático - mapas 6 ano.pdf'), 'Material didático');
  assert.equal(sugerirCategoria('materiais_didaticos.zip'), 'Material didático');
  assert.equal(sugerirSerie('Renascimento - aula 7° ano - idea.pptx'), '7º ano');
  assert.equal(sugerirSerie('povos pré colombianos.pptx'), 'Geral');
  for (const nome of ['Prova Ensino Médio.pdf', 'Revisão_ENEM.pdf', 'Guerra Fria 3º ano.pptx', 'Lista 2ª série.docx']) {
    assert.equal(sugerirSerie(nome), 'Ensino Médio', nome);
  }
  assert.equal(sugerirSerie('Revisão 9º ano para o ensino médio.pdf'), '9º ano');
  assert.equal(sugerirSerie('Projeto de 1 ano.pdf'), 'Geral');
  assert.equal(sugerirSerie('Prova 5 ano.pdf'), '5º ano');
  assert.equal(sugerirSerie('Prova 3º ano.pdf', ['3º ano', 'Geral']), '3º ano');
  assert.equal(sugerirSerie('Prova 3º ano.pdf', ['3º ano EM', 'Geral']), '3º ano EM');
  assert.equal(sugerirSerie('Prova 3º ano EM.pdf', ['3º ano', '3º ano EM']), '3º ano EM');
  assert.equal(sugerirSerie('Prova 3º ano em dupla.pdf', ['3º ano', '3º ano EM']), '3º ano');
});

test('sugere a disciplina pelo nome e pelas que o professor dá', () => {
  const minhas = ['Artes', 'História', 'Sem disciplina'];
  assert.equal(sugerirDisciplina('PROVA FINAL - HISTÓRIA.pdf', minhas), 'História');
  assert.equal(sugerirDisciplina('história_da_arte 6 ano.pptx', minhas), 'Artes');
  assert.equal(sugerirDisciplina('Partes do corpo.pdf', minhas), 'Sem disciplina');
  assert.equal(sugerirDisciplina('História da matemática.pdf', ['Matemática', 'Sem disciplina']), 'Matemática');
  assert.equal(sugerirDisciplina('Roma antiga.pdf', ['História', 'Sem disciplina']), 'História');
  assert.equal(sugerirDisciplina('Educação física - vôlei.pdf'), 'Educação Física');
  assert.equal(sugerirDisciplina('Física - ondas.pdf'), 'Física');
  assert.equal(sugerirDisciplina('Notas.xlsx'), 'Sem disciplina');
});

test('cadastro, login e proteção das rotas', async () => {
  const sem = await chamar('/api/auth/cadastro', { method: 'POST', json: { email: 'a@a.com', senha: 'senha-segura' } });
  assert.equal(sem.status, 403);
  token = await cadastrar('isabella@exemplo.com');
  outro = await cadastrar('outra@exemplo.com');
  const ok = await chamar('/api/auth/login', { method: 'POST', json: { email: 'isabella@exemplo.com', senha: 'senha-segura' } });
  assert.equal(ok.status, 200);
  const errada = await chamar('/api/auth/login', { method: 'POST', json: { email: 'isabella@exemplo.com', senha: 'senha-errada' } });
  assert.equal(errada.status, 401);
  assert.equal((await chamar('/api/arquivos')).status, 401);
  assert.equal((await chamar('/api/arquivos', { t: 'falso' })).status, 401);
});

test('upload com acento, duplicado, tipo e tamanho', async () => {
  const res = await enviar(token, 'Colonização 7º ano - aula.pdf', 'conteudo');
  assert.equal(res.status, 201);
  const item = await res.json();
  id = item.id;
  assert.equal(item.nome, 'Colonização 7º ano - aula.pdf');
  assert.equal(item.serie, '7º ano');
  assert.equal(item.caminho, undefined);
  assert.equal((await enviar(token, 'copia.pdf', 'conteudo')).status, 409);
  assert.equal((await enviar(token, 'virus.exe', 'x')).status, 415);
  assert.equal((await enviar(token, 'grande.pdf', Buffer.alloc(1024 * 1024 + 1))).status, 413);
  assert.equal((await enviar(token, 'a.pdf', 'y', { categoria: 'inventada' })).status, 400);
  assert.equal(mem.blobs.size, 1);
});

test('perfil: foto, séries e proteção', async () => {
  const perfil = async (t, json) => {
    const res = await chamar('/api/perfil', { t, ...(json && { method: 'PATCH', json }) });
    return { status: res.status, dados: await res.json() };
  };
  assert.equal((await perfil()).status, 401);
  const inicial = (await perfil(token)).dados;
  assert.deepEqual([inicial.foto, inicial.series.includes('6º ano'), inicial.senha_hash], [null, true, undefined]);

  const foto = `data:image/jpeg;base64,/9j/${'A'.repeat(40_000)}`; // passa do limite geral de 10 kB
  assert.equal((await perfil(token, { foto })).dados.foto, foto);
  assert.equal((await perfil(outro)).dados.foto, null);
  for (const ruim of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://x.test/a.jpg', foto + 'A'.repeat(70_000), 5]) {
    assert.equal((await perfil(token, { foto: ruim })).status, 400);
  }
  assert.equal((await perfil(token, { foto: null })).dados.foto, null);

  assert.deepEqual((await perfil(token, { series: ['3º ano EM', '2º ano'] })).dados.series, ['2º ano', '3º ano EM', 'Geral']);
  assert.equal((await perfil(token, { series: ['10º ano'] })).status, 400);
  const guardado = await (await enviar(token, 'Prova 3º ano.pdf', 'serie do professor')).json();
  assert.equal(guardado.serie, '3º ano EM');
  await chamar(`/api/arquivos/${guardado.id}`, { t: token, method: 'DELETE' });
});

test('disciplina: escolha do professor, envio, filtro e troca', async () => {
  const escolher = (disciplinas) => chamar('/api/perfil', { t: token, method: 'PATCH', json: { disciplinas } });
  assert.deepEqual((await (await escolher(['História', 'Artes'])).json()).disciplinas, ['Artes', 'História', 'Sem disciplina']);
  assert.equal((await escolher(['Magia'])).status, 400);

  const item = await (await enviar(token, 'Prova de artes.pdf', 'disciplina')).json();
  assert.equal(item.disciplina, 'Artes');
  const manual = await (await enviar(token, 'b.pdf', 'outra', { disciplina: 'História' })).json();
  assert.equal(manual.disciplina, 'História');
  const achar = async (d) => (await (await chamar(`/api/arquivos?disciplina=${encodeURIComponent(d)}`, { t: token })).json()).map((i) => i.id);
  assert.deepEqual(await achar('Artes'), [item.id]);
  const mudar = (disciplina) => chamar(`/api/arquivos/${item.id}`, { t: token, method: 'PATCH', json: { disciplina } });
  assert.equal((await (await mudar('História')).json()).disciplina, 'História');
  assert.equal((await mudar('Magia')).status, 400);
  assert.deepEqual(await achar('Artes'), []);

  const varios = (t, json) => chamar('/api/arquivos', { t, method: 'PATCH', json });
  const ids = [item.id, manual.id];
  const mudados = await (await varios(token, { ids, disciplina: 'Artes', serie: '6º ano' })).json();
  assert.deepEqual(mudados.map((i) => [i.disciplina, i.serie, i.caminho]), Array(2).fill(['Artes', '6º ano', undefined]));
  assert.deepEqual(await (await varios(outro, { ids, disciplina: 'História' })).json(), []);
  assert.equal((await achar('Artes')).length, 2);
  for (const ruim of [{ ids }, { ids: [], serie: 'Geral' }, { ids: ['x'], serie: 'Geral' }, { ids, disciplina: 'Magia' }, { serie: 'Geral' }]) {
    assert.equal((await varios(token, ruim)).status, 400);
  }
  for (const { id: apagar } of [item, manual]) await chamar(`/api/arquivos/${apagar}`, { t: token, method: 'DELETE' });
});

test('espaço soma o acervo de todos', async () => {
  const espaco = async () => (await chamar('/api/arquivos/espaco', { t: outro })).json();
  assert.deepEqual(await espaco(), { usado: 'conteudo'.length, limite: 1024 ** 3 });
});

test('busca sem acento e filtros', async () => {
  const achar = async (q) => (await (await chamar(`/api/arquivos?${q}`, { t: token })).json()).length;
  assert.equal(await achar('busca=colonizacao'), 1);
  assert.equal(await achar('serie=8%C2%BA%20ano'), 0);
  assert.equal(await achar('categoria=Aulas%20e%20slides'), 1);
});

test('um usuário não acessa arquivo do outro', async () => {
  assert.equal((await chamar(`/api/arquivos/${id}/download`, { t: outro })).status, 404);
  assert.equal((await chamar(`/api/arquivos/${id}/previa`, { t: outro })).status, 404);
  assert.equal((await chamar(`/api/arquivos/${id}`, { t: outro, method: 'DELETE' })).status, 404);
  assert.deepEqual(await (await chamar('/api/arquivos', { t: outro })).json(), []);
});

test('download, mudança de categoria e exclusão', async () => {
  const link = await (await chamar(`/api/arquivos/${id}/download`, { t: token })).json();
  assert.match(link.url, /download=/);
  const previa = await (await chamar(`/api/arquivos/${id}/previa`, { t: token })).json();
  assert.doesNotMatch(previa.url, /download=/);
  const mudou = await chamar(`/api/arquivos/${id}`, { t: token, method: 'PATCH', json: { categoria: 'Livros' } });
  assert.equal((await mudou.json()).categoria, 'Livros');

  const renomear = async (nome, t = token) => chamar(`/api/arquivos/${id}`, { t, method: 'PATCH', json: { nome } });
  assert.equal((await (await renomear('Revisão 1.5')).json()).nome, 'Revisão 1.5.pdf');
  assert.equal((await (await renomear(' Avaliação.PDF ')).json()).nome, 'Avaliação.pdf');
  assert.equal((await (await chamar('/api/arquivos?busca=avaliacao', { t: token })).json()).length, 1);
  assert.equal((await renomear('   ')).status, 400);
  assert.equal((await renomear('.pdf')).status, 400);
  assert.equal((await renomear('x', outro)).status, 404);

  assert.equal((await chamar(`/api/arquivos/${id}`, { t: token, method: 'DELETE' })).status, 204);
  assert.equal(mem.blobs.size, 0);
});

test('saúde sem login e rota desconhecida em JSON', async () => {
  assert.equal((await chamar('/api/saude')).status, 200);
  const res = await chamar('/api/nada');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).erro, 'Rota não encontrada.');
});

test('envios e cadastros simultâneos não duplicam', async () => {
  const antes = mem.blobs.size;
  const envios = await Promise.all([enviar(token, 'x.pdf', 'igual'), enviar(token, 'y.pdf', 'igual')]);
  assert.deepEqual(envios.map((r) => r.status).sort(), [201, 409]);
  assert.equal(mem.blobs.size, antes + 1);

  const json = { email: 'dupla@exemplo.com', senha: 'senha-segura', convite: 'convite' };
  const cadastros = await Promise.all([1, 2].map(() => chamar('/api/auth/cadastro', { method: 'POST', json })));
  assert.deepEqual(cadastros.map((r) => r.status).sort(), [201, 409]);
});

test('formulário com campo errado é erro de quem enviou', async () => {
  const body = new FormData();
  body.append('outro', new Blob(['x']), 'a.pdf');
  assert.equal((await chamar('/api/arquivos', { t: token, method: 'POST', body })).status, 400);
});

test('limite de tentativas conta por pessoa atrás do proxy e ignora acertos', async () => {
  const app = criarApp({ config: { ...config, proxies: 1 }, ...mem }).listen(0);
  await new Promise((ok) => app.once('listening', ok));
  const entrar = async (ip, senha) => (await fetch(`http://127.0.0.1:${app.address().port}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
    body: JSON.stringify({ email: 'isabella@exemplo.com', senha }),
  })).status;
  try {
    assert.equal(await entrar('1.1.1.1', 'senha-segura'), 200);
    // O começo do cabeçalho é forjado a cada tentativa; só o último IP vale.
    for (let i = 0; i < 30; i++) assert.equal(await entrar(`9.9.9.${i}, 1.1.1.1`, 'curta'), 400);
    assert.equal(await entrar('8.8.8.8, 1.1.1.1', 'curta'), 429);
    assert.equal(await entrar('2.2.2.2', 'curta'), 400);
  } finally {
    app.close();
  }
});
