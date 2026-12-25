import { api } from '../api.js';
import { $, el } from '../dom.js';
import { decodificarTexto, previaDe } from '../formato.js';
import { mostrarDocumento } from './documento.js';
import { mostrarSlides } from './slides.js';

// O tipo vem daqui, e não do servidor de arquivos, para o navegador nunca
// interpretar o conteúdo como página.
const MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };

let cancelar = () => {};

const aviso = (...textos) => el('div', { className: 'previa-aviso' }, ...textos.map((t) => el('p', { textContent: t })));

// Devolve o elemento a mostrar, ou nada se a prévia já se desenhou no corpo.
async function montar(item, sinal) {
  const { tipo, extensao } = previaDe(item.nome);
  if (!tipo) return aviso('Este tipo de arquivo não abre no navegador.', 'Baixe para ver no programa dele.');
  if (tipo === 'pdf' && !navigator.pdfViewerEnabled) {
    return aviso('Este navegador não mostra PDF dentro da página.', 'Use "Abrir em nova aba" ou baixe o arquivo.');
  }

  const conteudo = await api.conteudo(item.id, sinal);
  if (tipo === 'texto') return el('pre', { textContent: decodificarTexto(await conteudo.arrayBuffer()), tabIndex: 0 });

  if (tipo === 'documento') return mostrarDocumento(conteudo, $('previa-corpo'), sinal);
  if (tipo === 'slides') return mostrarSlides(conteudo, $('previa-corpo'), sinal);

  const url = URL.createObjectURL(new Blob([conteudo], { type: MIME[extensao] }));
  sinal.addEventListener('abort', () => URL.revokeObjectURL(url));
  return tipo === 'pdf'
    ? el('iframe', { src: url, title: item.nome })
    : el('img', { src: url, alt: item.nome });
}

export async function abrirPrevia(item, { aoBaixar }) {
  const controle = new AbortController();
  cancelar = () => controle.abort();

  $('previa-titulo').textContent = item.nome;
  $('previa-baixar').onclick = () => aoBaixar(item);
  $('previa-aba').hidden = ['slides', 'documento', null].includes(previaDe(item.nome).tipo); // o navegador só baixaria
  $('previa-aba').onclick = () => abrirEmAba(item);
  $('previa-corpo').replaceChildren(aviso('Carregando...'));
  $('previa').showModal();

  let corpo;
  try {
    corpo = await montar(item, controle.signal);
  } catch (erro) {
    corpo = aviso('Não deu para abrir a prévia.', erro.message);
  }
  if (corpo && !controle.signal.aborted) $('previa-corpo').replaceChildren(corpo);
}

async function abrirEmAba(item) {
  // A aba abre no clique; se esperasse o link, o navegador a bloquearia.
  const aba = window.open('', '_blank');
  try {
    const url = await api.linkPrevia(item.id);
    if (!aba) throw new Error('O navegador bloqueou a nova aba. Libere pop-ups para este site.');
    aba.opener = null;
    aba.location.replace(url);
  } catch (erro) {
    aba?.close();
    $('previa-corpo').replaceChildren(aviso('Não deu para abrir em nova aba.', erro.message));
  }
}

export function iniciarPrevia() {
  $('fechar-previa').onclick = () => $('previa').close();
  $('previa').addEventListener('close', () => {
    cancelar(); // para o download e libera a memória
    $('previa-corpo').replaceChildren();
  });
}
