import { $ } from '../dom.js';
import { sessao } from '../sessao.js';

export function iniciarPerfil() {
  const nome = sessao.nome?.trim() || 'Perfil';
  $('perfil-nome').textContent = nome;
  $('conta-nome').textContent = nome;
  $('conta-inicial').textContent = [...nome][0].toUpperCase();

  const form = $('form-tema');
  for (const campo of ['cor', 'modo']) form.elements[campo].value = window.tema.ler(campo);
  form.onchange = (ev) => window.tema.salvar(ev.target.name, ev.target.value);

  $('abrir-perfil').onclick = () => $('perfil').showModal();
  $('fechar-perfil').onclick = () => $('perfil').close();
}
