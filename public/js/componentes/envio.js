import { api } from '../api.js';
import { $, el, icone, preencherSelect } from '../dom.js';
import { lugarDe, motivoRecusa, plural } from '../formato.js';
import { avisar, avisarErro } from './avisos.js';

let opcoes;
let aoGuardar;
let fila = []; // { arquivo, estado: 'espera' | 'enviando' | 'pronto' | 'erro' | 'recusado', linha, texto, barra, tirar }
let enviando = false;

export const envioEmAndamento = () => enviando;

function mudarEstado(entrada, estado, mensagem) {
  entrada.estado = estado;
  entrada.linha.dataset.estado = estado === 'recusado' ? 'erro' : estado;
  entrada.texto.textContent = mensagem;
  entrada.barra.hidden = estado !== 'enviando';
  entrada.tirar.hidden = estado === 'enviando';
}

const pendentes = () => fila.filter((e) => e.estado === 'espera' || e.estado === 'erro');

function atualizarBotao() {
  const n = pendentes().length;
  $('botao-enviar').disabled = enviando || n === 0;
  $('botao-enviar').textContent = enviando ? 'Enviando...' : n ? `Enviar ${plural(n, 'arquivo', 'arquivos')}` : 'Enviar';
}

function adicionar(arquivos) {
  for (const arquivo of arquivos) {
    const texto = el('small');
    const barra = el('progress', { max: 1, value: 0, 'aria-label': `Progresso de ${arquivo.name}` });
    const tirar = el('button', { type: 'button', className: 'so-icone', 'aria-label': `Tirar ${arquivo.name} da lista` }, icone('fechar'));
    const linha = el('li', {}, el('span', { className: 'nome', textContent: arquivo.name }), texto, tirar, barra);
    const entrada = { arquivo, linha, texto, barra, tirar };
    tirar.onclick = () => {
      fila = fila.filter((e) => e !== entrada);
      linha.remove();
      atualizarBotao();
    };
    const recusa = motivoRecusa(arquivo, opcoes);
    mudarEstado(entrada, recusa ? 'recusado' : 'espera', recusa ?? 'Pronto para enviar');
    fila.push(entrada);
    if (recusa) $('fila').prepend(linha); // no topo, para ninguém perder o motivo
    else $('fila').append(linha);
  }
  atualizarBotao();
}

async function enviarUm(entrada, destino) {
  mudarEstado(entrada, 'enviando', 'Enviando...');
  entrada.barra.value = 0;
  entrada.linha.scrollIntoView({ block: 'nearest' });
  const form = new FormData();
  for (const [campo, valor] of Object.entries(destino)) form.append(campo, valor);
  form.append('arquivo', entrada.arquivo);
  try {
    const salvo = await api.enviar(form, (parte) => {
      entrada.barra.value = parte;
      if (parte === 1) entrada.texto.textContent = 'Guardando...';
    });
    mudarEstado(entrada, 'pronto', `Guardado em ${lugarDe(salvo)}`);
    return true;
  } catch (erro) {
    mudarEstado(entrada, 'erro', erro.message);
    return false;
  }
}

async function enviarFila() {
  if (enviando) return;
  enviando = true;
  atualizarBotao();
  const destino = {};
  for (const campo of ['categoria', 'serie', 'disciplina']) destino[campo] = $(`envio-${campo}`).value;
  let guardados = 0;
  let falhas = 0;
  // Um de cada vez, para um erro não derrubar os outros.
  for (const entrada of pendentes()) {
    if (!enviando) return; // a sessão expirou no meio
    if (!fila.includes(entrada)) continue; // foi tirado da lista
    if (await enviarUm(entrada, destino)) guardados++;
    else falhas++;
  }
  enviando = false;
  atualizarBotao();
  if (guardados) {
    avisar(plural(guardados, 'arquivo guardado.', 'arquivos guardados.'));
    aoGuardar();
  }
  if (falhas && !$('envio').open) avisarErro(`${plural(falhas, 'arquivo não foi enviado', 'arquivos não foram enviados')}. Abra "Guardar materiais" para ver o motivo.`);
}

export function interromperEnvio() {
  enviando = false;
}

export function abrirEnvio(arquivos = []) {
  if (!$('envio').open) {
    // Ao reabrir, sai o que já foi resolvido e fica o que falta.
    fila.filter((e) => e.estado === 'pronto' || e.estado === 'recusado').forEach((e) => e.tirar.click());
    $('envio').showModal();
  }
  adicionar(arquivos);
}

function ligarArrastar() {
  const temArquivos = (ev) => ev.dataTransfer?.types.includes('Files');
  const marcar = (sim) => document.body.classList.toggle('arrastando', sim);
  const disponivel = () => !$('tela-acervo').hidden && !$('confirmar').open;

  document.addEventListener('dragover', (ev) => {
    if (!temArquivos(ev)) return;
    ev.preventDefault(); // sem isso, o navegador abriria o arquivo
    marcar(disponivel());
  });
  document.addEventListener('dragleave', (ev) => { if (!ev.relatedTarget) marcar(false); });
  document.addEventListener('drop', (ev) => {
    if (!temArquivos(ev)) return;
    ev.preventDefault();
    marcar(false);
    if (disponivel()) abrirEnvio([...ev.dataTransfer.files]);
  });
}

// `campo` é 'serie' ou 'disciplina'.
export function atualizarOpcoesDoEnvio(campo, valores) {
  const select = $(`envio-${campo}`);
  const atual = valores.includes(select.value) ? select.value : '';
  preencherSelect(select, valores, { primeiro: 'Automática (pelo nome)', valor: atual });
}

export function iniciarEnvio(config) {
  ({ opcoes, aoGuardar } = config);
  preencherSelect($('envio-categoria'), opcoes.categorias, { primeiro: 'Automática (pelo nome)' });
  atualizarOpcoesDoEnvio('serie', opcoes.series);
  atualizarOpcoesDoEnvio('disciplina', opcoes.disciplinas);
  $('escolher').accept = opcoes.extensoes.join(',');
  $('limites').textContent = `PDF, Word, PowerPoint, Excel, imagens e ZIP, até ${opcoes.maxMb} MB cada`;

  $('abrir-envio').onclick = () => abrirEnvio();
  $('fechar-envio').onclick = () => $('envio').close();
  $('escolher').onchange = (ev) => {
    adicionar([...ev.target.files]);
    ev.target.value = ''; // permite escolher o mesmo arquivo de novo
  };
  $('form-envio').onsubmit = (ev) => { ev.preventDefault(); enviarFila(); };
  window.addEventListener('beforeunload', (ev) => { if (enviando) ev.preventDefault(); });
  ligarArrastar();
}
