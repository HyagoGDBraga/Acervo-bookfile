// Funções puras, sem tela: são testadas em test/frontend.test.js.
const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

const GRUPOS = {
  pdf: ['pdf'],
  texto: ['doc', 'docx', 'odt', 'txt'],
  slides: ['ppt', 'pptx', 'odp'],
  planilha: ['xls', 'xlsx'],
  imagem: ['jpg', 'jpeg', 'png'],
};

export const extensaoDe = (nome) => nome.match(/[^.]\.([^.]+)$/)?.[1].toLowerCase() ?? '';

export function separarExtensao(nome) {
  const extensao = extensaoDe(nome);
  const corte = extensao ? nome.length - extensao.length - 1 : nome.length;
  return { base: nome.slice(0, corte), extensao: nome.slice(corte) };
}

export function tipoDe(nome) {
  const extensao = extensaoDe(nome);
  const grupo = Object.keys(GRUPOS).find((g) => GRUPOS[g].includes(extensao)) ?? 'outro';
  return { rotulo: extensao.toUpperCase(), grupo };
}

const PREVIAS = { pdf: 'pdf', png: 'imagem', jpg: 'imagem', jpeg: 'imagem', txt: 'texto', pptx: 'slides', docx: 'documento' };

// `tipo` é null quando o navegador não sabe mostrar o arquivo.
export function previaDe(nome) {
  const extensao = extensaoDe(nome);
  return { extensao, tipo: PREVIAS[extensao] ?? null };
}

// Arquivos .txt antigos do Windows não são UTF-8 e apareceriam com acentos quebrados.
export function decodificarTexto(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

const umaCasa = (n) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatarTamanho(bytes) {
  if (bytes < MB) return `${Math.ceil(bytes / KB)} KB`;
  return bytes < GB ? `${umaCasa(bytes / MB)} MB` : `${umaCasa(bytes / GB)} GB`;
}

export function resumirAcervo(itens, hoje = new Date()) {
  const doMes = ({ criado_em }) => {
    const data = new Date(criado_em);
    return data.getMonth() === hoje.getMonth() && data.getFullYear() === hoje.getFullYear();
  };
  return {
    total: itens.length,
    noMes: itens.filter(doMes).length,
    bytes: itens.reduce((soma, i) => soma + i.tamanho, 0),
  };
}

export const formatarData = (iso) => new Date(iso).toLocaleDateString('pt-BR');

// "Sem disciplina" não ajuda ninguém a achar o arquivo, então fica de fora.
export const lugarDe = ({ categoria, serie, disciplina }) =>
  [categoria, serie, disciplina !== 'Sem disciplina' && disciplina].filter(Boolean).join(', ');

export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const COMPARAR = {
  recentes: (a, b) => new Date(b.criado_em) - new Date(a.criado_em),
  nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }),
  tamanho: (a, b) => b.tamanho - a.tamanho,
};
export const ordenar = (itens, ordem) => itens.toSorted(COMPARAR[ordem]);

export function contarPor(itens, campo) {
  const total = {};
  for (const item of itens) total[item[campo]] = (total[item[campo]] ?? 0) + 1;
  return total;
}

// Devolve o motivo da recusa, ou null se o arquivo pode ser enviado.
export function motivoRecusa({ name, size }, { extensoes, maxMb }) {
  const extensao = extensaoDe(name);
  if (!extensoes.includes(`.${extensao}`)) return `Tipo de arquivo não aceito: ${extensao ? `.${extensao}` : 'sem extensão'}.`;
  if (size > maxMb * MB) return `Maior que ${maxMb} MB.`;
  return null;
}
