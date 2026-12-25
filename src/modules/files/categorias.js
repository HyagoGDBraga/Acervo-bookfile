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

export const SERIES = ['6º ano', '7º ano', '8º ano', '9º ano', 'Ensino Médio', 'Geral'];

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

// Do 1º ao 3º ano o "º" é exigido, para "projeto de 1 ano" não virar série.
const MEDIO = /\b(ensino medio|enem)\b|(?<!\d)[1-3]\s*([º°o]\s*ano|[ªa]\s*serie)\b/;

export function sugerirSerie(nome) {
  const n = normalizar(nome).replace(/[_-]+/g, ' ');
  const achou = n.match(/(?<!\d)([6-9])\s*[º°o]?\s*ano\b/);
  if (achou) return `${achou[1]}º ano`;
  return MEDIO.test(n) ? 'Ensino Médio' : 'Geral';
}
