import { $, el } from '../dom.js';

function mostrar(texto, classe, duracao) {
  const aviso = el('div', { className: `aviso ${classe}`, textContent: texto });
  $('avisos').append(aviso);
  setTimeout(() => aviso.remove(), duracao);
}

export const avisar = (texto) => mostrar(texto, '', 4000);
export const avisarErro = (texto) => mostrar(texto, 'aviso-erro', 8000);
