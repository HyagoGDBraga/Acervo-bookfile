import { api } from '../api.js';
import { avisar, avisarErro } from '../componentes/avisos.js';
import { confirmar } from '../componentes/confirmar.js';
import { abrirEnvio, atualizarOpcoesDoEnvio, envioEmAndamento, iniciarEnvio } from '../componentes/envio.js';
import { abrirEscolha, iniciarEscolha } from '../componentes/escolha.js';
import { abrirEdicao, iniciarEdicao } from '../componentes/editar.js';
import { filtroCategorias, filtroDisciplinas, filtroSeries } from '../componentes/filtros.js';
import { criarItem } from '../componentes/item.js';
import { iniciarPerfil } from '../componentes/perfil.js';
import { abrirPrevia, iniciarPrevia } from '../componentes/previa.js';
import { iniciarSelecao, selecionando, sincronizarSelecao } from '../componentes/selecao.js';
import { $, el } from '../dom.js';
import { contarPor, formatarTamanho, lugarDe, ordenar, plural, resumirAcervo } from '../formato.js';

const ESPERA_DA_BUSCA = 300;

// `itens` já vem filtrado por busca, série e disciplina. A categoria é filtrada aqui,
// o que permite mostrar quantos arquivos há em cada uma.
// `todos` é o acervo sem filtro nenhum, para os cartões de resumo.
const estado = { todos: [], itens: [], categoria: '', serie: '', disciplina: '', busca: '', ordem: 'recentes' };
// O que cada professor escolhe ver. Em `opcoes` ficam só os valores em uso; em `todas`, a lista inteira.
const ESCOLHAS = {
  disciplina: {
    lista: 'disciplinas',
    filtro: filtroDisciplinas,
    titulo: 'Minhas disciplinas',
    texto: 'Marque as disciplinas que você dá. As que já têm arquivos aparecem sempre.',
    pronto: 'Disciplinas atualizadas.',
    grupos: [['Disciplinas', /^(?!Sem disciplina$)/]],
  },
  serie: {
    lista: 'series',
    filtro: filtroSeries,
    titulo: 'Minhas séries',
    texto: 'Marque as séries que você quer ver. As que já têm arquivos aparecem sempre.',
    pronto: 'Séries atualizadas.',
    grupos: [
      ['Fundamental, anos iniciais', /^[1-5]º ano$/],
      ['Fundamental, anos finais', /^[6-9]º ano$/],
      ['Ensino Médio', /EM$|^Ensino Médio$/],
    ],
  },
};

let opcoes;
let perfil;
let marcarCategoria;
let ultimoPedido = 0;

const semFiltros = () => !estado.serie && !estado.disciplina && !estado.busca;

const visiveis = () => ordenar(
  estado.itens.filter((i) => !estado.categoria || i.categoria === estado.categoria),
  estado.ordem,
);

function limparFiltros() {
  Object.assign(estado, { categoria: '', serie: '', disciplina: '', busca: '' });
  $('busca').value = '';
  carregar();
}

function desenharVazio() {
  const filtrando = estado.categoria || !semFiltros();
  $('vazio').replaceChildren(...(filtrando
    ? [
      el('h2', { textContent: 'Nenhum arquivo com esses filtros' }),
      el('p', { textContent: 'Tente outra palavra ou procure no acervo inteiro.' }),
      el('button', { type: 'button', textContent: 'Limpar filtros', onclick: limparFiltros }),
    ]
    : [
      el('h2', { textContent: 'Seu acervo está vazio' }),
      el('p', { textContent: 'Guarde provas, slides e atividades. A categoria e a série são sugeridas pelo nome do arquivo.' }),
      el('button', { type: 'button', className: 'principal', textContent: 'Guardar o primeiro material', onclick: () => abrirEnvio() }),
    ]));
}

// Não deixa na tela uma lista que não corresponde aos filtros marcados.
function desenharFalha(mensagem) {
  estado.itens = [];
  desenhar();
  $('resumo').textContent = '';
  $('vazio').replaceChildren(
    el('h2', { textContent: 'Não deu para carregar os arquivos' }),
    el('p', { textContent: mensagem }),
    el('button', { type: 'button', textContent: 'Tentar de novo', onclick: carregar }),
  );
}

function desenharResumo(quantos) {
  marcarCategoria(estado.categoria, { '': estado.itens.length, ...contarPor(estado.itens, 'categoria') });
  for (const [campo, e] of Object.entries(ESCOLHAS)) e.marcar(estado[campo]);
  $('titulo-categoria').textContent = estado.categoria || 'Tudo';
  $('resumo').textContent = plural(quantos, 'arquivo', 'arquivos');
}

function desenharCartoes() {
  const { total, noMes, bytes } = resumirAcervo(estado.todos);
  const { espaco } = estado;
  $('cartoes').hidden = !total;
  $('total-arquivos').textContent = total;
  $('total-mes').textContent = noMes;
  $('total-espaco').textContent = formatarTamanho(espaco?.usado ?? bytes);
  $('detalhe-espaco').hidden = !espaco;
  if (!espaco) return;
  $('limite-espaco').textContent = ` de ${formatarTamanho(espaco.limite)}`;
  $('barra-espaco').max = espaco.limite;
  $('barra-espaco').value = espaco.usado;
  $('barra-espaco').classList.toggle('quase-cheio', espaco.usado > espaco.limite * 0.9);
  $('meu-espaco').textContent = `${formatarTamanho(bytes)} são seus. O espaço é dividido entre todos os professores.`;
}

// O resumo é um extra: se falhar, o cartão mostra só o que é do professor.
async function atualizarEspaco() {
  estado.espaco = await api.espaco().catch(() => null);
  desenharCartoes();
}

// Mostra o que o professor escolheu e o que já tem arquivo, para nada ficar escondido.
function desenharEscolhas() {
  for (const [campo, e] of Object.entries(ESCOLHAS)) {
    const emUso = new Set([...perfil[e.lista], estado[campo], ...[...estado.todos, ...estado.itens].map((i) => i[campo])]);
    const valores = e.todas.filter((v) => emUso.has(v));
    if (e.marcar && valores.join() === opcoes[e.lista].join()) continue;
    opcoes[e.lista] = valores;
    e.marcar = e.filtro(valores, (valor) => { estado[campo] = valor; carregar(); });
    atualizarOpcoesDoEnvio(campo, valores);
  }
}

function ligarEscolhas() {
  iniciarEscolha();
  for (const e of Object.values(ESCOLHAS)) {
    e.todas = opcoes[e.lista];
    e.marcar = undefined;
    $(`escolher-${e.lista}`).onclick = () => abrirEscolha({
      titulo: e.titulo,
      texto: e.texto,
      grupos: e.grupos.map(([nome, regra]) => [nome, e.todas.filter((v) => regra.test(v))]),
      marcadas: perfil[e.lista],
      salvar: async (valores) => {
        perfil = await api.alterarPerfil({ [e.lista]: valores });
        desenhar();
        avisar(e.pronto);
      },
    });
  }
}

function desenhar() {
  desenharCartoes();
  desenharEscolhas();
  const itens = visiveis();
  desenharResumo(itens.length);
  $('lista').replaceChildren(...itens.map((item) =>
    criarItem(item, opcoes, { aoAlterar: alterar, aoVer: ver, aoEditar: editar, aoBaixar: baixar, aoExcluir: excluir })));
  sincronizarSelecao(itens, opcoes);
  $('vazio').hidden = itens.length > 0;
  if (!itens.length) desenharVazio();
}

async function carregar() {
  const pedido = ++ultimoPedido;
  $('lista').setAttribute('aria-busy', 'true');
  try {
    const itens = await api.listar({ serie: estado.serie, disciplina: estado.disciplina, busca: estado.busca });
    if (pedido !== ultimoPedido) return; // chegou uma busca mais nova
    estado.itens = itens;
    if (semFiltros()) estado.todos = itens;
    desenhar();
  } catch (erro) {
    if (pedido === ultimoPedido) desenharFalha(erro.message);
  } finally {
    if (pedido === ultimoPedido) $('lista').removeAttribute('aria-busy');
  }
}

// Com filtro ligado, a lista não traz tudo: o resumo precisa de outra consulta.
async function aoGuardar() {
  atualizarEspaco();
  await carregar();
  if (semFiltros()) return;
  try {
    estado.todos = await api.listar({});
    desenhar();
  } catch { /* a lista já apareceu; o resumo se acerta na próxima carga */ }
}

async function alterar(item, mudancas) {
  try {
    Object.assign(item, await api.alterar(item.id, mudancas));
    avisar(`Movido para ${lugarDe(item)}.`);
  } catch (erro) {
    avisarErro(erro.message);
    return;
  }
  // Troca pelo id: a lista pode ter sido recarregada durante a alteração.
  // Com série ou disciplina filtrada, o item também pode ter saído do resultado.
  estado.itens = estado.itens
    .map((i) => (i.id === item.id ? item : i))
    .filter((i) => (!estado.serie || i.serie === estado.serie)
      && (!estado.disciplina || i.disciplina === estado.disciplina));
  const itens = visiveis();
  // Só redesenha se o item saiu da lista, para manter o foco no seletor.
  if (itens.includes(item)) desenharResumo(itens.length);
  else desenhar();
}

const POR_VEZ = 200; // limite do servidor

async function alterarVarios(ids, mudancas) {
  let mudados = 0;
  try {
    for (let i = 0; i < ids.length; i += POR_VEZ) {
      mudados += (await api.alterarVarios(ids.slice(i, i + POR_VEZ), mudancas)).length;
    }
  } finally {
    if (mudados) {
      avisar(plural(mudados, 'arquivo atualizado.', 'arquivos atualizados.'));
      await carregar();
    }
  }
}

async function baixar(item) {
  try {
    const link = el('a', { href: await api.linkDownload(item.id) });
    // Com envio em andamento, sair pela mesma aba dispararia o alerta de saída.
    if (envioEmAndamento()) link.target = '_blank';
    link.click();
  } catch (erro) {
    avisarErro(erro.message);
  }
}

const editar = (item) => abrirEdicao(item, opcoes);

async function salvarEdicao(item, mudancas) {
  const salvo = await api.alterar(item.id, mudancas);
  avisar(`Salvo em ${lugarDe(salvo)}.`);
  await carregar(); // o nome novo pode mudar a ordem e o resultado da busca
}

// Ao selecionar vários, o clique no nome marca em vez de abrir.
const ver = (item) => { if (!selecionando()) return abrirPrevia(item, { aoBaixar: baixar }); };

async function excluir(item) {
  const certeza = await confirmar({
    titulo: 'Excluir este arquivo?',
    texto: `"${item.nome}" será apagado do acervo. Não dá para desfazer.`,
    acao: 'Excluir',
  });
  if (!certeza) return;
  try {
    await api.excluir(item.id);
    for (const lista of ['itens', 'todos']) estado[lista] = estado[lista].filter((i) => i.id !== item.id);
    desenhar();
    atualizarEspaco();
    avisar('Arquivo excluído.');
  } catch (erro) {
    avisarErro(erro.message);
  }
}

function ligarControles() {
  let espera;
  $('busca').oninput = (ev) => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      estado.busca = ev.target.value.trim();
      carregar();
    }, ESPERA_DA_BUSCA);
  };
  $('ordem').onchange = (ev) => { estado.ordem = ev.target.value; desenhar(); };
  marcarCategoria = filtroCategorias(opcoes.categorias, (categoria) => { estado.categoria = categoria; desenhar(); });
}

export async function abrirAcervo() {
  [opcoes, perfil] = await Promise.all([api.opcoes(), api.perfil()]);
  ligarEscolhas();
  $('ordem').value = estado.ordem;
  $('busca').value = '';
  ligarControles();
  iniciarEdicao({ aoSalvar: salvarEdicao });
  iniciarPerfil(perfil);
  iniciarPrevia();
  iniciarSelecao({ aoAplicar: alterarVarios });
  iniciarEnvio({ opcoes, aoGuardar });
  atualizarEspaco();
  await carregar();
}
