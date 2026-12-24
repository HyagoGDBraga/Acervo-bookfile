import { $, el } from '../dom.js';

// Atualiza os botões no lugar, para não perder o foco do teclado.
function grupo(raiz, valores, rotuloVazio, { contagem = false, aoEscolher }) {
  const botoes = ['', ...valores].map((valor) => {
    const numero = el('span', { className: 'conta-itens' });
    const botao = el('button', { type: 'button', onclick: () => aoEscolher(valor) }, valor || rotuloVazio);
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
  grupo($('categorias'), categorias, 'Tudo', { contagem: true, aoEscolher });

export const filtroSeries = (series, aoEscolher) =>
  grupo($('series'), series, 'Todas as séries', { aoEscolher });
