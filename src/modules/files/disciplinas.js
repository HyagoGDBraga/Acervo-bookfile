import { normalizar } from './categorias.js';

export const SEM_DISCIPLINA = 'Sem disciplina';

// A ordem importa na sugestão: "história da arte" vai para Artes.
const REGRAS = [
  ['Artes', /\bartes?\b/],
  ['Biologia', /\bbiologia\b/],
  ['Ciências', /\bciencias?\b/],
  ['Educação Física', /\b(educacao|ed\.?) fisica\b/],
  ['Ensino Religioso', /\bensino religioso\b/],
  ['Espanhol', /\bespanhol\b/],
  ['Filosofia', /\bfilosofia\b/],
  ['Física', /(?<!educacao |ed\.? )\bfisica\b/],
  ['Geografia', /\bgeografia\b/],
  ['História', /\bhistoria\b/],
  ['Inglês', /\bingles\b/],
  ['Literatura', /\bliteratura\b/],
  ['Matemática', /\bmatematica\b/],
  ['Português', /\b(portugues|lingua portuguesa)\b/],
  ['Projeto de Vida', /\bprojeto de vida\b/],
  ['Química', /\bquimica\b/],
  ['Redação', /\bredacao\b/],
  ['Sociologia', /\bsociologia\b/],
];

export const DISCIPLINAS = [...REGRAS.map(([nome]) => nome), SEM_DISCIPLINA];
export const DISCIPLINAS_PADRAO = [SEM_DISCIPLINA];

// Só sugere disciplinas do professor. Quem dá uma só não precisa escrevê-la no nome.
export function sugerirDisciplina(nome, minhas = DISCIPLINAS_PADRAO) {
  const n = normalizar(nome).replace(/[_-]+/g, ' ');
  const dele = minhas.filter((d) => d !== SEM_DISCIPLINA);
  const achou = REGRAS.find(([disciplina, regra]) => (!dele.length || dele.includes(disciplina)) && regra.test(n));
  return achou?.[0] ?? (dele.length === 1 ? dele[0] : SEM_DISCIPLINA);
}
