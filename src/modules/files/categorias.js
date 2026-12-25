export const CATEGORIAS = [
  'Provas e simulados',
  'Atividades',
  'Aulas e slides',
  'Material didático',
  'Planos de aula',
  'Livros',
  'Textos e leituras',
  'Projetos e oficinas',
  'Outros',
];

export const SERIES = [
  '1º ano', '2º ano', '3º ano', '4º ano', '5º ano',
  '6º ano', '7º ano', '8º ano', '9º ano',
  '1º ano EM', '2º ano EM', '3º ano EM', 'Ensino Médio',
  'Geral',
];

// O que aparece até o professor escolher as dele.
export const SERIES_PADRAO = ['6º ano', '7º ano', '8º ano', '9º ano', 'Ensino Médio', 'Geral'];

// Minúsculas e sem acento, para a busca achar "colonização" digitando "colonizacao".
export const normalizar = (texto) =>
  String(texto).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// A ordem importa: a primeira regra que bater vence.
const REGRAS = [
  [/\b(material|materiais) (didatico|de apoio)/, 'Material didático'],
  [/\b(prova|simulado|avaliacao|recuperacao)/, 'Provas e simulados'],
  [/\b(atividade|exercicio)/, 'Atividades'],
  [/\b(plano|planejamento)/, 'Planos de aula'],
  [/\b(livro|apostila)/, 'Livros'],
  [/\b(oficina|projeto|roda de leitura|rpg)/, 'Projetos e oficinas'],
  [/\b(poema|texto|leitura)/, 'Textos e leituras'],
  [/(\baula\b|slide|\.pptx?$|\.odp$)/, 'Aulas e slides'],
];

export function sugerirCategoria(nome) {
  const n = normalizar(nome).replace(/[_-]+/g, ' ');
  return REGRAS.find(([regra]) => regra.test(n))?.[1] ?? 'Outros';
}

// Séries possíveis para o nome, da mais provável para a menos.
function seriesPossiveis(nome) {
  const limpo = nome.replace(/[_-]+/g, ' ');
  const n = normalizar(limpo);
  // "EM" só em maiúsculas: em minúsculas é a palavra "em".
  const medio = /\b(ensino medio|enem)\b/.test(n) || /\b(ano|ANO|Ano|série|SÉRIE|Série) EM\b/.test(limpo);
  const [, numero, ordinal, tipo] = n.match(/(?<!\d)([1-9])\s*([º°oªa])?\s*(ano|serie)\b/) ?? [];
  if (numero >= 4 && tipo === 'ano') return [`${numero}º ano`];
  // Do 1º ao 3º o "º" é exigido, para "projeto de 1 ano" não virar série.
  if (numero <= 3 && (ordinal || medio)) {
    const doMedio = [`${numero}º ano EM`, 'Ensino Médio'];
    return medio || tipo === 'serie' ? doMedio : [`${numero}º ano`, ...doMedio];
  }
  return [medio ? 'Ensino Médio' : 'Geral'];
}

// "3º ano" existe no fundamental e no médio: decide pelas séries do professor.
export function sugerirSerie(nome, minhas = SERIES_PADRAO) {
  const possiveis = seriesPossiveis(nome);
  return possiveis.find((s) => minhas.includes(s)) ?? possiveis[0];
}
