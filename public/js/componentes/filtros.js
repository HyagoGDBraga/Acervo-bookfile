import { $, el, icone } from '../dom.js';

const ICONES = {
  '': 'tudo',
  'Provas e simulados': 'prova',
  Atividades: 'atividade',
  'Aulas e slides': 'slides',
  'Material didático': 'material',
  'Planos de aula': 'plano',
  Livros: 'livro',
  'Textos e leituras': 'leitura',
  'Projetos e oficinas': 'projeto',
};

// Atualiza os botões no lugar, para não perder o foco do teclado.
function grupo(raiz, valores, rotuloVazio, { icones, contagem = false, aoEscolher }) {
  const botoes = ['', ...valores].map((valor) => {
    const numero = el('span', { className: 'conta-itens' });
    const botao = el('button', { type: 'button', onclick: () => aoEscolher(valor) }, valor || rotuloVazio);
    if (icones) botao.prepend(icone(icones[valor] ?? 'outros'));
    if (contagem) botao.append(numero);
    return { valor, botao, numero };
  });
  raiz.replaceChildren(...botoes.map((b) => b.botao));

  return (ativo, totais = {}) => {
    for (const { valor, botao, numero } of botoes) {
      botao.setAttribute('aria-pressed', String(valor === ativo));
      numero.textContent = totais[valor] ?? 0;
    }
  };
}

export const filtroCategorias = (categorias, aoEscolher) =>
  grupo($('categorias'), categorias, 'Tudo', { icones: ICONES, contagem: true, aoEscolher });

export const filtroDisciplinas = (disciplinas, aoEscolher) =>
  grupo($('disciplinas'), disciplinas, 'Todas as disciplinas', { aoEscolher });

export const filtroSeries = (series, aoEscolher) =>
  grupo($('series'), series, 'Todas as séries', { aoEscolher });
