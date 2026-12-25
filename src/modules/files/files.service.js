import { createHash, randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { ErroDuplicado, ErroHttp } from '../../lib/erros.js';
import { CATEGORIAS, SERIES, normalizar, sugerirCategoria, sugerirSerie } from './categorias.js';
import { DISCIPLINAS, sugerirDisciplina } from './disciplinas.js';
import { identificarTipo } from './tipos.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Só estes campos saem para o navegador.
const publico = ({ id, nome, categoria, serie, disciplina, tamanho, criado_em }) =>
  ({ id, nome, categoria, serie, disciplina, tamanho, criado_em });

// Vazio vira undefined; valor fora da lista é erro.
const escolher = (valor, lista, campo) => {
  if (!valor) return undefined;
  if (!lista.includes(valor)) throw new ErroHttp(400, `${campo} inválida.`);
  return valor;
};
const lerCategoria = (valor) => escolher(valor, CATEGORIAS, 'Categoria');
const lerSerie = (valor) => escolher(valor, SERIES, 'Série');
const lerDisciplina = (valor) => escolher(valor, DISCIPLINAS, 'Disciplina');

// A extensão original é mantida: sem ela, o arquivo não abriria depois de baixado.
const lerNome = (valor, nomeAtual) => {
  const extensao = extname(nomeAtual);
  let base = String(valor).normalize('NFC').replace(/\p{Cc}/gu, '').trim();
  if (extname(base).toLowerCase() === extensao.toLowerCase()) base = base.slice(0, -extensao.length).trim();
  if (!base || base.toLowerCase() === extensao.toLowerCase()) throw new ErroHttp(400, 'Escreva um nome para o arquivo.');
  return base.slice(0, 200 - extensao.length) + extensao;
};

const lerDestino = (dados) => {
  const destino = {};
  if (dados.categoria) destino.categoria = lerCategoria(dados.categoria);
  if (dados.serie) destino.serie = lerSerie(dados.serie);
  if (dados.disciplina) destino.disciplina = lerDisciplina(dados.disciplina);
  return destino;
};

const MAX_DE_UMA_VEZ = 200; // cabe no limite de 10 kB do JSON

const jaGuardado = (item) => new ErroHttp(409, item
  ? `Você já tem esse arquivo: "${item.nome}" (${item.categoria}, ${item.serie}).`
  : 'Você já tem esse arquivo.');

export function servicoArquivos({ arquivos, storage, usuarios, espacoGb = 1 }) {
  // Só devolve o arquivo se ele for do usuário logado.
  const buscarMeu = async (usuarioId, id) => {
    const item = UUID.test(id) && (await arquivos.porId(usuarioId, id));
    if (!item) throw new ErroHttp(404, 'Arquivo não encontrado.');
    return item;
  };

  return {
    espaco: async () => ({ usado: await arquivos.bytesDeTodos(), limite: espacoGb * 1024 ** 3 }),

    async listar(usuarioId, { categoria, serie, disciplina, busca }) {
      const lista = await arquivos.listar(usuarioId, {
        categoria: lerCategoria(categoria),
        serie: lerSerie(serie),
        disciplina: lerDisciplina(disciplina),
        busca: busca ? normalizar(busca).slice(0, 100) : undefined,
      });
      return lista.map(publico);
    },

    async guardar(usuarioId, enviado, dados = {}) {
      if (!enviado) throw new ErroHttp(400, 'Escolha um arquivo.');
      const nome = enviado.originalname.normalize('NFC').slice(-200);
      const { extensao, mime } = identificarTipo(nome);
      if (!mime) throw new ErroHttp(415, `Tipo de arquivo não aceito: ${extensao || 'sem extensão'}.`);

      const categoria = lerCategoria(dados.categoria) ?? sugerirCategoria(nome);
      const professor = await usuarios.porId(usuarioId);
      const serie = lerSerie(dados.serie) ?? sugerirSerie(nome, professor?.series ?? undefined);
      const disciplina = lerDisciplina(dados.disciplina) ?? sugerirDisciplina(nome, professor?.disciplinas ?? undefined);

      const hash = createHash('sha256').update(enviado.buffer).digest('hex');
      const repetido = await arquivos.porHash(usuarioId, hash);
      if (repetido) throw jaGuardado(repetido);

      const caminho = `${usuarioId}/${randomUUID()}${extensao}`;
      await storage.enviar(caminho, enviado.buffer, mime);
      try {
        return publico(await arquivos.criar({
          usuario_id: usuarioId,
          nome,
          nome_busca: normalizar(nome),
          categoria,
          serie,
          disciplina,
          tamanho: enviado.size,
          hash,
          caminho,
        }));
      } catch (erro) {
        await storage.apagar(caminho).catch(console.error); // não deixa arquivo órfão
        // O mesmo arquivo enviado duas vezes ao mesmo tempo: o banco barra o segundo.
        throw erro instanceof ErroDuplicado ? jaGuardado() : erro;
      }
    },

    async linkDownload(usuarioId, id) {
      const item = await buscarMeu(usuarioId, id);
      return storage.linkDownload(item.caminho, item.nome);
    },

    async linkPrevia(usuarioId, id) {
      const item = await buscarMeu(usuarioId, id);
      return storage.linkPrevia(item.caminho);
    },

    async alterar(usuarioId, id, dados = {}) {
      const item = await buscarMeu(usuarioId, id);
      const mudancas = lerDestino(dados);
      if (dados.nome !== undefined) {
        mudancas.nome = lerNome(dados.nome, item.nome);
        mudancas.nome_busca = normalizar(mudancas.nome);
      }
      if (!Object.keys(mudancas).length) throw new ErroHttp(400, 'Nada para alterar.');
      return publico(await arquivos.atualizar(usuarioId, item.id, mudancas));
    },

    // Devolve só os que mudaram: os que não são do usuário ficam de fora.
    async alterarVarios(usuarioId, dados = {}) {
      const { ids } = dados;
      if (!Array.isArray(ids) || !ids.length || ids.length > MAX_DE_UMA_VEZ || ids.some((id) => !UUID.test(id))) {
        throw new ErroHttp(400, `Marque de 1 a ${MAX_DE_UMA_VEZ} arquivos.`);
      }
      const mudancas = lerDestino(dados);
      if (!Object.keys(mudancas).length) throw new ErroHttp(400, 'Nada para alterar.');
      return (await arquivos.atualizarVarios(usuarioId, ids, mudancas)).map(publico);
    },

    // Storage primeiro: se o banco falhar depois, o item continua na lista
    // e dá para excluir de novo.
    async excluir(usuarioId, id) {
      const item = await buscarMeu(usuarioId, id);
      await storage.apagar(item.caminho);
      await arquivos.apagar(usuarioId, item.id);
    },
  };
}
