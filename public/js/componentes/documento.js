import { el } from '../dom.js';

const BIBLIOTECA = '/vendor/docx-preview-0.4.1/docx-preview.js';
const LARGURA_DA_FOLHA = 850; // uma folha A4 e as margens da janela, em pixels

// Desenha o documento dentro do navegador: o arquivo não passa por outro serviço.
export async function mostrarDocumento(conteudo, destino, sinal) {
  // Só baixa a biblioteca quando alguém abre um documento.
  const { renderAsync } = await import(BIBLIOTECA);
  sinal.throwIfAborted();

  const estreita = destino.clientWidth < LARGURA_DA_FOLHA;
  const area = el('div', { className: `previa-documento${estreita ? ' estreita' : ''}`, tabIndex: 0 });
  try {
    await renderAsync(conteudo, area, area, {
      ignoreWidth: estreita, // no celular, o texto se ajusta à tela
      ignoreHeight: estreita,
      useBase64URL: true, // as fontes do documento só são aceitas assim
      renderAltChunks: false, // não abre páginas HTML embutidas no arquivo
    });
  } catch (erro) {
    console.error(erro);
    throw new Error('O arquivo pode estar danificado ou protegido por senha. Tente baixar.');
  }
  // Um link do documento não pode tirar a pessoa do acervo.
  for (const link of area.querySelectorAll('a[href]:not([href^="#"])')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return area;
}
