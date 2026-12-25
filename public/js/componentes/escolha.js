import { $, el } from '../dom.js';

let aoSalvar;

// Uma janela só para o professor marcar as séries ou as disciplinas dele.
// `grupos` é uma lista de [título, opções]. `salvar` lança se o servidor recusar.
export function abrirEscolha({ titulo, texto, grupos, marcadas, salvar }) {
  aoSalvar = salvar;
  $('escolha-titulo').textContent = titulo;
  $('escolha-texto').textContent = texto;
  $('escolha-grupos').replaceChildren(...grupos.map(([nome, opcoes]) => el('fieldset', { className: 'escolhas escolhas-varias' },
    el('legend', { textContent: nome }),
    ...opcoes.map((valor) => el('label', {},
      el('input', { type: 'checkbox', name: 'valor', value: valor, checked: marcadas.includes(valor) }), valor)))));
  $('erro-escolha').textContent = '';
  $('escolha').showModal();
}

export function iniciarEscolha() {
  $('fechar-escolha').onclick = () => $('escolha').close();
  $('cancelar-escolha').onclick = () => $('escolha').close();
  $('form-escolha').onsubmit = async (ev) => {
    ev.preventDefault();
    $('salvar-escolha').disabled = true;
    try {
      await aoSalvar(new FormData(ev.target).getAll('valor'));
      $('escolha').close();
    } catch (erro) {
      $('erro-escolha').textContent = erro.message;
    } finally {
      $('salvar-escolha').disabled = false;
    }
  };
}
