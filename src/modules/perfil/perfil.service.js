import { ErroHttp } from '../../lib/erros.js';
import { SERIES, SERIES_PADRAO } from '../files/categorias.js';

// O navegador manda um JPEG de 256 px, que fica bem abaixo disso.
const MAX_FOTO = 100_000;
const FOTO = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/;

const publico = ({ nome, foto, series }) => ({ nome, foto: foto ?? null, series: series ?? SERIES_PADRAO });

function lerFoto(valor) {
  if (valor === null) return null;
  if (typeof valor !== 'string' || valor.length > MAX_FOTO || !FOTO.test(valor)) {
    throw new ErroHttp(400, 'Foto inválida. Escolha outra imagem.');
  }
  return valor;
}

// "Geral" sempre fica: é para onde vai o arquivo sem série no nome.
function lerSeries(valor) {
  if (!Array.isArray(valor) || valor.some((s) => !SERIES.includes(s))) throw new ErroHttp(400, 'Série inválida.');
  return SERIES.filter((s) => s === 'Geral' || valor.includes(s));
}

export function servicoPerfil({ usuarios }) {
  const existente = (usuario) => {
    if (!usuario) throw new ErroHttp(401, 'Conta não encontrada. Entre de novo.');
    return publico(usuario);
  };

  return {
    ver: async (usuarioId) => existente(await usuarios.porId(usuarioId)),
    async alterar(usuarioId, dados = {}) {
      const mudancas = {};
      if (dados.foto !== undefined) mudancas.foto = lerFoto(dados.foto);
      if (dados.series !== undefined) mudancas.series = lerSeries(dados.series);
      if (!Object.keys(mudancas).length) throw new ErroHttp(400, 'Nada para alterar.');
      return existente(await usuarios.atualizar(usuarioId, mudancas));
    },
  };
}
