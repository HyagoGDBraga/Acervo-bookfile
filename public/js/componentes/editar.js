import { $, preencherSelect } from '../dom.js';
import { separarExtensao } from '../formato.js';

let atual;

export function abrirEdicao(item, opcoes) {
  atual = item;
  const { base, extensao } = separarExtensao(item.nome);
  const campos = $('form-editar').elements;
  campos.nome.value = base;
  $('editar-extensao').textContent = extensao;
  preencherSelect(campos.categoria, opcoes.categorias, { valor: item.categoria });
  preencherSelect(campos.serie, opcoes.series, { valor: item.serie });
  preencherSelect(campos.disciplina, opcoes.disciplinas, { valor: item.disciplina });
  $('erro-editar').textContent = '';
  $('editar').showModal();
}

// `aoSalvar` lança se o servidor recusar; o motivo aparece na própria janela.
export function iniciarEdicao({ aoSalvar }) {
  $('fechar-editar').onclick = () => $('editar').close();
  $('cancelar-editar').onclick = () => $('editar').close();
  $('form-editar').onsubmit = async (ev) => {
    ev.preventDefault();
    const item = atual;
    $('erro-editar').textContent = '';
    $('salvar-editar').disabled = true;
    try {
      await aoSalvar(item, Object.fromEntries(new FormData(ev.target)));
      if (atual === item) $('editar').close();
    } catch (erro) {
      $('erro-editar').textContent = erro.message;
    } finally {
      $('salvar-editar').disabled = false;
    }
  };
}
