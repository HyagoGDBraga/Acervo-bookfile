import { $, preencherSelect } from '../dom.js';
import { plural } from '../formato.js';

const CAMPOS = { disciplina: 'disciplinas', serie: 'series', categoria: 'categorias' };

let ativa = false;
let naTela = []; // ids da lista atual
let marcados = new Set();

export const selecionando = () => ativa;

const camposDaBarra = () => $('barra-selecao').elements;
const mudancas = () => Object.fromEntries(Object.keys(CAMPOS)
  .map((campo) => [campo, camposDaBarra()[campo].value])
  .filter(([, valor]) => valor));

function desenhar() {
  $('lista').classList.toggle('selecionando', ativa);
  $('barra-selecao').hidden = !ativa;
  $('selecionar').hidden = ativa || !naTela.length;
  for (const caixa of $('lista').querySelectorAll('.marcar input')) caixa.checked = marcados.has(caixa.value);
  $('selecao-total').textContent = marcados.size
    ? plural(marcados.size, 'arquivo marcado', 'arquivos marcados')
    : 'Marque os arquivos na lista';
  $('marcar-todos').textContent = marcados.size === naTela.length ? 'Desmarcar todos' : 'Marcar todos';
  $('aplicar-selecao').disabled = !marcados.size || !Object.keys(mudancas()).length;
}

function ligar(sim) {
  ativa = sim;
  marcados.clear();
  $('barra-selecao').reset();
  $('erro-selecao').textContent = '';
  desenhar();
}

function alternar(id) {
  if (!marcados.delete(id)) marcados.add(id);
  desenhar();
}

// Chamada sempre que a lista muda. O que saiu da tela é desmarcado, para
// ninguém alterar um arquivo que não está vendo.
export function sincronizarSelecao(itens, opcoes) {
  naTela = itens.map((i) => i.id);
  marcados = new Set(naTela.filter((id) => marcados.has(id)));
  for (const [campo, lista] of Object.entries(CAMPOS)) {
    const select = camposDaBarra()[campo];
    const valor = opcoes[lista].includes(select.value) ? select.value : '';
    preencherSelect(select, opcoes[lista], { primeiro: 'Não mudar', valor });
  }
  if (ativa && !naTela.length) ligar(false);
  else desenhar();
}

// `aoAplicar` lança se o servidor recusar; o motivo aparece na própria barra.
export function iniciarSelecao({ aoAplicar }) {
  $('selecionar').onclick = () => { ligar(true); $('marcar-todos').focus(); };
  $('sair-selecao').onclick = () => { ligar(false); $('selecionar').focus(); };
  $('marcar-todos').onclick = () => {
    marcados = new Set(marcados.size === naTela.length ? [] : naTela);
    desenhar();
  };
  // O cartão inteiro marca, menos a própria caixa, que já faz isso sozinha.
  $('lista').onclick = (ev) => {
    const item = ativa && !ev.target.closest('.marcar') && ev.target.closest('.item');
    if (item) alternar(item.querySelector('.marcar input').value);
  };
  $('lista').onchange = (ev) => { if (ev.target.closest('.marcar')) alternar(ev.target.value); };
  $('barra-selecao').onchange = desenhar;
  $('barra-selecao').onsubmit = async (ev) => {
    ev.preventDefault();
    $('erro-selecao').textContent = '';
    $('aplicar-selecao').disabled = true;
    try {
      await aoAplicar([...marcados], mudancas());
      marcados.clear();
      $('barra-selecao').reset();
    } catch (erro) {
      $('erro-selecao').textContent = erro.message;
    }
    desenhar();
  };
}
