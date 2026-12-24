import { el } from '../dom.js';

const BIBLIOTECA = '/vendor/pptx-renderer-1.4.0/pptx-renderer.js';

// Desenha os slides dentro do navegador: o arquivo não passa por outro serviço.
// O destino precisa estar na tela, porque o tamanho dos slides é medido nele.
export async function mostrarSlides(conteudo, destino, sinal) {
  // São 2 MB: só baixa quando alguém abre uma apresentação.
  const { PptxViewer, RECOMMENDED_ZIP_LIMITS } = await import(BIBLIOTECA);
  sinal.throwIfAborted();

  // A biblioteca mede a largura com a margem junto; por isso a margem fica no elemento de fora.
  const slides = el('div');
  const area = el('div', { className: 'previa-slides', tabIndex: 0 }, slides);
  destino.replaceChildren(area);
  let visor;
  try {
    visor = await PptxViewer.open(conteudo, slides, {
      signal: sinal,
      scrollContainer: area,
      zipLimits: RECOMMENDED_ZIP_LIMITS, // recusa arquivos que explodem ao descompactar
      lazySlides: true,
      lazyMedia: true,
      pdfjs: false,
      externalMedia: 'block',
      listOptions: { windowed: true, initialSlides: 3, showSlideLabels: false },
    });
  } catch (erro) {
    console.error(erro);
    throw new Error('O arquivo pode estar danificado ou protegido por senha. Tente baixar.');
  }
  if (sinal.aborted) visor.destroy();
  else sinal.addEventListener('abort', () => visor.destroy());
}
