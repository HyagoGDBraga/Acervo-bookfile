import { $, el } from '../dom.js';

const GRUPOS = [
  ['Fundamental, anos iniciais', /^[1-5]º ano$/],
  ['Fundamental, anos finais', /^[6-9]º ano$/],
  ['Ensino Médio', /EM$|^Ensino Médio$/],
];

// `aoSalvar` lança se o servidor recusar; o motivo aparece na própria janela.
export function iniciarSeries({ todas, escolhidas, aoSalvar }) {
  $('grupos-series').replaceChildren(...GRUPOS.map(([titulo, regra]) => el('fieldset', { className: 'escolhas escolhas-serie' },
    el('legend', { textContent: titulo }),
    ...todas.filter((s) => regra.test(s)).map((serie) => el('label', {},
      el('input', { type: 'checkbox', name: 'serie', value: serie }), serie)))));

  $('escolher-series').onclick = () => {
    const minhas = escolhidas();
    for (const caixa of $('grupos-series').querySelectorAll('input')) caixa.checked = minhas.includes(caixa.value);
    $('erro-series').textContent = '';
    $('janela-series').showModal();
  };
  $('fechar-series').onclick = () => $('janela-series').close();
  $('cancelar-series').onclick = () => $('janela-series').close();
  $('form-series').onsubmit = async (ev) => {
    ev.preventDefault();
    $('salvar-series').disabled = true;
    try {
      await aoSalvar(new FormData(ev.target).getAll('serie'));
      $('janela-series').close();
    } catch (erro) {
      $('erro-series').textContent = erro.message;
    } finally {
      $('salvar-series').disabled = false;
    }
  };
}
