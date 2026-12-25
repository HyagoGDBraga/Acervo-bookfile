import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contarPor, decodificarTexto, formatarTamanho, lugarDe, motivoRecusa, ordenar, previaDe, resumirAcervo, separarExtensao, tipoDe } from '../public/js/formato.js';

test('tipo e tamanho', () => {
  assert.deepEqual(tipoDe('Aula 1.final.PPTX'), { rotulo: 'PPTX', grupo: 'slides' });
  assert.deepEqual(tipoDe('coisas.zip'), { rotulo: 'ZIP', grupo: 'outro' });
  assert.equal(formatarTamanho(1), '1 KB');
  assert.equal(formatarTamanho(1.5 * 1024 * 1024), '1,5 MB');
});

test('ordena sem mudar a lista original e conta por campo', () => {
  const itens = [
    { nome: 'Aula 10', tamanho: 1, criado_em: '2026-01-02', serie: 'Geral' },
    { nome: 'Aula 2', tamanho: 5, criado_em: '2026-01-01', serie: 'Geral' },
  ];
  assert.deepEqual(ordenar(itens, 'nome').map((i) => i.nome), ['Aula 2', 'Aula 10']);
  assert.equal(ordenar(itens, 'recentes')[0].nome, 'Aula 10');
  assert.equal(ordenar(itens, 'tamanho')[0].nome, 'Aula 2');
  assert.equal(itens[0].nome, 'Aula 10');
  assert.deepEqual(contarPor(itens, 'serie'), { Geral: 2 });
});

test('recusa antes de enviar', () => {
  const opcoes = { extensoes: ['.pdf'], maxMb: 1 };
  assert.equal(motivoRecusa({ name: 'a.PDF', size: 10 }, opcoes), null);
  assert.match(motivoRecusa({ name: 'a.exe', size: 10 }, opcoes), /\.exe/);
  assert.match(motivoRecusa({ name: 'pasta', size: 0 }, opcoes), /sem extensão/);
  assert.match(motivoRecusa({ name: 'a.pdf', size: 2 ** 21 }, opcoes), /1 MB/);
});

test('prévia: tipos aceitos e acentos de arquivos antigos', () => {
  assert.equal(previaDe('Prova.PDF').tipo, 'pdf');
  assert.equal(previaDe('Aula.PPTX').tipo, 'slides');
  assert.equal(previaDe('Prova.docx').tipo, 'documento');
  assert.equal(previaDe('aula.ppt').tipo, null);
  assert.equal(decodificarTexto(new TextEncoder().encode('avaliação')), 'avaliação');
  assert.equal(decodificarTexto(Uint8Array.from([0xe7, 0xe3, 0x6f])), 'ção');
});

test('separa a extensão do nome para editar', () => {
  assert.deepEqual(separarExtensao('Aula 1.5.PDF'), { base: 'Aula 1.5', extensao: '.PDF' });
  assert.deepEqual(separarExtensao('sem ponto'), { base: 'sem ponto', extensao: '' });
});

test('resume o acervo com total, mês atual e espaço', () => {
  const hoje = new Date(2026, 11, 24);
  const itens = [
    { tamanho: 1000, criado_em: new Date(2026, 11, 1) },
    { tamanho: 500, criado_em: new Date(2026, 10, 30) },
    { tamanho: 5, criado_em: new Date(2025, 11, 24) },
  ];
  assert.deepEqual(resumirAcervo(itens, hoje), { total: 3, noMes: 1, bytes: 1505 });
  assert.equal(formatarTamanho(1.5 * 1024 ** 3), '1,5 GB');
});

test('lugar do arquivo omite a disciplina quando não há', () => {
  const item = { categoria: 'Livros', serie: '6º ano', disciplina: 'Artes' };
  assert.equal(lugarDe(item), 'Livros, 6º ano, Artes');
  assert.equal(lugarDe({ ...item, disciplina: 'Sem disciplina' }), 'Livros, 6º ano');
});
